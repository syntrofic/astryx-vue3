<script setup lang="ts">
/**
 * 官网顶栏（官方 astryx.atmeta.com 的 AppShellHeader/TopNav 等价物）。
 *
 * 复刻要点：48px 高、home 透明 / 子页面 surface + 底边线、居中导航胶囊、
 * 右侧 search / GitHub / community / 主题切换 / 黑色 Get started 胶囊。
 */
import {computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch} from 'vue';
import type {SitePage} from '../router';
import {navigate} from '../router';
import {BRAND_MARK} from './brandMarks';
import {ICON_GITHUB, ICON_HEART, ICON_MENU, ICON_MOON, ICON_SEARCH, ICON_SUN} from './icons';
import {scheduleSearchWarmup, startSearchWarmup} from '../search/warmup';

const props = defineProps<{
  page: SitePage;
  mode: 'light' | 'dark';
  themeMode: 'system' | 'light' | 'dark';
}>();

const emit = defineEmits<{(e: 'toggle-theme'): void}>();

const NAV_ITEMS = [
  {label: 'Docs', path: '/docs/getting-started', page: 'docs'},
  {label: 'Components', path: '/components', page: 'components'},
  {label: 'Templates', path: '/templates', page: 'templates'},
  {label: 'Themes', path: '/themes', page: 'themes'},
  {label: 'Playground', path: '/playground', page: 'playground'},
] as const;

const SiteSearch = defineAsyncComponent(() => import('./SiteSearch.vue'));
const isHome = computed(() => props.page === 'home');
const scrolled = ref(false);
const mobileOpen = ref(false);
const searchLoaded = ref(false);
const searchOpen = ref(false);
const searchButton = ref<HTMLButtonElement | null>(null);

function openSearch(): void {
  if (searchOpen.value) return;
  mobileOpen.value = false;
  searchButton.value?.focus({preventScroll: true});
  searchLoaded.value = true;
  searchOpen.value = true;
}

function onShortcut(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing || event.repeat
      || !event.metaKey && !event.ctrlKey || event.altKey || event.shiftKey
      || event.key.toLowerCase() !== 'k') return;
  event.preventDefault();
  openSearch();
}

const onScroll = () => {
  scrolled.value = (window.scrollY ?? 0) > 8;
};
onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('keydown', onShortcut);
  scheduleSearchWarmup();
});
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('keydown', onShortcut);
});

const isSurface = computed(() => !isHome.value);
watch(isSurface, surface => {
  if (typeof document === 'undefined') return;
  if (surface) document.body.setAttribute('data-nav-mode', 'surface');
  else document.body.removeAttribute('data-nav-mode');
}, {immediate: true});
onUnmounted(() => document.body.removeAttribute('data-nav-mode'));


const go = (path: string) => {
  mobileOpen.value = false;
  navigate(path);
};

const isActive = (page: string) =>
  props.page === page || (page === 'docs' && props.page === 'changelog');
</script>

<template>
  <header
    class="site-header"
    :class="{'site-header--surface': isSurface}"
    :data-home="isHome ? '' : undefined">
    <div class="site-header__inner">
      <a
        class="site-header__logo"
        href="#/"
        aria-label="Astryx home"
        @click.prevent="go('/')"
        v-html="BRAND_MARK" />

      <nav class="site-header__nav" aria-label="Astryx navigation">
        <a
          v-for="item in NAV_ITEMS"
          :key="item.path"
          class="site-header__link"
          :href="`#${item.path}`"
          :aria-current="isActive(item.page) ? 'page' : undefined"
          @click.prevent="go(item.path)">
          {{ item.label }}
        </a>
      </nav>

      <div class="site-header__actions">
        <button
          ref="searchButton"
          class="site-icon-button"
          type="button"
          aria-label="Search"
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K Meta+K"
          title="Search (Ctrl/⌘ K)"
          @click="openSearch"
          @pointerenter="void startSearchWarmup()"
          @focus="void startSearchWarmup()">
          <span v-html="ICON_SEARCH" />
        </button>
        <button
          class="site-icon-button site-theme-toggle"
          type="button"
          :aria-label="mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'"
          :title="mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'"
          @click="emit('toggle-theme')">
          <span
            class="site-theme-icon site-theme-icon--moon"
            :class="themeMode === 'system' ? 'site-theme-icon--system' : mode === 'light' ? 'site-theme-icon--shown' : 'site-theme-icon--hidden'"
            v-html="ICON_MOON" />
          <span
            class="site-theme-icon site-theme-icon--sun"
            :class="themeMode === 'system' ? 'site-theme-icon--system' : mode === 'dark' ? 'site-theme-icon--shown' : 'site-theme-icon--hidden'"
            v-html="ICON_SUN" />
        </button>
        <a
          class="site-icon-button"
          href="#/community"
          aria-label="Community"
          title="Community"
          @click.prevent="go('/community')">
          <span v-html="ICON_HEART" />
        </a>
        <a
          class="site-icon-button"
          href="https://github.com/syntrofic/astryx-vue3"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          title="GitHub">
          <span v-html="ICON_GITHUB" />
        </a>
        <a
          class="site-header__cta"
          href="#/docs/getting-started"
          @click.prevent="go('/docs/getting-started')">
          Get started
        </a>
        <button
          class="site-icon-button site-header__mobile-toggle"
          type="button"
          aria-label="Menu"
          :aria-expanded="mobileOpen ? 'true' : 'false'"
          @click="mobileOpen = !mobileOpen">
          <span v-html="ICON_MENU" />
        </button>
      </div>
    </div>

    <div v-if="mobileOpen" class="site-mobile-menu">
      <a
        v-for="item in NAV_ITEMS"
        :key="item.path"
        :href="`#${item.path}`"
        @click.prevent="go(item.path)">
        {{ item.label }}
      </a>
    </div>
    <SiteSearch v-if="searchLoaded" v-model:is-open="searchOpen" />
  </header>
</template>
