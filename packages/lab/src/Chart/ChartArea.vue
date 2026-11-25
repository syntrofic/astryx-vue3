<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {ChartAreaProps} from './Chart.types';
import {useChart} from './ChartContext';
import {chartPoints} from './chartPoints';
import {monotonePath} from './monotonePath';

const props = withDefaults(defineProps<ChartAreaProps>(), {opacity: 0.2, strokeWidth: 1});
const chart = useChart();
const path = computed(() => {
  const upper = props.yUpper ?? props.baseline;
  const lower = props.yLower ?? props.baseline;
  if (!upper || !lower || !chart.data.length) return '';
  const top = monotonePath(chartPoints(chart, upper)).replace(/Z$/, '');
  const bottom = monotonePath(chartPoints(chart, lower).reverse()).replace(/^M/, 'L').replace(/Z$/, '');
  return top + bottom + 'Z';
});
</script>

<template>
  <g v-if="path">
    <path :d="path" :fill="color" :fill-opacity="opacity" stroke="none" />
    <path v-if="stroke" :d="path" fill="none" :stroke="color" :stroke-width="strokeWidth"
      :stroke-opacity="opacity * 2" />
  </g>
</template>
