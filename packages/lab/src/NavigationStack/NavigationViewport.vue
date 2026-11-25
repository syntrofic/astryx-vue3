<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onBeforeUnmount, useTemplateRef, watch} from 'vue';
import {useNavigationScrollEdge} from './useNavigationScrollEdge';
import {focusOutlineProps, useScrollableArea} from '@syntrofic/core';

const props = defineProps<{title: string; hasLargeTitle: boolean; hidden?: boolean}>();
const emit = defineEmits<{titleCollapse: [collapsed: boolean]}>();
const largeTitle = useTemplateRef<HTMLHeadingElement>('largeTitle');
const sentinel = useTemplateRef<HTMLElement>('sentinel');
const veil = useTemplateRef<HTMLElement>('veil');
const focus = focusOutlineProps.focusVisible();
const {viewportRef, contentRef, getViewportProps, getContentProps} = useScrollableArea({
  axis: 'block',
  overscroll: 'contain',
  keyboardAccess: () => ({owner: 'contentOrViewport', label: props.title}),
});
useNavigationScrollEdge(viewportRef, sentinel, veil, () => !props.hidden);

function readLargeTitle() {
  const title = largeTitle.value;
  const viewport = viewportRef.value;
  if (!title || !viewport) {
    emit('titleCollapse', false);
    return;
  }
  if (props.hidden) return;
  emit('titleCollapse', title.offsetHeight > 0 && viewport.scrollTop >= title.offsetTop + title.offsetHeight - 44);
}

watch([viewportRef, largeTitle, () => props.hidden], ([viewport, title, hidden], _, cleanup) => {
  readLargeTitle();
  const Observer = viewport?.ownerDocument.defaultView?.ResizeObserver;
  if (!Observer || !viewport || !title || hidden) return;
  const observer = new Observer(readLargeTitle);
  observer.observe(viewport);
  observer.observe(title);
  cleanup(() => observer.disconnect());
}, {flush: 'post'});
onBeforeUnmount(() => emit('titleCollapse', false));
</script>

<template>
  <div ref="viewportRef" class="astryx-navigation-stack__scroll" data-navigation-scroll
    v-bind="getViewportProps(focus)" @scroll.passive="readLargeTitle">
    <div v-if="!hasLargeTitle" ref="sentinel" class="astryx-navigation-stack__edge-sentinel" data-navigation-scroll-edge-sentinel aria-hidden="true" />
    <div ref="contentRef" v-bind="getContentProps()">
      <template v-if="hasLargeTitle">
        <h1 ref="largeTitle" data-navigation-large-title tabindex="-1" v-bind="focus">{{ title }}</h1>
        <div ref="sentinel" class="astryx-navigation-stack__edge-sentinel astryx-navigation-stack__edge-sentinel--after-title"
          data-navigation-scroll-edge-sentinel aria-hidden="true" />
      </template>
      <slot />
    </div>
  </div>
  <div ref="veil" data-navigation-scroll-edge class="astryx-navigation-stack__edge" aria-hidden="true" />
</template>
