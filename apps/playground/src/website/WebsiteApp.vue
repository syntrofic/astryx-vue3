<script setup lang="ts">
/**
 * 官网根组件：主题（官方 astryx 品牌主题）+ Toast 宿主 + hash 路由 + 页头/页脚。
 */
import {computed, defineAsyncComponent, onMounted, ref, watch} from 'vue';
import {Theme} from '@syntrofic/core/theme';
import {ToastViewport} from '@syntrofic/core/Toast';
import {useRoute} from './router';
import {astryxTheme} from './theme';
import SiteHeader from './site/SiteHeader.vue';
import SiteFooter from './site/SiteFooter.vue';
import HomePage from './pages/HomePage.vue';
import './website.css';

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
  'theme-preview': ThemeEditorAppPreview,
} as const;

const currentPage = computed(() => PAGES[route.value.page] ?? HomePage);
const isSandbox = computed(() => route.value.page === 'sandbox');

// 官方站点的明暗切换（Theme mode），默认浅色。
const mode = ref<'light' | 'dark'>('light');
try {
  const stored = window.localStorage.getItem('astryx-site-mode');
  if (stored === 'dark' || stored === 'light') mode.value = stored;
} catch {
  /* localStorage 不可用时保持默认 */
}

const toggleTheme = () => {
  mode.value = mode.value === 'dark' ? 'light' : 'dark';
  try {
    window.localStorage.setItem('astryx-site-mode', mode.value);
  } catch {
    /* noop */
  }
};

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
  <Theme v-else :theme="astryxTheme" :mode="mode">
    <ToastViewport>
      <div class="site">
        <SiteHeader :page="route.page" :mode="mode" @toggle-theme="toggleTheme" />
        <main>
          <component :is="currentPage" :doc-slug="route.docSlug"
            v-bind="route.page === 'blog' ? {mode} : route.page === 'storybook' ? {initialSettings: route.storySettings} : {}" />
        </main>
        <SiteFooter :mode="mode" @toggle-theme="toggleTheme" />
      </div>
    </ToastViewport>
  </Theme>
</template>
