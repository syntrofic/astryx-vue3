<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab v0.7.17 (MIT).
import {computed, defineComponent, Fragment, h, ref, type PropType, type VNodeChild} from 'vue';
import {themeProps, toStyle} from '@syntrofic/core';
import type {StatDeltaDirection, StatDeltaSentiment, StatProps} from './Stat.types';

const props = withDefaults(defineProps<StatProps>(), {size: 'md'});
const el = ref<HTMLDivElement | null>(null);
defineExpose({el});

const directionSentiment: Record<StatDeltaDirection, StatDeltaSentiment> = {up: 'positive', down: 'negative', flat: 'neutral'};
const directionText: Record<StatDeltaDirection, string> = {up: 'trending up', down: 'trending down', flat: 'flat'};
const paths: Record<StatDeltaDirection, string> = {
  up: 'M3.5 8.5L8.5 3.5M8.5 3.5H4.75M8.5 3.5V7.25',
  down: 'M3.5 3.5L8.5 8.5M8.5 8.5H4.75M8.5 8.5V4.75',
  flat: 'M2.5 6H9.5',
};
const sentiment = computed(() => props.delta?.sentiment ?? (props.delta ? directionSentiment[props.delta.direction] : null));
const Content = defineComponent({
  props: {node: null as unknown as PropType<VNodeChild>},
  setup: content => () => h(Fragment, null, [content.node]),
});
</script>

<template>
  <div ref="el" v-bind="themeProps('stat', {size})" :class="className" :style="[toStyle(xstyle), style]">
    <span class="astryx-stat__label">{{ label }}</span>
    <span class="astryx-stat__value-row">
      <span class="astryx-stat__value"><slot name="value"><Content :node="value" /></slot></span>
      <span v-if="delta && sentiment" class="astryx-stat__delta" :data-sentiment="sentiment">
        <svg class="astryx-stat__glyph" aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"
          fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path :d="paths[delta.direction]" />
        </svg>
        {{ delta.value }}<span class="astryx-stat__sr-only"> ({{ directionText[delta.direction] }})</span>
      </span>
    </span>
    <span v-if="description != null" class="astryx-stat__description">{{ description }}</span>
    <div v-if="media != null || $slots.media" class="astryx-stat__media"><slot name="media"><Content :node="media" /></slot></div>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-stat { display: flex; flex-direction: column; align-items: flex-start; gap: var(--spacing-1); min-width: 0; }
  .astryx-stat__label, .astryx-stat__description { font-size: var(--text-supporting-size); line-height: var(--text-supporting-leading); color: var(--color-text-secondary); }
  .astryx-stat__label { font-weight: var(--font-weight-medium); }
  .astryx-stat__value-row { display: flex; align-items: baseline; gap: var(--spacing-2); min-width: 0; }
  .astryx-stat__value { font-family: var(--font-family-heading); font-weight: var(--font-weight-semibold); line-height: var(--text-heading-2-leading); color: var(--color-text-primary); font-variant-numeric: tabular-nums; }
  .astryx-stat[data-size='sm'] .astryx-stat__value { font-size: var(--font-size-xl); }
  .astryx-stat[data-size='md'] .astryx-stat__value { font-size: var(--font-size-2xl); }
  .astryx-stat[data-size='lg'] .astryx-stat__value { font-size: var(--font-size-3xl); }
  .astryx-stat__delta { display: inline-flex; align-items: center; gap: var(--spacing-1); font-size: var(--text-supporting-size); line-height: var(--text-supporting-leading); font-weight: var(--font-weight-medium); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .astryx-stat__delta[data-sentiment='positive'] { color: var(--color-text-success); }
  .astryx-stat__delta[data-sentiment='negative'] { color: var(--color-text-error); }
  .astryx-stat__delta[data-sentiment='neutral'] { color: var(--color-text-secondary); }
  .astryx-stat__glyph { flex-shrink: 0; }
  .astryx-stat__media { margin-top: var(--spacing-1); align-self: stretch; min-width: 0; }
  .astryx-stat__sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border-width: 0; }
}
</style>
