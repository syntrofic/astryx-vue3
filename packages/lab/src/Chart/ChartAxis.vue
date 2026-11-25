<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {ChartAxisProps} from './Chart.types';
import {axisTicks} from './axisTicks';
import {useChart} from './ChartContext';
import {scaleExtent} from './scales';

const props = withDefaults(defineProps<ChartAxisProps>(), {tickCount: 5, animated: true});
const chart = useChart();
const horizontal = computed(() => props.position === 'top' || props.position === 'bottom');
const sign = computed(() => props.position === 'top' || props.position === 'left' ? -1 : 1);
const offset = computed(() => {
  if (props.position === 'bottom') return `translate(0,${chart.height})`;
  if (props.position === 'right') return `translate(${chart.width},0)`;
  return undefined;
});
const zero = computed(() => {
  const [min, max] = scaleExtent(chart.yScale);
  return props.position === 'bottom' && min < 0 && max > 0 ? chart.yScale(0) - chart.height : 0;
});
const marks = computed(() => {
  const scale = horizontal.value ? chart.xScale : chart.yScale;
  const extent = horizontal.value ? chart.width : chart.height;
  const ticks = axisTicks(scale, props.tickCount);
  const every = props.maxTicks && ticks.length > props.maxTicks ? Math.ceil(ticks.length / props.maxTicks) : 1;
  return ticks.filter((_, index) => index % every === 0).map(({value, offset}) => {
    const text = (props.tickFormat ?? String)(value);
    const label = props.truncate && text.length > props.truncate ? text.slice(0, props.truncate) + '…' : text;
    return {value, label, transform: `translate${horizontal.value ? 'X' : 'Y'}(${offset}px)`,
      opacity: offset >= -10 && offset <= extent + 10 ? 1 : 0};
  });
});
</script>

<template>
  <g :transform="offset">
    <line x1="0" :x2="horizontal ? chart.width : 0" :y1="horizontal ? zero : 0"
      :y2="horizontal ? zero : chart.height" stroke="var(--color-border-emphasized)" stroke-width="1" />
    <g v-for="mark in marks" :key="mark.value" :style="{transform: mark.transform, opacity: mark.opacity,
      transition: animated ? 'transform 150ms linear, opacity 150ms ease' : undefined}">
      <line :x2="horizontal ? undefined : sign * 6" :y2="horizontal ? sign * 6 : undefined"
        stroke="var(--color-border-emphasized)" stroke-width="1" />
      <text :x="horizontal ? undefined : sign * 10" :y="horizontal ? (position === 'bottom' ? 18 : -10) : undefined"
        :dy="horizontal ? undefined : '0.32em'" :text-anchor="horizontal ? 'middle' : (sign < 0 ? 'end' : 'start')"
        fill="var(--color-text-secondary)" font-size="12">{{ mark.label }}</text>
    </g>
  </g>
</template>
