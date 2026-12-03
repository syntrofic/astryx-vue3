<script setup lang="ts">
/** Footer nav plus a community-port attribution row. Meta brand marks are
 * not used; this site is a community Vue 3 port, not an official Meta site. */
import {computed} from 'vue';
import {currentPath, navigate} from '../router';
import {BRAND_WORDMARK} from './brandMarks';
import {SOCIAL_ICONS} from './icons';

const VUE_REPO = 'https://github.com/syntrofic/astryx-vue3';

const FOOTER_LINKS = [
  {label: 'Docs', path: '/docs/getting-started'},
  {label: 'Components', path: '/components'},
  {label: 'Templates', path: '/templates'},
  {label: 'Themes', path: '/themes'},
  {label: 'Playground', path: '/playground'},
  {label: 'Storybook', path: '/storybook/'},
  {label: 'Sandbox', path: '/sandbox/'},
  {label: 'Blog', path: '/blog'},
  {label: 'Community', path: '/community'},
  {label: 'Changelog', path: '/changelog'},
] as const;

const LEGAL_LINKS = [
  {label: 'Vue 3 repo', href: VUE_REPO},
  {label: 'Official Astryx docs', href: 'https://astryx.atmeta.com/'},
] as const;

const go = (path: string) => navigate(path.replace(/\/$/, '') || '/');
const copyright = 'Community Vue 3 port by Syntrofic. Not affiliated with Meta.';

const versionHref = computed(() => {
  const [path = '/'] = currentPath.value.split('#', 2);
  return `https://astryx.atmeta.com${path.startsWith('/') ? path : `/${path}`}`;
});
</script>

<template>
  <footer class="s-footer" role="contentinfo">
    <div class="site-container">
      <div class="s-footer__row s-footer__row--nav">
        <a
          class="s-footer__wordmark"
          href="#/"
          aria-label="Astryx"
          @click.prevent="go('/')"
          v-html="BRAND_WORDMARK" />

        <nav class="s-footer__nav" aria-label="Footer">
          <a
            v-for="link in FOOTER_LINKS"
            :key="link.label"
            :href="`#${link.path}`"
            @click.prevent="go(link.path)">
            {{ link.label }}
          </a>
          <a :href="versionHref" target="_blank" rel="noopener noreferrer">Latest official docs</a>
        </nav>

        <div class="s-footer__social">
          <a
            v-for="icon in SOCIAL_ICONS"
            :key="icon.label"
            class="site-icon-button site-icon-button--secondary"
            :href="icon.href"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="icon.label"
            :title="icon.label"
            v-html="icon.html" />
        </div>
      </div>

      <div class="s-footer__divider" aria-hidden="true" />

      <div class="s-footer__row s-footer__row--legal">
        <span class="s-footer__port-label">Vue 3 community port</span>
        <div class="s-footer__legal">
          <a
            v-for="link in LEGAL_LINKS"
            :key="link.label"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer">
            {{ link.label }}
          </a>
        </div>
        <span class="s-footer__copyright">{{ copyright }}</span>
      </div>
    </div>
  </footer>
</template>
