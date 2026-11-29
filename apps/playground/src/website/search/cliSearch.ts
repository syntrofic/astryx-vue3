/**
 * Client-side port of the upstream docsite search API pipeline: the pinned CLI
 * ranker orders candidates, the generated link tables choose destinations, and
 * each place is listed once. No ranking policy lives here.
 */
import type {SearchSource, SearchableItem} from '@syntrofic/core/Typeahead';
import rawLinks from '../data/searchLinks.generated.json';
import {runningSearchWarmup} from './warmup';

export interface SiteSearchResult {
  domain: string;
  name: string;
  package?: string;
  score?: number;
  reason?: string;
  description?: string;
  import?: string;
  command?: string;
  displayName?: string;
  kind?: string;
  title?: string;
  section?: string;
  deprecated?: boolean;
  href: string;
  siteTitle?: string;
  siteCategory?: string;
}

interface SearchLinkTables {
  pages: string[];
  redirects: Record<string, string>;
  anchors: Record<string, string>;
  components: string[];
  templates: string[];
  blocks: Record<string, string>;
  titles: Record<string, string>;
  categories: Record<string, string>;
}

const links = rawLinks as SearchLinkTables;
const LIMIT = 20;
const MAX_QUERY = 200;
const sets = {
  pages: new Set(links.pages),
  components: new Set(links.components),
  templates: new Set(links.templates),
};

function docPage(route: string, tables: SearchLinkTables): string {
  for (let at = route; at; at = at.slice(0, Math.max(0, at.lastIndexOf('/')))) {
    const slug = at.replaceAll('/', '-');
    if (sets.pages.has(slug)) return `/docs/${slug}`;
    if (Object.hasOwn(tables.redirects, slug)) return tables.redirects[slug]!;
  }
  return '/docs';
}

/** Byte-faithful port of upstream src/lib/searchLinks.mjs searchResultHref. */
export function searchResultHref(result: SiteSearchResult, tables: SearchLinkTables = links): string {
  switch (result.domain) {
    case 'component':
    case 'hook':
      return sets.components.has(result.name) ? `/components/${result.name}` : '/components';
    case 'template':
      if (result.kind === 'block') {
        for (const key of [
          result.name,
          `${result.package ?? ''}-${result.name}`.replace(/[^a-zA-Z0-9_-]/g, '-'),
        ]) {
          if (Object.hasOwn(tables.blocks, key)) return tables.blocks[key]!;
        }
        return '/templates';
      }
      return sets.templates.has(result.name) ? `/templates/${result.name}` : '/templates';
    case 'theme':
      return '/themes';
    case 'doc': {
      if (result.section) {
        const own = `${result.name.replaceAll('/', '-')}#${result.section}`;
        if (Object.hasOwn(tables.anchors, own)) return tables.anchors[own]!;
      }
      const page = docPage(result.name, tables);
      if (!result.section) return page;
      const slug = page.replace(/^\/docs\/?/, '').replace(/#.*$/, '');
      const key = `${slug}#${result.section}`;
      return Object.hasOwn(tables.anchors, key) ? tables.anchors[key]! : page;
    }
    default:
      return '/';
  }
}

export function searchResultTitle(result: SiteSearchResult, href: string, tables: SearchLinkTables = links): string | undefined {
  if (result.domain !== 'doc') return undefined;
  if (Object.hasOwn(tables.titles, href)) return tables.titles[href]!;
  return result.title?.replace(/^Unorganized › /, '');
}

export function searchResultCategory(result: SiteSearchResult, href: string, tables: SearchLinkTables = links): string | undefined {
  if (result.domain !== 'doc') return undefined;
  return tables.categories[href];
}

/** Convert the upstream pathname contract into this hash-routed replica. */
export function localSearchHref(upstreamHref: string): string {
  const template = /^\/templates\/([A-Za-z0-9-]+)$/.exec(upstreamHref);
  const path = template ? `/templates?preview=${encodeURIComponent(template[1]!)}` : upstreamHref;
  return `#${path}`;
}

interface RankedResponse {
  data: {
    matchCount: number;
    results: SiteSearchResult[];
  };
}

type RankSearchIndex = (query: string, index: unknown, options?: {limit?: number}) => Promise<RankedResponse>;
let searchModulePromise: Promise<{rankSearchIndex: RankSearchIndex; index: unknown}> | null = null;

export function loadSearchModule() {
  searchModulePromise ??= Promise.all([
    import('./vendor/api/search/rankSearchIndex.mjs'),
    import('../data/searchIndex.generated.json'),
  ]).then(([ranker, index]) => ({
    rankSearchIndex: ranker.rankSearchIndex as RankSearchIndex,
    index: index.default,
  }));
  return searchModulePromise;
}

/** The exact docsite API enrichment/capping pipeline, minus HTTP. */
export async function rankSiteSearch(query: string): Promise<{matchCount: number; results: SiteSearchResult[]}> {
  const trimmed = query.trim();
  if (trimmed === '' || trimmed.length > MAX_QUERY) return {matchCount: 0, results: []};
  const {rankSearchIndex, index} = await loadSearchModule();
  const response = await rankSearchIndex(trimmed, index, {});
  const results = response.data.results.slice(0, LIMIT).map(result => {
    const href = searchResultHref(result);
    const siteTitle = searchResultTitle(result, href);
    const siteCategory = searchResultCategory(result, href);
    return {
      ...result,
      href: localSearchHref(href),
      upstreamHref: href,
      ...(siteTitle ? {siteTitle} : {}),
      ...(siteCategory ? {siteCategory} : {}),
    } as SiteSearchResult & {upstreamHref: string};
  });
  return {matchCount: response.data.matchCount, results};
}

export interface CliSearchItem extends SearchableItem<SiteSearchResult> {
  id: string;
  label: string;
  auxiliaryData: SiteSearchResult;
}

export function searchTarget(href: string): {item: string; type: string} {
  const withoutHash = href.startsWith('#') ? href.slice(1) : href;
  const [pathname = ''] = withoutHash.split('#');
  const cleanPath = pathname.split('?', 1)[0] ?? '';
  const [, area = '', slug = ''] = cleanPath.split('/');
  const type = area === 'components' ? 'component'
    : area === 'templates' ? 'template'
    : area === 'themes' ? 'theme'
    : area === 'docs' ? 'doc'
    : 'page';
  return {item: slug || area || 'home', type};
}

export function toSearchItem(result: SiteSearchResult, position: number): CliSearchItem {
  const label = result.domain === 'doc'
    ? (result.siteTitle ?? result.title ?? result.name)
    : (result.displayName ?? result.name);
  return {
    id: `${position}:${result.domain}:${result.name}${result.section ? `#${result.section}` : ''}`,
    label,
    auxiliaryData: result,
  };
}

const DEBOUNCE_MS = 120;
export const SERVER_WAIT_MS = 10_000;

function whenSettled<T>(work: Promise<T>, signal: AbortSignal, capped = true): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const timer = capped ? window.setTimeout(() => finish(() => resolve(undefined)), SERVER_WAIT_MS) : undefined;
    const onAbort = () => finish(() => reject(signal.reason));
    function finish(settle: () => void) {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      settle();
    }
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, {once: true});
    work.then(
      value => finish(() => resolve(value)),
      error => finish(() => reject(error)),
    );
  });
}

