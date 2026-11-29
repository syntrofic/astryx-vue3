<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useAttrs, useTemplateRef} from 'vue';
import {useContainerReveal} from '@syntrofic/core/composables';
import type {MediaSliderPlacement} from './types';

defineOptions({inheritAttrs: false});
const props = defineProps<{hasSlider: boolean; placement: MediaSliderPlacement}>();
const attrs = useAttrs();
const root = useTemplateRef<HTMLDivElement>('root');
defineExpose({el: root});
const reveal = useContainerReveal(() => ({isEnabled: props.hasSlider}));
const container = computed(() => {
  const revealProps = reveal.getContainerProps();
  return {
    ...attrs,
    ...revealProps,
    class: [revealProps.class, 'astryx-media-control-group', attrs.class],
    style: [revealProps.style, attrs.style],
  };
});
const content = computed(() => reveal.getContentRevealProps({isLayoutPreserved: true}));
const gap = computed(() => props.placement === 'start'
  ? {paddingInlineEnd: 'var(--spacing-2)'}
  : {paddingInlineStart: 'var(--spacing-2)'});
</script>

<template>
  <!-- 官方 MediaVolume / MediaPlaybackRate 的分组不固定书写方向：滑块在
       placement='start'/'end' 的落点随网格布局按页面方向逻辑镜像，组内滑块的
       几何与键盘方向随核心 Slider 的方向处理。只有时间轴、时间读数与预制
       控制条强制 dir="ltr"（媒体时间方向与阅读方向无关）。 -->
  <div ref="root" v-bind="container"
    :data-placement="placement" :data-has-slider="hasSlider ? '' : undefined">
    <span v-if="hasSlider && placement === 'start'" v-bind="content" class="astryx-media-control-group__slider">
      <slot name="slider" :gap="gap" />
    </span>
    <slot />
    <span v-if="hasSlider && placement === 'end'" v-bind="content" class="astryx-media-control-group__slider">
      <slot name="slider" :gap="gap" />
    </span>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-media-control-group {
    display: grid;
    align-items: center;
    flex-shrink: 0;
    grid-template-columns: auto;
    transition: grid-template-columns var(--duration-fast) var(--ease-standard);
  }

  .astryx-media-control-group[data-has-slider][data-placement='start'] {
    justify-content: end;
    grid-template-columns: 0fr auto;
  }

  .astryx-media-control-group[data-has-slider][data-placement='end'] {
    justify-content: start;
    grid-template-columns: auto 0fr;
  }

  .astryx-media-control-group[data-has-slider][data-placement='start']:focus-within { grid-template-columns: 1fr auto; }
  .astryx-media-control-group[data-has-slider][data-placement='end']:focus-within { grid-template-columns: auto 1fr; }

  @media (hover: hover) {
    .astryx-media-control-group[data-has-slider][data-placement='start']:hover:where(:not(:disabled, [aria-disabled='true'])) {
      grid-template-columns: 1fr auto;
    }
    .astryx-media-control-group[data-has-slider][data-placement='end']:hover:where(:not(:disabled, [aria-disabled='true'])) {
      grid-template-columns: auto 1fr;
    }
  }

  @media (pointer: coarse) {
    .astryx-media-control-group[data-has-slider][data-placement='start'] { grid-template-columns: 1fr auto; }
    .astryx-media-control-group[data-has-slider][data-placement='end'] { grid-template-columns: auto 1fr; }
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-media-control-group { transition-duration: 0s; }
  }

  .astryx-media-control-group__slider {
    display: block;
    min-width: 0;
    overflow: clip;
    overflow-clip-margin: var(--spacing-1);
  }

  @container (max-width: 480px) {
    .astryx-media-control-group__slider { display: none; }
  }
}
</style>
