<script setup lang="ts">
/**
 * 官网页脚（官方首页 footer 等价物）：
 * 品牌字标 + Meta Open Source、站点导航、社交图标、法律链接。
 */
import {computed} from 'vue';
import {currentPath, navigate} from '../router';
import {BRAND_WORDMARK, META_OPEN_SOURCE} from './brandMarks';
import {SOCIAL_ICONS} from './icons';

defineProps<{mode: 'light' | 'dark'}>();
const emit = defineEmits<{(e: 'toggle-theme'): void}>();

const FOOTER_LINKS = [
  {label: 'Docs', path: '/docs/getting-started'},
  {label: 'Components', path: '/components'},
  {label: 'Templates', path: '/templates'},
  {label: 'Themes', path: '/themes'},
  {label: 'Playground', path: '/playground'},
  {label: 'Storybook', path: '/storybook'},
  {label: 'Sandbox', path: '/sandbox'},
  {label: 'Blog', path: '/blog'},
  {label: 'Community', path: '/community'},
  {label: 'Changelog', path: '/changelog'},
];
const canaryHref = computed(() => {
  const [path = '/', section] = currentPath.value.split('#', 2);
  const topic = path.startsWith('/docs/') ? path.slice('/docs/'.length) : '';
  const landing = path.startsWith('/storybook') ? '/storybook/' :
    topic ? `/docs/${topic.replace(/^packages\//, '').replaceAll('/', '-')}` : path;
  return `https://astryx-canary.vercel.app${landing}${section ? `#${section}` : ''}`;
});

const go = (path: string) => navigate(path);
</script>

<template>
  <footer class="s-footer">
    <div class="site-container">
      <div class="s-footer__top">
        <div class="s-footer__brand">
          <a
            class="s-footer__wordmark"
            href="#/"
            aria-label="Astryx home"
            @click.prevent="go('/')"
            v-html="BRAND_WORDMARK" />
          <span class="s-footer__open-source">
            <span v-html="META_OPEN_SOURCE" />
          </span>
        </div>

        <nav class="s-footer__nav" aria-label="Footer">
          <template v-for="link in FOOTER_LINKS" :key="link.label">
            <a
              v-if="'path' in link && link.path"
              :href="`#${link.path}`"
              @click.prevent="go(link.path)">
              {{ link.label }}
            </a>
            <a v-else :href="link.href" target="_blank" rel="noopener noreferrer">
              {{ link.label }}
            </a>
          </template>
          <a :href="canaryHref" target="_blank" rel="noopener noreferrer">Canary docs</a>
        </nav>

        <div class="s-footer__social">
          <a
            v-for="icon in SOCIAL_ICONS"
            :key="icon.label"
            class="site-icon-button"
            :href="icon.href"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="icon.label"
            :title="icon.label"
            v-html="icon.html" />
          <button
            class="site-icon-button"
            type="button"
            aria-label="Switch color mode"
            title="Switch color mode"
            @click="emit('toggle-theme')">
            {{ mode === 'dark' ? '☀' : '☾' }}
          </button>
        </div>
      </div>

      <div class="s-footer__bottom">
        <span>© Meta Open Source</span>
        <span class="s-footer__legal">
          <a href="https://opensource.fb.com/legal/terms/" target="_blank" rel="noopener noreferrer">Terms of use</a>
          <a href="https://opensource.fb.com/legal/privacy/" target="_blank" rel="noopener noreferrer">Privacy policy</a>
        </span>
        <span class="s-footer__meta-right">©2026 Meta Platforms, Inc.</span>
      </div>
    </div>
  </footer>
</template>