/** Exact upstream newest-wins, one-query-at-a-time source contract. */
export function createCliSearchSource(
  performSearch: (query: string) => Promise<{matchCount: number; results: SiteSearchResult[]}> = rankSiteSearch,
  runningWarmup: () => Promise<void> | null = runningSearchWarmup,
): SearchSource<CliSearchItem> & {item(id: string): CliSearchItem | undefined} {
  let shown = new Map<string, CliSearchItem>();
  let inFlight: AbortController | null = null;
  let serverBusy: Promise<unknown> = Promise.resolve();

  async function sendQuery(query: string, signal: AbortSignal) {
    const warmup = runningWarmup();
    await whenSettled(warmup ? Promise.all([serverBusy, warmup]) : serverBusy, signal);
    const request = performSearch(query);
    serverBusy = request.catch(() => {});
    return (await whenSettled(request, signal, false));
  }

  return {
    bootstrap() {
      return [];
    },
    async search(query) {
      if (query.trim() === '') return [];
      inFlight?.abort();
      const controller = new AbortController();
      inFlight = controller;
      try {
        await new Promise((resolve, reject) => {
          const timer = window.setTimeout(resolve, DEBOUNCE_MS);
          controller.signal.addEventListener('abort', () => {
            window.clearTimeout(timer);
            reject(controller.signal.reason);
          });
        });
        const body = await sendQuery(query, controller.signal);
        if (!body) return [];
        controller.signal.throwIfAborted();
        const opened = new Set<string>();
        const items = body.results
          .filter(result => {
            const key = (result as SiteSearchResult & {upstreamHref?: string}).upstreamHref ?? result.href;
            if (opened.has(key)) return false;
            opened.add(key);
            return true;
          })
          .map(toSearchItem);
        shown = new Map(items.map(item => [item.id, item]));
        return items;
      } catch (error) {
        if (!controller.signal.aborted) console.error(error);
        return [];
      }
    },
    item(id) {
      return shown.get(id);
    },
    cancel() {
      inFlight?.abort();
      inFlight = null;
    },
  };
}
