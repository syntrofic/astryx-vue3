<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 PreviewShell (MIT).
import {computed, h, onMounted, onUnmounted, ref, shallowRef, watch} from 'vue';
import {Button, CodeBlock, CommandPalette, createStaticSource, DropdownMenu, LayerProvider, SegmentedControl,
  SegmentedControlItem, Text, TreeList, useClipboardCopy, type SearchableItem} from '@syntrofic/core';
import {Theme} from '@syntrofic/core/theme';
import {ToastViewport} from '@syntrofic/core/Toast';
import {navigate} from '../../router';
import {loadPreviewSource, previewFrameUrl, previewNavTree, previewPageLabel, previewPath, previewThemes,
  searchItems} from './previewShellData';
import {previewIcon} from './previewShellIcons';
import {readSandboxPreference, sandboxMode as mode, sandboxThemeName as theme, writeSandboxPreference} from './sandboxPreferences';

const props = defineProps<{docSlug: string; inline?: boolean}>();
const viewportWidths = {desktop: '100%', tablet: '768px', mobile: '375px'};
type Viewport = keyof typeof viewportWidths;

const toolbarHidden = ref(readSandboxPreference('sandbox-toolbar-hidden') === 'true');
const view = ref<'preview' | 'code'>('preview');
const viewport = ref<Viewport>('desktop');
const sidebarOpen = ref(false);
const searchOpen = ref(false);
const frame = shallowRef<HTMLIFrameElement | null>(null);
const iframeSrc = ref('');
const source = ref<string>();
const loading = ref(false);
const {copy, isCopied, isFailed} = useClipboardCopy({announce: 'Source copied', announceFailure: 'Source could not be copied'});
const scenePath = computed(() => previewPath(props.docSlug));
const themeEntry = computed(() => previewThemes.find(entry => entry.name === theme.value)!);
const pageName = computed(() => previewPageLabel(scenePath.value) ??
  (scenePath.value.split('/').at(-1) ?? 'Preview').replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()));
const navTree = computed(() => previewNavTree(scenePath.value));
const searchSource = createStaticSource(searchItems);
const themeItems = computed(() => previewThemes.map(entry => ({
  label: entry.label,
  onClick: () => { theme.value = entry.name; },
})));

watch(() => props.docSlug, slug => {
  if (typeof window === 'undefined') return;
  iframeSrc.value = previewFrameUrl(slug, theme.value, mode.value, window.location.href);
}, {immediate: true});
watch(scenePath, async (path, _, onCleanup) => {
  let active = true;
  onCleanup(() => { active = false; });
  source.value = undefined;
  loading.value = true;
  try {
    const code = await loadPreviewSource(path);
    if (active) source.value = code;
  } catch {
    if (active) source.value = undefined;
  } finally {
    if (active) loading.value = false;
  }
}, {immediate: true});

function syncTheme() {
  frame.value?.contentWindow?.postMessage({
    type: 'astryx-theme-sync', theme: theme.value, mode: mode.value,
  }, window.location.origin);
}
function onFrameReady(event: MessageEvent) {
  const contentWindow = frame.value?.contentWindow;
  if (!contentWindow || event.source !== contentWindow || event.origin !== window.location.origin) return;
  if (event.data?.type === 'astryx-preview-ready') syncTheme();
}
watch([theme, mode], syncTheme);
watch(toolbarHidden, hidden => writeSandboxPreference('sandbox-toolbar-hidden', String(hidden)));

function handleShortcut(event: KeyboardEvent) {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
  if (event.key === '\\') {
    event.preventDefault();
    toolbarHidden.value = !toolbarHidden.value;
  } else if (event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchOpen.value = true;
  }
}
onMounted(() => {
  window.addEventListener('keydown', handleShortcut);
  window.addEventListener('message', onFrameReady);
});
onUnmounted(() => {
  window.removeEventListener('keydown', handleShortcut);
  window.removeEventListener('message', onFrameReady);
});

function selectSearch(value: string) {
  searchOpen.value = false;
  if (searchItems.some(item => item.id === value)) navigate(value);
}
function renderSearchItem(item: SearchableItem, selected: boolean) {
  const details = item.auxiliaryData as {description?: string} | undefined;
  return h('div', {class: 'preview-shell__search-result', style: {fontWeight: selected ? 600 : 400}}, [
    h('span', item.label),
    details?.description ? h('small', details.description) : null,
  ]);
}
function copySource() {
  if (source.value) void copy(source.value);
}
function toggleMode() {
  mode.value = mode.value === 'light' ? 'dark' : 'light';
}
</script>

