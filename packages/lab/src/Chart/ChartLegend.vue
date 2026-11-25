<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {ChartLegendProps} from './ChartLegend.types';

const props = withDefaults(defineProps<ChartLegendProps>(), {ticks: 3});
const isGradient = computed(() => Boolean(props.gradient?.length && props.domain));
const gradientStyle = computed(() => {
  const colors = props.gradient ?? [];
  if (colors.length <= 1) return colors[0] ?? 'transparent';
  const stops = colors.map((color, index) => `${color} ${index / (colors.length - 1) * 100}%`);
  return `linear-gradient(to right, ${stops.join(', ')})`;
});
const tickValues = computed(() => {
  if (!props.domain) return [];
  const [min, max] = props.domain;
  const format = props.tickFormat ?? String;
  return Array.from({length: props.ticks}, (_, index) =>
    format(min + index / Math.max(1, props.ticks - 1) * (max - min)));
});
</script>

<template>
  <foreignObject v-if="isGradient" x="0" y="-4" width="100%" height="48" style="overflow: visible">
    <div style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: var(--color-text-secondary)">
      <span v-if="label" style="font-weight: 500; color: var(--color-text-primary)">{{ label }}</span>
      <div style="display: flex; flex-direction: column; gap: 2px; width: 200px">
        <div :style="{height: '10px', borderRadius: '4px', background: gradientStyle}" />
        <div style="display: flex; justify-content: space-between">
          <span v-for="(tick, index) in tickValues" :key="index" style="font-size: 10px">{{ tick }}</span>
        </div>
      </div>
    </div>
  </foreignObject>
  <foreignObject v-else-if="items?.length" x="0" y="-4" width="100%" height="24" style="overflow: visible">
    <div style="display: flex; gap: 16px; justify-content: center; font-size: 12px; color: var(--color-text-secondary)">
      <div v-for="item in items" :key="item.label" style="display: flex; align-items: center; gap: 4px">
        <div :style="{width: '10px', height: '10px', borderRadius: '2px', backgroundColor: item.color, flexShrink: 0}" />
        <span>{{ item.label }}</span>
      </div>
    </div>
  </foreignObject>
</template>
