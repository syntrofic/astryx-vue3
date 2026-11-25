<script setup lang="ts">
/**
 * 官网顶栏（官方 astryx.atmeta.com 的 AppShellHeader/TopNav 等价物）。
 *
 * 复刻要点：48px 高、home 透明 / 子页面 surface + 底边线、居中导航胶囊、
 * 右侧 search / GitHub / community / 主题切换 / 黑色 Get started 胶囊。
 */
import {computed, defineAsyncComponent, onMounted, onUnmounted, ref} from 'vue';
import type {SitePage} from '../router';
import {navigate} from '../router';
import {BRAND_MARK} from './brandMarks';
import {ICON_GITHUB, ICON_HEART, ICON_MENU, ICON_MOON, ICON_SEARCH, ICON_SUN} from './icons';

const props = defineProps<{
  page: SitePage;
  mode: 'light' | 'dark';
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
});
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('keydown', onShortcut);
});

const isSurface = computed(() => !isHome.value || scrolled.value);

const go = (path: string) => {
  mobileOpen.value = false;
  navigate(path);
};

const isActive = (page: string) =>
  props.page === page || (page === 'themes' && props.page === 'themes');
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
          @click="openSearch">
          <span v-html="ICON_SEARCH" />
        </button>
        <a
          class="site-icon-button"
          href="https://github.com/meta/astryx"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          title="GitHub">
          <span v-html="ICON_GITHUB" />
        </a>
        <a
          class="site-icon-button"
          href="#/community"
          aria-label="Community"
          title="Community"
          @click.prevent="go('/community')">
          <span v-html="ICON_HEART" />
        </a>
        <button
          class="site-icon-button"
          type="button"
          :aria-label="mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
          :title="mode === 'dark' ? 'Light mode' : 'Dark mode'"
          @click="emit('toggle-theme')">
          <span v-html="mode === 'dark' ? ICON_SUN : ICON_MOON" />
        </button>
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
