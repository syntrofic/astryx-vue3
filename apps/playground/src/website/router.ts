/**
 * 官网极简 hash 路由（不引入 vue-router：仓库禁止新增依赖）。
 *
 * 官方站点路径：/、/docs/getting-started、/components、/templates、/themes、/playground。
 * 这里映射为 `#/`、`#/docs/getting-started`、`#/components` 等，刷新/直达均可。
 */
import {computed, onMounted, ref, watch} from 'vue';

export type SitePage =
  | 'home'
  | 'docs'
  | 'components'
  | 'templates'
  | 'themes'
  | 'theme-preview'
  | 'playground'
  | 'storybook'
  | 'sandbox'
  | 'blog'
  | 'changelog'
  | 'community'
  | 'not-found';

function readHash(): string {
  if (typeof window === 'undefined') return '/';
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw.startsWith('/')) {
    const query = new URLSearchParams(window.location.search);
    const path = query.get('path');
    const story = path && /^\/(story|docs)\/[a-z0-9-]+$/.test(path);
    const canvas = /\/iframe\.html$/.test(window.location.pathname);
    if (story || canvas) return `/storybook/link?${query}${raw ? `#${raw}` : ''}`;
    if (/\/storybook(?:\/(?:index\.html)?)?$/.test(window.location.pathname)) {
      return `/storybook${raw ? `#${raw}` : ''}`;
    }
    if (!raw) return '/';
  }
  return raw.startsWith('/') ? raw : `/${raw}`;
}

/**
 * Upstream redirect parity: `/templates/<slug>` → `/templates?preview=<slug>`
 * (upstream `apps/docsite/src/app/(site)/templates/[slug]/page.tsx` redirects
 * every slug, known or not — the gallery itself strips invalid `preview`
 * params). Hash-routed form of the same contract. Returns null when no
 * redirect applies.
 */
function templatesSlugRedirect(path: string): string | null {
  const withoutFragment = path.split('#', 1)[0] ?? '';
  const pathname = (withoutFragment.split('?', 1)[0] ?? '').replace(/\/+$/, '');
  const match = /^\/templates\/([A-Za-z0-9-]+)$/.exec(pathname);
  const slug = match?.[1];
  return slug != null ? `/templates?preview=${encodeURIComponent(slug)}` : null;
}

/**
 * Upstream redirect parity: `/themes/<name>` → `/themes?theme=<name>`.
 * The explorer itself canonicalizes an unknown theme to neutral.
 */
function themesSlugRedirect(path: string): string | null {
  const withoutFragment = path.split('#', 1)[0] ?? '';
  const pathname = (withoutFragment.split('?', 1)[0] ?? '').replace(/\/+$/, '');
  const match = /^\/themes\/([A-Za-z0-9-]+)$/.exec(pathname);
  const slug = match?.[1];
  return slug != null ? `/themes?theme=${encodeURIComponent(slug)}` : null;
}

function applyHashRedirects(): void {
  if (typeof window === 'undefined') return;
  const path = readHash();
  const target = templatesSlugRedirect(path) ?? themesSlugRedirect(path);
  if (target == null) return;
  const url = new URL(window.location.href);
  url.hash = `#${target}`;
  // replaceState does not fire hashchange; callers re-read explicitly.
  window.history.replaceState(window.history.state, '', url);
}

applyHashRedirects();

/** 当前路径（`/`、`/docs/getting-started` …）。 */
export const currentPath = ref(readHash());
const repeatedNavigation = ref(0);

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    applyHashRedirects();
    currentPath.value = readHash();
  });
}

/** 跳转；`path` 以 `/` 开头。 */
export function navigate(path: string, {replace = false} = {}): void {
  if (typeof window === 'undefined') return;
  if (readHash() === path) {
    repeatedNavigation.value += 1;
  } else if (replace) {
    const url = new URL(window.location.href);
    url.hash = `#${path}`;
    window.history.replaceState(window.history.state, '', url);
    currentPath.value = readHash();
  } else window.location.hash = `#${path}`;
}

export interface ResolvedRoute {
  page: SitePage;
  docSlug: string;
  /** Component detail entry name for `/components/<Name>` routes. */
  componentName?: string;
  /** Raw query string (without `?`) preserved inside the hash route. */
  query?: string;
  section?: string;
  storyCanvas?: {settings?: string};
  storyLink?: string;
  storySettings?: string;
}

const sandboxPreviewScenes = new Set([
  'pages/animated-layout-perf', 'pages/butter-palette', 'pages/codeblock-perf', 'pages/dictation-lab',
  'pages/diffviewer-perf', 'pages/doc-discover', 'pages/doc-docs', 'pages/doc-home', 'pages/documentation',
  'pages/example-cards', 'pages/gothic-palette', 'pages/markdown-perf', 'pages/neutral-palette',
  'pages/showcase-components', 'pages/showcase-header', 'pages/stone-palette', 'pages/y2k-palette',
]);

