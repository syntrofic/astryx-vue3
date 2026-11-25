<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {useChart} from './ChartContext';
import {safeTickCount, scaleTicks} from './chartTicks';
import type {ChartGridProps} from './chrome.types';

const props = withDefaults(defineProps<ChartGridProps>(), {horizontal: true, vertical: false, tickCount: 5});
const chart = useChart();
const count = computed(() => safeTickCount(props.tickCount));
const horizontalLines = computed(() => props.horizontal
  ? scaleTicks(chart.yScale, count.value).filter(tick => tick.value !== 0) : []);
const verticalLines = computed(() => props.vertical ? scaleTicks(chart.xScale, count.value) : []);
</script>

<template>
  <g>
    <line v-for="line in horizontalLines" :key="'h-' + line.value" x1="0" :x2="chart.width"
      :y1="line.offset" :y2="line.offset" stroke="var(--color-border-emphasized)" stroke-width="1" />
    <line v-for="line in verticalLines" :key="'v-' + line.value" :x1="line.offset" :x2="line.offset"
      y1="0" :y2="chart.height" stroke="var(--color-border-emphasized)" stroke-width="1" />
  </g>
</template>
