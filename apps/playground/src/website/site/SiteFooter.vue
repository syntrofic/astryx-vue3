<script setup lang="ts">
/** Footer parity with upstream SiteFooter.tsx: five-column nav row, divider,
 * then Meta Open Source / legal / dynamic copyright row. */
import {computed} from 'vue';
import {currentPath, navigate} from '../router';
import {BRAND_WORDMARK, META_OPEN_SOURCE} from './brandMarks';
import {SOCIAL_ICONS} from './icons';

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
  {label: 'Terms of use', href: 'https://opensource.fb.com/legal/terms'},
  {label: 'Privacy policy', href: 'https://opensource.fb.com/legal/privacy'},
] as const;

const go = (path: string) => navigate(path.replace(/\/$/, '') || '/');
const year = new Date().getFullYear();
const copyright = `©${year} Meta Platforms, Inc.`;

// The pinned upstream docsite is its canary line, so the sibling is Latest.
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
          <a :href="versionHref" target="_blank" rel="noopener noreferrer">Latest docs</a>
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
        <a
          class="s-footer__open-source"
          href="https://opensource.fb.com"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Meta Open Source"
          v-html="META_OPEN_SOURCE" />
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
