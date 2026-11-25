<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {ChartErrorBarProps} from './Chart.types';
import {useChart} from './ChartContext';
import {numberAt, xPixel} from './chartPoints';

const props = withDefaults(defineProps<ChartErrorBarProps>(), {
  color: 'var(--color-text-primary)',
  strokeWidth: 1.5,
  capWidth: 8,
});
const chart = useChart();
const whiskers = computed(() => {
  const {xKey, xScale, yScale, data} = chart;
  return data.map(row => ({
    x: xPixel(row, xKey, xScale),
    top: yScale(numberAt(row, props.yUpper)),
    bottom: yScale(numberAt(row, props.yLower)),
  }));
});
</script>

<template>
  <g>
    <g v-for="({x, top, bottom}, index) in whiskers" :key="index">
      <line :x1="x" :x2="x" :y1="top" :y2="bottom" :stroke="color" :stroke-width="strokeWidth" />
      <line :x1="x - capWidth / 2" :x2="x + capWidth / 2" :y1="top" :y2="top"
        :stroke="color" :stroke-width="strokeWidth" />
      <line :x1="x - capWidth / 2" :x2="x + capWidth / 2" :y1="bottom" :y2="bottom"
        :stroke="color" :stroke-width="strokeWidth" />
    </g>
  </g>
</template>