// Raw routes and the SandboxShell pages that bypass its navigation rail.
const unframedSandboxScenes = new Set([
  'pages/alert-dialog-cases', 'pages/bottom-sheet-pull', 'pages/chat-layout', 'pages/color-studio',
  'pages/list-reorder-cases', 'pages/menu-press-cases', 'pages/minute-wheel-loop', 'pages/mobile-prototypes',
  'pages/mobile-spacing', 'pages/mobile-type', 'pages/palette-generator', 'pages/perf-scenes',
  'pages/scroll-edge-taps', 'pages/shell-lab', 'pages/swipe-actions-cases', 'pages/tap-targets', 'pages/text-types',
]);

function sandboxScenePath(slug: string): string {
  return slug.split('?', 1)[0]?.replace(/\/$/, '') ?? '';
}

export function usesSandboxPreviewShell(slug: string): boolean {
  return sandboxPreviewScenes.has(sandboxScenePath(slug));
}

export function sandboxTemplatePreviewId(slug: string): string | undefined {
  return /^templates\/([\w-]+)$/.exec(sandboxScenePath(slug))?.[1];
}

export const sandboxTemplatePreviewPath = (id: string) => `/sandbox/templates/${encodeURIComponent(id)}`;

export function isUnframedSandboxScene(slug: string): boolean {
  return unframedSandboxScenes.has(sandboxScenePath(slug));
}

function decodeSection(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function resolveRoute(path: string): ResolvedRoute {
  const [rawPathname = '/', fragment] = path.split('#', 2);
  const queryStart = rawPathname.indexOf('?');
  const pathname = queryStart < 0 ? rawPathname : rawPathname.slice(0, queryStart);
  const query = queryStart < 0 ? undefined : rawPathname.slice(queryStart + 1);
  const [area = '', slug = ''] = pathname.slice(1).split('/');
  const section = decodeSection(fragment);
  switch (area) {
    case 'docs':
      return {page: 'docs', docSlug: pathname.slice('/docs/'.length).replace(/\/$/, '') || 'getting-started', section};
    case 'changelog':
      return {page: 'changelog', docSlug: pathname.slice('/changelog/'.length).replace(/\/$/, ''), section};
    case 'blog':
      return {page: 'blog', docSlug: pathname.slice('/blog/'.length).replace(/\/$/, ''), section};
    case 'storybook': {
      const docSlug = pathname.slice('/storybook/'.length).replace(/\/$/, '');
      if (docSlug.startsWith('link?')) return {page: 'storybook', docSlug: '', storyLink: docSlug.slice(5), section};
      const canvas = /^([^/?]+\/docs(?:\/[^/?]+)*|[^/?]+\/[^/?]+)\/canvas(?:\?(.*))?$/.exec(docSlug);
      if (canvas) return {page: 'storybook', docSlug: canvas[1], storyCanvas: {settings: canvas[2]}, section};
      const query = docSlug.indexOf('?');
      return query < 0 ? {page: 'storybook', docSlug, section}
        : {page: 'storybook', docSlug: docSlug.slice(0, query), storySettings: docSlug.slice(query + 1), section};
    }
    case 'sandbox':
      return {page: 'sandbox', docSlug: pathname.slice('/sandbox/'.length).replace(/\/$/, ''), section};
    case 'playground':
      return {page: 'playground', docSlug: slug, section};
    case 'theme-preview':
      return {page: 'theme-preview', docSlug: slug, section};
    case 'components': {
      const componentName = decodeSection(slug) || undefined;
      return {page: 'components', docSlug: componentName ?? '', componentName, query, section};
    }
    case 'templates':
    case 'themes':
    case 'community':
      return {page: area, docSlug: '', query, section};
    default:
      // Upstream parity: only `/` itself is home. Any other unmatched path is
      // the branded 404 (upstream `not-found.tsx` is the global fallback), it
      // must never silently render the landing page.
      return area === '' ? {page: 'home', docSlug: ''} : {page: 'not-found', docSlug: '', query, section};
  }
}

export const componentSection = (name: string) => `component-${name}`;
export const templateSection = (id: string) => `template-${id}`;

export function revealSiteSection(section: string | undefined): void {
  if (section == null || typeof document === 'undefined') return;
  const target = document.getElementById(section);
  if (target == null) return;
  target.focus({preventScroll: true});
  target.scrollIntoView({block: 'start'});
}

/** Route sections become available when their lazy page has finished rendering. */
export function useSiteSection(page: SitePage): void {
  const reveal = () => {
    const route = resolveRoute(currentPath.value);
    if (route.page === page) revealSiteSection(route.section);
  };
  onMounted(reveal);
  watch([currentPath, repeatedNavigation], reveal, {flush: 'post'});
}

export function useRoute() {
  return {
    path: currentPath,
    route: computed(() => {
      // Selecting the same result again should reveal it in its current view.
      void repeatedNavigation.value;
      return resolveRoute(currentPath.value);
    }),
    navigate,
  };
}
