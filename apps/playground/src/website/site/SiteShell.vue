<script setup lang="ts">
/**
 * Site chrome built from the library's own AppShell, TopNav and SideNav, the
 * way the upstream docsite is: a sticky 48px top navigation, an optional
 * 260px side navigation, and a page-scrolling content column that ends with
 * the footer. The community-port notice rides in the shell's banner slot.
 */
import {computed, defineAsyncComponent, onMounted, onUnmounted, ref} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Button} from '@syntrofic/core/Button';
import {TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core/TopNav';
import type {SitePage} from '../router';
import {BRAND_MARK} from './brandMarks';
import {ICON_GITHUB, ICON_HEART, ICON_MOON, ICON_SEARCH, ICON_SUN} from './icons';
import {scheduleSearchWarmup, startSearchWarmup} from '../search/warmup';
import {docsSidebarSlug} from './shellState';
import ComponentSideNav from './ComponentSideNav.vue';
import DocsSidebar from '../components/docs/DocsSidebar.vue';

const props = defineProps<{
  page: SitePage;
  mode: 'light' | 'dark';
  themeMode: 'system' | 'light' | 'dark';
}>();
const emit = defineEmits<{(e: 'toggle-theme'): void}>();

const SiteSearch = defineAsyncComponent(() => import('./SiteSearch.vue'));

const NAV_ITEMS = [
  {label: 'Docs', path: '/docs/getting-started', page: 'docs'},
  {label: 'Components', path: '/components', page: 'components'},
  {label: 'Templates', path: '/templates', page: 'templates'},
  {label: 'Themes', path: '/themes', page: 'themes'},
  {label: 'Playground', path: '/playground', page: 'playground'},
] as const;

const hasSideNav = computed(() => ['components', 'docs', 'changelog'].includes(props.page));
const isActive = (page: string) => props.page === page || (page === 'docs' && props.page === 'changelog');
const sidebarSlug = computed(() => (props.page === 'changelog' ? 'changelog' : docsSidebarSlug.value));

const searchLoaded = ref(false);
const searchOpen = ref(false);
function openSearch(): void {
  if (searchOpen.value) return;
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
onMounted(() => {
  window.addEventListener('keydown', onShortcut);
  scheduleSearchWarmup();
});
onUnmounted(() => window.removeEventListener('keydown', onShortcut));

// The header is transparent over the landing hero and a blurred surface elsewhere.
const isHome = computed(() => props.page === 'home');
</script>

<template>
  <AppShell variant="surface" height="auto" class="astryx-docs-shell site-shell" :data-home="isHome ? '' : undefined">
    <template #banner>
      <div class="site-port-banner" role="note">
        <p class="site-port-banner__inner">
          <span class="site-port-banner__full">This is a community Vue 3 port of Meta’s open source <a href="https://astryx.atmeta.com/" target="_blank" rel="noopener noreferrer">Astryx</a> design system. It is not affiliated with Meta.</span>
          <span class="site-port-banner__short">Community Vue 3 port of <a href="https://astryx.atmeta.com/" target="_blank" rel="noopener noreferrer">Astryx</a>. Not affiliated with Meta.</span>
        </p>
      </div>
    </template>
    <template #topNav>
      <TopNav label="Astryx navigation" class-name="site-chrome-nav">
        <template #heading>
          <TopNavHeading heading-href="#/" logo-label="Astryx">
            <template #logo><span class="site-logo" v-html="BRAND_MARK" /></template>
          </TopNavHeading>
        </template>
        <template #centerContent>
          <TopNavItem
            v-for="item in NAV_ITEMS"
            :key="item.path"
            :label="item.label"
            :href="`#${item.path}`"
            :is-selected="isActive(item.page)" />
        </template>
        <template #endContent>
          <span class="site-top-actions">
            <Button class-name="site-top-button" variant="ghost" label="Search" is-icon-only @click="openSearch" @pointerenter="void startSearchWarmup()" @focus="void startSearchWarmup()">
              <template #icon><span class="site-top-icon" v-html="ICON_SEARCH" /></template>
            </Button>
            <Button
              class-name="site-top-button" variant="ghost" is-icon-only
              :label="mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'"
              @click="emit('toggle-theme')">
              <template #icon><span class="site-top-icon" v-html="mode === 'light' ? ICON_MOON : ICON_SUN" /></template>
            </Button>
            <Button class-name="site-top-button" variant="ghost" label="Community" is-icon-only href="#/community">
              <template #icon><span class="site-top-icon" v-html="ICON_HEART" /></template>
            </Button>
            <Button class-name="site-top-button" variant="ghost" label="GitHub" is-icon-only href="https://github.com/syntrofic/astryx-vue3" target="_blank" rel="noopener noreferrer">
              <template #icon><span class="site-top-icon" v-html="ICON_GITHUB" /></template>
            </Button>
          </span>
          <Button class-name="site-top-button" variant="primary" label="Get started" href="#/docs/getting-started" />
        </template>
      </TopNav>
    </template>
    <template v-if="hasSideNav" #sideNav>
      <ComponentSideNav v-if="page === 'components'" />
      <DocsSidebar v-else :current-slug="sidebarSlug" />
    </template>
    <slot />
    <SiteSearch v-if="searchLoaded" v-model:is-open="searchOpen" />
  </AppShell>
</template>
