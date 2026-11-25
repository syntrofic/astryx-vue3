<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useTemplateRef} from 'vue';
import {useContainerReveal} from '@syntrofic/core/composables';
import type {MediaSliderPlacement} from './types';

const props = defineProps<{hasSlider: boolean; placement: MediaSliderPlacement}>();
const root = useTemplateRef<HTMLDivElement>('root');
defineExpose({el: root});
const reveal = useContainerReveal(() => ({isEnabled: props.hasSlider}));
const container = computed(() => reveal.getContainerProps());
const content = computed(() => reveal.getContentRevealProps({isLayoutPreserved: true}));
const gap = computed(() => props.placement === 'start'
  ? {paddingInlineEnd: 'var(--spacing-2)'}
  : {paddingInlineStart: 'var(--spacing-2)'});
</script>

<template>
  <div ref="root" v-bind="container" class="astryx-media-control-group" dir="ltr"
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
