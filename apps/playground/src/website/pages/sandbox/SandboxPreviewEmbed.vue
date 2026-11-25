<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox providers (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, onMounted, provide, ref, watch} from 'vue';
import {LayerProvider} from '@syntrofic/core/Layer';
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import {ToastViewport} from '@syntrofic/core/Toast';
import {SITE_THEMES} from '../../data/themes';
import {sandboxTemplatePreviewId, usesSandboxPreviewShell} from '../../router';
import {sandboxPreviewLink} from './sandboxSceneLinks';

const props = defineProps<{settings: URLSearchParams}>();
const name = ref('neutral');
const mode = ref<'light' | 'dark'>('light');
const theme = computed<DefinedTheme>(() => ({name: name.value, __built: true, tokens: {}}));

provide(sandboxPreviewLink, path => {
  const route = path.slice(1);
  if (!usesSandboxPreviewShell(route) && !sandboxTemplatePreviewId(route)) return path;
  const [page, query] = path.split('?', 2);
  const params = new URLSearchParams(query);
  params.set('embed', '1');
  params.set('theme', name.value);
  params.set('mode', mode.value);
  return `${page}?${params}`;
});

function isKnownTheme(value: unknown): value is string {
  return typeof value === 'string' && SITE_THEMES.some(theme => theme.name === value);
}

watch(() => props.settings, settings => {
  const requested = settings.get('theme');
  name.value = isKnownTheme(requested) ? requested : 'neutral';
  mode.value = settings.get('mode') === 'dark' ? 'dark' : 'light';
}, {immediate: true});

function syncTheme(event: MessageEvent<unknown>) {
  if (window.parent === window || event.source !== window.parent || event.origin !== window.location.origin) return;
  const data = event.data;
  if (!data || typeof data !== 'object' || !('type' in data) || data.type !== 'astryx-theme-sync') return;
  if ('theme' in data && isKnownTheme(data.theme)) name.value = data.theme;
  if ('mode' in data && (data.mode === 'light' || data.mode === 'dark')) mode.value = data.mode;
}

onMounted(() => {
  window.addEventListener('message', syncTheme);
  if (window.parent !== window) {
    window.parent.postMessage({type: 'astryx-preview-ready'}, window.location.origin);
  }
});
onBeforeUnmount(() => window.removeEventListener('message', syncTheme));
</script>

<template>
  <Theme :theme="theme" :mode="mode" class="sandbox-preview-embed">
    <LayerProvider><ToastViewport><slot /></ToastViewport></LayerProvider>
  </Theme>
</template>

<style scoped>
:global(html:has(.sandbox-preview-embed)),
:global(body:has(.sandbox-preview-embed)),
:global(#app:has(.sandbox-preview-embed)),
:global(#app > [data-astryx-theme]:has(.sandbox-preview-embed)) { block-size: 100%; }
.sandbox-preview-embed { display: block; block-size: 100%; }
</style>
