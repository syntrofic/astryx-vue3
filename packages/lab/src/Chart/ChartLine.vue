<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {ChartLineProps} from './Chart.types';
import {useChart} from './ChartContext';
import {chartPoints} from './chartPoints';
import {monotonePath} from './monotonePath';

const props = withDefaults(defineProps<ChartLineProps>(), {strokeWidth: 2, dots: false, dotRadius: 3});
const chart = useChart();
const points = computed(() => chartPoints(chart, props.dataKey));
const path = computed(() => monotonePath(points.value));
</script>

<template>
  <g>
    <path :d="path" fill="none" :stroke="color" :stroke-width="strokeWidth" />
    <template v-if="dots">
      <circle v-for="(point, index) in points" :key="index" :cx="point.x" :cy="point.y" :r="dotRadius" :fill="color" />
    </template>
  </g>
</template>
