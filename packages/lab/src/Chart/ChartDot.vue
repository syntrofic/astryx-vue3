<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {ChartDotProps} from './Chart.types';
import {useChart} from './ChartContext';
import {chartPoints} from './chartPoints';

const props = withDefaults(defineProps<ChartDotProps>(), {radius: 4});
const chart = useChart();
const points = computed(() => chartPoints(chart, props.dataKey));
</script>

<template>
  <g>
    <circle v-for="(point, index) in points" :key="index" :cx="point.x" :cy="point.y" :r="radius" :fill="color" />
  </g>
</template>