<template>
  <Theme :theme="themeEntry.theme" :mode="mode">
    <LayerProvider>
      <ToastViewport>
        <div class="preview-shell" data-preview-shell>
          <header v-if="!toolbarHidden" class="preview-shell__toolbar">
            <Button variant="ghost" size="sm" :label="sidebarOpen ? 'Hide sidebar' : 'Show sidebar'" :icon="previewIcon('sidebar')"
              is-icon-only :aria-expanded="sidebarOpen" :on-click="() => sidebarOpen = !sidebarOpen" />
            <div class="preview-shell__page">
              <button type="button" class="preview-shell__page-button" aria-haspopup="dialog" :aria-expanded="searchOpen" @click="searchOpen = true">
                <span>{{ pageName }}</span><component :is="previewIcon('chevron')" />
              </button>
            </div>
            <SegmentedControl :value="view" label="Toggle preview or code view" size="sm" :on-change="value => view = value === 'code' ? 'code' : 'preview'">
              <SegmentedControlItem value="preview" label="Preview" is-label-hidden :icon="previewIcon('eye')" />
              <SegmentedControlItem value="code" label="Code" is-label-hidden :icon="previewIcon('code')" />
            </SegmentedControl>
            <SegmentedControl v-if="view === 'preview' && !inline" :value="viewport" label="Viewport size" size="sm" :on-change="value => viewport = value as Viewport">
              <SegmentedControlItem value="desktop" label="Desktop" is-label-hidden :icon="previewIcon('desktop')" />
              <SegmentedControlItem value="tablet" label="Tablet" is-label-hidden :icon="previewIcon('tablet')" />
              <SegmentedControlItem value="mobile" label="Mobile" is-label-hidden :icon="previewIcon('phone')" />
            </SegmentedControl>
            <DropdownMenu :button="{label: themeEntry.label, variant: 'ghost', size: 'sm'}" has-chevron :items="themeItems" />
            <Button variant="ghost" size="sm" :label="mode === 'light' ? 'Light mode' : 'Dark mode'"
              :icon="previewIcon(mode === 'light' ? 'sun' : 'moon')" is-icon-only :on-click="toggleMode" />
            <Button variant="ghost" size="sm" :label="isCopied ? 'Copied' : isFailed ? 'Copy failed' : 'Copy source'"
              :icon="previewIcon(isCopied ? 'check' : 'copy')" :is-disabled="!source" is-icon-only :on-click="copySource" />
          </header>
          <CommandPalette :is-open="searchOpen" :search-source="searchSource" label="Navigate to page"
            :width="480" :render-item="renderSearchItem" @open-change="value => searchOpen = value" @value-change="selectSearch" />
          <div class="preview-shell__body">
            <nav v-if="sidebarOpen" class="preview-shell__nav" aria-label="Preview directory">
              <TreeList :items="navTree" density="compact" aria-label="Sandbox pages and templates" />
            </nav>
            <div v-if="view === 'preview' && inline" class="preview-shell__slot"><slot /></div>
            <div v-else-if="view === 'preview'" class="preview-shell__preview" :data-viewport="viewport">
              <iframe v-if="iframeSrc" ref="frame" :src="iframeSrc" :title="`${pageName} — ${viewport}`"
                sandbox="allow-scripts allow-same-origin" :style="{width: viewportWidths[viewport]}" @load="syncTheme" />
            </div>
            <div v-else class="preview-shell__source">
              <CodeBlock v-if="source" :code="source" language="html" title="Vue source" has-line-numbers has-copy-button width="100%" />
              <Text v-else color="secondary" class="preview-shell__source-status" role="status">{{ loading ? 'Loading source…' : 'Source not available' }}</Text>
            </div>
          </div>
        </div>
      </ToastViewport>
    </LayerProvider>
  </Theme>
</template>

<style scoped>
.preview-shell { display: flex; flex-direction: column; height: 100vh; height: 100dvh; color: var(--color-text-primary); background: var(--color-background-body); }
.preview-shell__toolbar { display: flex; align-items: center; gap: 8px; padding: 6px 12px; border-bottom: 1px solid var(--color-border-emphasized); background: var(--color-background-surface); flex-shrink: 0; z-index: 1000; position: relative; }
.preview-shell__page { flex: 1 1 auto; min-width: 0; }
.preview-shell__page-button { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; border: 0; background: none; color: inherit; cursor: pointer; border-radius: 6px; font: inherit; font-size: 13px; font-weight: 600; padding: 4px 8px; }
.preview-shell__page-button span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.preview-shell__page-button svg { flex-shrink: 0; opacity: .5; }
.preview-shell__search-result { display: flex; flex-direction: column; gap: 2px; padding: 2px 0; }
.preview-shell__search-result small { font-size: 12px; color: var(--color-text-secondary); }
.preview-shell__body { display: flex; flex: 1; min-height: 0; overflow: hidden; }
.preview-shell__nav { flex: 0 0 min(260px, 46vw); padding-block: 8px; border-inline-end: 1px solid var(--color-border-emphasized); background: var(--color-background-surface); overflow: auto; }
.preview-shell__preview { display: flex; justify-content: center; flex: 1; min-width: 0; min-height: 0; overflow: hidden; }
.preview-shell__preview iframe { height: 100%; max-width: 100%; border: 0; display: block; background: var(--color-background-body); }
.preview-shell__preview:not([data-viewport="desktop"]) { overflow: auto; padding: 24px 16px; background: var(--color-background-muted); }
.preview-shell__preview:not([data-viewport="desktop"]) iframe { border: 1px solid var(--color-border-emphasized); border-radius: 8px; }
.preview-shell__source { flex: 1; min-width: 0; overflow: auto; }
.preview-shell__slot { display: flex; flex: 1; min-width: 0; overflow: auto; }
.preview-shell__source-status { display: block; text-align: center; padding: 24px; }
@media (max-width: 630px) {
  .preview-shell__toolbar { flex-wrap: wrap; }
  .preview-shell__page { flex: 1 1 calc(100% - 48px); }
}
</style>
