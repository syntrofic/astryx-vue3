<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {axisTicks} from './axisTicks';
import type {ChartGridProps} from './Chart.types';
import {useChart} from './ChartContext';

const props = withDefaults(defineProps<ChartGridProps>(), {horizontal: true, vertical: false});
const chart = useChart();
const rows = computed(() => props.horizontal ? axisTicks(chart.yScale, 5) : []);
const columns = computed(() => props.vertical ? axisTicks(chart.xScale, 5) : []);
</script>

<template>
  <g stroke="var(--color-border)" stroke-opacity="0.5" stroke-dasharray="4 4">
    <line v-for="row in rows" :key="'h-' + row.value" x1="0" :x2="chart.width" :y1="row.offset" :y2="row.offset" />
    <line v-for="column in columns" :key="'v-' + column.value" :x1="column.offset" :x2="column.offset" y1="0" :y2="chart.height" />
  </g>
</template>
