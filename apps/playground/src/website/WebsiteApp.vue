<script setup lang="ts">
/**
 * 官网根组件：主题（官方 astryx 品牌主题）+ Toast 宿主 + hash 路由 + 页头/页脚。
 */
import {computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch} from 'vue';
import {Theme} from '@syntrofic/core/theme';
import {ToastViewport} from '@syntrofic/core/Toast';
import {useRoute} from './router';
import officialTitles from './data/officialTitles.generated.json';
import {astryxTheme} from './theme';
import SiteShell from './site/SiteShell.vue';
import SiteFooter from './site/SiteFooter.vue';
import HomePage from './pages/HomePage.vue';
import './website.css';
import './upstream-static.css';
import './upstream-block-static.css';

// 非首页按路由懒加载：7 套主题 CSS 与 174 个组件预览只在对应页面加载，
// 避免首屏 bundle 过大（官方站点同样是按路由分包）。
const ComponentsPage = defineAsyncComponent(() => import('./pages/ComponentsPage.vue'));
const TemplatesPage = defineAsyncComponent(() => import('./pages/TemplatesPage.vue'));
const ThemesPage = defineAsyncComponent(() => import('./pages/ThemesPage.vue'));
const DocsPage = defineAsyncComponent(() => import('./pages/DocsPage.vue'));
const BlogPage = defineAsyncComponent(() => import('./pages/BlogPage.vue'));
const ChangelogPage = defineAsyncComponent(() => import('./pages/ChangelogPage.vue'));
const PlaygroundPage = defineAsyncComponent(() => import('./pages/PlaygroundPage.vue'));
const StorybookPage = defineAsyncComponent(() => import('./pages/storybook/StorybookPage.vue'));
const StorybookLinkPage = defineAsyncComponent(() => import('./pages/storybook/StorybookLinkPage.vue'));
const SandboxPage = defineAsyncComponent(() => import('./pages/sandbox/SandboxPage.vue'));
const CommunityPage = defineAsyncComponent(() => import('./pages/CommunityPage.vue'));
const NotFoundPage = defineAsyncComponent(() => import('./pages/NotFoundPage.vue'));
const ThemeEditorAppPreview = defineAsyncComponent(() => import('./pages/themeEditor/ThemeEditorAppPreview.vue'));

const {route, path: currentPath} = useRoute();

// Per-route document.title, taken from the official page titles ("Button · Astryx").
const TITLES = officialTitles as Record<string, string>;
const pageTitle = (raw: string): string => {
  const pathname = (raw.split('#', 1)[0] ?? '').split('?', 1)[0]?.replace(/\/+$/, '') || '/';
  const direct = TITLES[pathname];
  if (direct) return direct;
  if (pathname === '/docs') return TITLES['/docs/getting-started'] ?? 'Astryx';
  return pathname === '/' ? 'Astryx Design System' : 'Page not found · Astryx';
};
watch(currentPath, next => { if (typeof document !== 'undefined') document.title = pageTitle(next); }, {immediate: true});

const PAGES = {
  home: HomePage,
  components: ComponentsPage,
  templates: TemplatesPage,
  themes: ThemesPage,
  docs: DocsPage,
  blog: BlogPage,
  changelog: ChangelogPage,
  playground: PlaygroundPage,
  storybook: StorybookPage,
  sandbox: SandboxPage,
  community: CommunityPage,
  'not-found': NotFoundPage,
  'theme-preview': ThemeEditorAppPreview,
} as const;

const currentPage = computed(() => PAGES[route.value.page] ?? HomePage);
const isSandbox = computed(() => route.value.page === 'sandbox');

// Upstream providers.tsx: first paint stays `system`; after mount the concrete
// mode follows the OS until the reader manually toggles it. No persistence.
type ConcreteMode = 'light' | 'dark';
type RawThemeMode = 'system' | ConcreteMode;
const OS_DARK_SCHEME = '(prefers-color-scheme: dark)';
const themeMode = ref<RawThemeMode>('system');
const osMode = ref<ConcreteMode>('light');
const isManual = ref(false);
const mode = computed<ConcreteMode>(() => themeMode.value === 'system' ? osMode.value : themeMode.value);

const readOsMode = (): ConcreteMode =>
  typeof window !== 'undefined' && window.matchMedia(OS_DARK_SCHEME).matches ? 'dark' : 'light';

const toggleTheme = () => {
  const shown = themeMode.value === 'system' ? readOsMode() : themeMode.value;
  isManual.value = true;
  themeMode.value = shown === 'dark' ? 'light' : 'dark';
};

let schemeListener: ((event: MediaQueryListEvent) => void) | null = null;
let schemeMedia: MediaQueryList | null = null;

watch(
  () => route.value,
  next => {
    if (typeof window === 'undefined') return;
    document.documentElement.style.scrollBehavior = next.storyCanvas || isSandbox.value || next.page === 'theme-preview' ? 'auto' : 'smooth';
    if (next.section == null) window.scrollTo({top: 0});
  },
);

onMounted(() => {
  document.documentElement.style.scrollBehavior = route.value.storyCanvas || isSandbox.value || route.value.page === 'theme-preview' ? 'auto' : 'smooth';
  schemeMedia = window.matchMedia(OS_DARK_SCHEME);
  const sync = () => {
    osMode.value = schemeMedia?.matches ? 'dark' : 'light';
    if (!isManual.value) themeMode.value = osMode.value;
  };
  schemeListener = sync;
  sync();
  schemeMedia.addEventListener('change', sync);
});

onUnmounted(() => {
  if (schemeMedia && schemeListener) schemeMedia.removeEventListener('change', schemeListener);
});
</script>

<template>
  <SandboxPage v-if="isSandbox" :doc-slug="route.docSlug" />
  <ThemeEditorAppPreview v-else-if="route.page === 'theme-preview'" :doc-slug="route.docSlug" :site-mode="mode" />
  <StorybookLinkPage v-else-if="route.storyLink !== undefined" :key="route.storyLink" :settings="route.storyLink" :section="route.section" />
  <ToastViewport v-else-if="route.storyCanvas">
    <StorybookPage :key="`${route.docSlug}?${route.storyCanvas.settings ?? ''}`"
      :doc-slug="route.docSlug" :standalone="route.storyCanvas" />
  </ToastViewport>
  <Theme v-else :theme="astryxTheme" :mode="themeMode">
    <ToastViewport>
      <!-- Official /playground is a full-bleed AppShell (no site TopNav). The
           page owns that shell so desktop chrome can match official. -->
      <PlaygroundPage v-if="route.page === 'playground'" :mode="mode" />
      <SiteShell v-else :page="route.page" :mode="mode" :theme-mode="themeMode" @toggle-theme="toggleTheme">
        <div class="site" :class="`site-main--${route.page}`">
          <main class="site-main" :class="`site-main--${route.page}`">
            <component :is="currentPage" :doc-slug="route.docSlug"
              v-bind="route.page === 'blog' ? {mode} : route.page === 'storybook' ? {initialSettings: route.storySettings} : {}" />
          </main>
          <SiteFooter />
        </div>
      </SiteShell>
    </ToastViewport>
  </Theme>
</template>
