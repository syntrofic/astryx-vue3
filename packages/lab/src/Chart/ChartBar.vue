<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {ChartBarProps} from './Chart.types';
import {isBandScale, useChart} from './ChartContext';
import {numberAt} from './chartPoints';

const props = withDefaults(defineProps<ChartBarProps>(), {radius: 4});
const chart = useChart();
const bars = computed(() => {
  const {xScale, xKey, yScale, data} = chart;
  if (!isBandScale(xScale)) return [];
  const zero = yScale(0);
  const width = xScale.bandwidth();
  return data.flatMap((row, index) => {
    const x = xScale(String(row[xKey]));
    if (x === undefined) return [];
    const y = yScale(numberAt(row, props.dataKey));
    return [{index, x, y: Math.min(y, zero), width, height: Math.abs(y - zero)}];
  });
});
</script>

<template>
  <g v-if="bars.length">
    <rect v-for="bar in bars" :key="bar.index" :x="bar.x" :y="bar.y" :width="bar.width" :height="bar.height"
      :fill="color" :rx="radius" :ry="radius" />
  </g>
</template>
