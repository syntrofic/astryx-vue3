import type {DocContentBlock, DocSection} from './docs';
import guides from './guides.generated.json';
import docRedirects from './docRedirects.generated.json';
import packageDocs from './packageDocs.generated.json';

export interface SiteDocBlock extends DocContentBlock {
  section?: string;
  target?: string;
  rowIds?: string[];
}

interface SiteDocSection extends Omit<DocSection, 'content'> {
  content: SiteDocBlock[];
  /** Upstream docsite outline anchor, derived from the section title. */
  anchor?: string;
  package?: string;
  previewType?: string;
  category?: string;
}

export interface SiteDocument {
  slug: string;
  route?: string;
  /** Canonical upstream docsite page slug. */
  topic?: string;
  /** Upstream sidebar category: usually 'guide' or 'foundations'. */
  category?: string | null;
  /** Canonical page under which the upstream sidebar nests this page. */
  parent?: string;
  kind?: string;
  referenceName?: string;
  upstream?: {name: string; version: string; source: string};
  title: string;
  description: string;
  keywords: string[];
  sections: SiteDocSection[];
}

export const START_DOC = 'getting-started';
export const PACKAGE_DOCS: SiteDocument[] = packageDocs;
export const DOC_REDIRECTS: Record<string, string> = docRedirects;
export const SITE_DOCS: SiteDocument[] = [
  ...guides,
  ...PACKAGE_DOCS,
];

const bySlug = new Map(SITE_DOCS.map(doc => [doc.slug, doc]));
const byRoute = new Map(SITE_DOCS.flatMap(doc => doc.route ? [[doc.route, doc] as const] : []));
const byWebsiteSlug = new Map(SITE_DOCS.flatMap(doc => doc.route?.includes('/')
  ? [[doc.route.replaceAll('/', '-'), doc] as const] : []));
const websiteAliases: ReadonlyMap<string, string> = new Map([
  ['core', 'packages/core'], ['richtext', 'packages/richtext'],
  ['cli-global', 'global'], ['cli-install-once', 'global'],
  ['cli-integrations', 'authoring'], ['cli-integrations-overview', 'authoring'],
  ['cli-writing-docs', 'authoring-building-blocks-docs'],
  ['cli-integrations-docs-add-a-topic', 'authoring-building-blocks-docs-add-a-topic'],
]);

function redirectedPageSlug(slug: string): string | undefined {
  const target = DOC_REDIRECTS[slug];
  if (target == null) return undefined;
  return /^\/docs\/([^#]+)/.exec(target)?.[1];
}

export function getSiteDocument(slug: string): SiteDocument | undefined {
  const redirected = redirectedPageSlug(slug);
  const target = redirected ?? websiteAliases.get(slug) ?? slug.replace(/^cli-integrations-/, 'authoring-');
  return bySlug.get(slug) ?? byRoute.get(slug) ?? bySlug.get(target) ?? byWebsiteSlug.get(target);
}
const iconDefinitionIndex = 'cli/experimental/icon-definitions';
const referenceIndexPaths = ['cli/commands', 'cli/api/functions', 'cli/api/schemas', 'cli/api/enums', 'authoring/schemas', iconDefinitionIndex];
export const REFERENCE_INDEXES = referenceIndexPaths.flatMap(route => {
  const doc = getSiteDocument(route);
  return doc ? [doc] : [];
});
export function referenceIndexFor(doc: SiteDocument | undefined): SiteDocument | undefined {
  const route = doc?.route;
  if (!route) return undefined;
  return REFERENCE_INDEXES.find(index => route === index.route || route.startsWith(`${index.route}/`));
}

const featuredSlugs = [
  START_DOC, 'theme', 'color', 'elevation', 'icons', 'illustrations',
  'motion', 'browser-support', 'is-my-code-good',
];
const featuredSet = new Set(featuredSlugs);
export const FEATURED_DOCS = featuredSlugs.flatMap(slug => {
  const doc = bySlug.get(slug);
  return doc == null ? [] : [doc];
});
export const OTHER_DOCS = SITE_DOCS.filter(doc => !featuredSet.has(doc.slug) && !doc.upstream && !referenceIndexFor(doc))
  .sort((a, b) => a.title.localeCompare(b.title, 'en'));

const tokenDocs = new Map(
  SITE_DOCS.filter(doc => doc.slug.startsWith('tokens-')).map(doc => [doc.title, doc]),
);

export function tokenDocument(title: string | undefined): SiteDocument | undefined {
  return title == null ? undefined : tokenDocs.get(title);
}

export function docPath(slug: string, section?: string): string {
  const redirect = DOC_REDIRECTS[slug];
  if (redirect != null) {
    const [path, redirectedSection] = redirect.split('#', 2);
    const targetSection = section ?? redirectedSection;
    return targetSection == null ? path : `${path}#${encodeURIComponent(targetSection)}`;
  }
  const path = `/docs/${slug}`;
  return section == null ? path : `${path}#${encodeURIComponent(section)}`;
}

export function docSectionId(section: SiteDocSection, index: number): string {
  const slug = section.title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return section.anchor ?? section.id ?? `section-${index + 1}-${slug}`;
}

// Preserve published Playground ids and resolve the upstream docsite slugs too.
export function docHeadingAnchors(doc: SiteDocument | undefined) {
  const blocks = new Map<SiteDocBlock, string>();
  const aliases = new Map<string, string>();
  const seen = new Map<string, number>();
  const used = new Set<string>();
  const sections = doc?.sections ?? [];
  for (const [index, section] of sections.entries()) {
    used.add(docSectionId(section, index));
    for (const block of section.content) {
      for (const rowId of block.rowIds ?? []) used.add(rowId);
    }
  }
  function officialId(label: string, fallback: string): string {
    const base = label.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || fallback;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  }
  for (const [index, section] of sections.entries()) {
    const current = docSectionId(section, index);
    const upstream = officialId(section.title, 'section');
    if (upstream !== current && !used.has(upstream)) aliases.set(upstream, current);
    for (const block of section.content) {
      if (block.type !== 'heading' || !block.text) continue;
      const preferred = officialId(`${section.title} ${block.text}`, `${upstream}-heading`);
      let id = preferred;
      for (let suffix = 2; used.has(id) || aliases.has(id); suffix += 1) id = `${preferred}-${suffix}`;
      used.add(id);
      blocks.set(block, id);
    }
  }
  return {blocks, aliases};
}

export function formatDocCommands(text: string): string {
  // snapshot-docs compiles real `{@command}` and `{@pm}` directives through
  // the upstream CLI and then applies the docsite invocation stem. Directives
  // still visible here are escaped examples in the authoring documentation
  // (`{@@command}` in source) and must render literally.
  return text;
}

export function formatDocProse(text: string, slug: string): string {
  // Real `{@link}` directives are likewise compiled before snapshotting. Only
  // ordinary Markdown fragment links still need the hash-routed docs path.
  return text.replace(/\]\(#(?!\/)([^)]+)\)/g, (_match, section: string) => `](#${docPath(slug, section)})`);
}
