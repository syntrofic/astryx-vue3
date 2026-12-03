<script setup lang="ts">
/**
 * 官网根组件：主题（官方 astryx 品牌主题）+ Toast 宿主 + hash 路由 + 页头/页脚。
 */
import {computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch} from 'vue';
import {Theme} from '@syntrofic/core/theme';
import {ToastViewport} from '@syntrofic/core/Toast';
import {useRoute} from './router';
import {astryxTheme} from './theme';
import SiteHeader from './site/SiteHeader.vue';
import SiteFooter from './site/SiteFooter.vue';
import HomePage from './pages/HomePage.vue';
import './website.css';
import './upstream-static.css';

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

const {route} = useRoute();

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
      <div class="site">
        <div class="site-port-banner" role="note">
          <p class="site-port-banner__inner">
            <span class="site-port-banner__full">This is a community Vue 3 port of Meta’s open source <a href="https://astryx.atmeta.com/" target="_blank" rel="noopener noreferrer">Astryx</a> design system. It is not affiliated with Meta.</span>
            <span class="site-port-banner__short">Community Vue 3 port of <a href="https://astryx.atmeta.com/" target="_blank" rel="noopener noreferrer">Astryx</a>. Not affiliated with Meta.</span>
          </p>
        </div>
        <SiteHeader :page="route.page" :mode="mode" :theme-mode="themeMode" @toggle-theme="toggleTheme" />
        <main class="site-main" :class="`site-main--${route.page}`">
          <component :is="currentPage" :doc-slug="route.docSlug"
            v-bind="route.page === 'blog' || route.page === 'playground' ? {mode} : route.page === 'storybook' ? {initialSettings: route.storySettings} : {}" />
        </main>
        <SiteFooter />
      </div>
    </ToastViewport>
  </Theme>
</template>
