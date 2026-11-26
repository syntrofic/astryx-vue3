<script setup lang="ts">
// Adapted from Astryx Lab DiffViewer v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {useScrollableArea} from '@syntrofic/core/ScrollableArea';
import type {DiffViewerSide} from './diffTypes';

const props = defineProps<{side: DiffViewerSide; label: string; columns: string; isWrapped: boolean; onScroll?: (event: Event) => void}>();
const {viewportRef, contentRef, getViewportProps, getContentProps} = useScrollableArea({
  axis: 'inline',
  keyboardAccess: () => ({owner: 'viewport', role: 'group', label: props.label}),
});
const viewport = computed(() => {
  const attrs = getViewportProps({class: 'diff-viewer__pane', onScroll: props.onScroll});
  if (attrs['data-scrollable-inline'] === 'true') return {...attrs, style: {...attrs.style, overscrollBehaviorX: 'none' as const}};
  return attrs;
});
defineExpose({el: viewportRef});
</script>

<template>
  <div ref="viewportRef" v-bind="viewport" :data-diff-pane="side">
    <div ref="contentRef" role="table" v-bind="getContentProps({class: ['diff-viewer__table', 'diff-viewer__pane-table',
      isWrapped ? 'diff-viewer__table--wrapped' : 'diff-viewer__table--unwrapped'], style: {gridTemplateColumns: columns}})">
      <slot />
    </div>
  </div>
</template>
