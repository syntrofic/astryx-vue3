<script setup lang="ts">
// Adapted from Astryx Sandbox 0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref, watch} from 'vue';
import {DiffViewer, type DiffViewerFile} from '@syntrofic/lab';
import {filePath, type ViewMode, type Mount} from './useDiffViewerPerf';

const props = defineProps<{
  file: DiffViewerFile; viewMode: ViewMode; language?: string; isCollapsed: boolean; viewport: HTMLElement | null; mount: Mount;
}>();
const emit = defineEmits<{collapsedChange: [path: string, isCollapsed: boolean]}>();
const slot = ref<HTMLDivElement | null>(null);
const isNear = ref(false);
const measured = ref<{layout: string; height: number} | null>(null);
const layout = computed(() => `${props.isCollapsed}:${props.viewMode}:${props.language ?? ''}`);

function changed(next: boolean): void {
  emit('collapsedChange', filePath(props.file), next);
}

const placeholderHeight = computed(() => {
  if (measured.value?.layout === layout.value) return measured.value.height;
  return props.isCollapsed ? 48 : 48 + 20 * props.file.hunks.reduce((count, hunk) => count + hunk.lines.length + 1, 0);
});

watch([slot, () => props.viewport], ([element, viewport], _, onCleanup) => {
  if (!element || !viewport) return;
  if (typeof IntersectionObserver === 'undefined') {
    isNear.value = true;
    return;
  }
  const intersection = new IntersectionObserver(entries => {
    const entry = entries.at(-1);
    if (entry) isNear.value = entry.isIntersecting;
  }, {root: viewport, rootMargin: '800px 0px'});
  intersection.observe(element);
  const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(entries => {
    const entry = entries.at(-1);
    if (entry && isNear.value && !element.firstElementChild?.hasAttribute('data-placeholder')) {
      const height = entry.contentRect.height;
      if (measured.value?.layout !== layout.value || measured.value.height !== height) measured.value = {layout: layout.value, height};
    }
  });
  resize?.observe(element);
  onCleanup(() => { intersection.disconnect(); resize?.disconnect(); });
}, {flush: 'post'});
</script>

<template>
  <DiffViewer v-if="mount === 'all'" :file="file" :view-mode="viewMode" :language="language" :is-collapsed="isCollapsed"
    :on-collapsed-change="changed" />
  <div v-else ref="slot" class="diffviewer-perf-file">
    <DiffViewer v-if="isNear" :file="file" :view-mode="viewMode" :language="language" :is-collapsed="isCollapsed"
      :on-collapsed-change="changed" />
    <div v-else aria-hidden="true" data-placeholder :style="{height: `${placeholderHeight}px`}" />
  </div>
</template>

<style scoped>
.diffviewer-perf-file { min-inline-size: 0; }
</style>
