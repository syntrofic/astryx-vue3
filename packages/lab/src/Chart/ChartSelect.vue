<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {useChart} from './ChartContext';
import type {ChartSelectProps} from './ChartInteractions.types';
import {xPixel} from './chartPoints';

const props = withDefaults(defineProps<ChartSelectProps>(), {
  selected: () => [], color: 'var(--color-accent)', radius: 6,
});
const chart = useChart();
const points = computed(() => {
  const {xKey, xScale, yScale, data} = chart;
  return data.map(datum => {
    const y = Object.entries(datum).find(([key, value]) => key !== xKey && typeof value === 'number')?.[1];
    return {x: xPixel(datum, xKey, xScale), y: typeof y === 'number' ? yScale(y) : 0};
  });
});

function select(event: PointerEvent) {
  const {px, py} = chart.pointerToData(event);
  let closest = -1;
  let distance = Infinity;
  points.value.forEach((point, index) => {
    const offset = Math.hypot(point.x - px, point.y - py);
    if (offset < distance) {
      distance = offset;
      closest = index;
    }
  });

  const datum = chart.data[closest];
  if (!datum || distance > 30) return;
  props.onSelect?.(datum, closest);
  let selection = [closest];
  if (event.shiftKey || event.metaKey) {
    selection = props.selected.includes(closest)
      ? props.selected.filter(index => index !== closest)
      : [...props.selected, closest];
  }
  props.onSelectionChange?.(selection);
}

const selectedPoints = computed(() => props.selected.flatMap(index => {
  const point = points.value[index];
  return point ? [{index, ...point}] : [];
}));
</script>

<template>
  <g>
    <rect x="0" y="0" :width="chart.width" :height="chart.height" fill="transparent"
      style="cursor: pointer" @pointerup="select" />
    <circle v-for="point in selectedPoints" :key="point.index" :cx="point.x" :cy="point.y" :r="radius"
      fill="none" :stroke="color" stroke-width="2" pointer-events="none" />
  </g>
</template>
