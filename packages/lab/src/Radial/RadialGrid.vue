<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {RadialGridProps} from './Radial.types';
import {useRadial} from './RadialContext';
import {pointAt} from './polar';

const props = withDefaults(defineProps<RadialGridProps>(), {rings: 5});
const chart = useRadial();
const axes = computed(() => (chart.axes ?? []).flatMap(key => {
  const angle = chart.angleByAxis?.get(key);
  return angle == null ? [] : [{key, angle, start: pointAt(chart.cx, chart.cy, chart.innerRadius, angle),
    end: pointAt(chart.cx, chart.cy, chart.radius, angle)}];
}));
const rings = computed(() => {
  const scale = chart.radiusScale;
  if (!scale) return [];
  return Array.from({length: props.rings}, (_, index) => {
    const radius = scale((index + 1) / props.rings);
    return axes.value.map(({angle}) => {
      const {x, y} = pointAt(chart.cx, chart.cy, radius, angle);
      return x + ',' + y;
    }).join(' ');
  });
});
</script>

<template>
  <g v-if="chart.axes && chart.angleByAxis && chart.radiusScale">
    <polygon v-for="(ring, index) in rings" :key="index" :points="ring" fill="none"
      stroke="var(--color-border)" stroke-opacity="0.3" stroke-width="1" />
    <line v-for="axis in axes" :key="axis.key" :x1="axis.start.x" :y1="axis.start.y" :x2="axis.end.x" :y2="axis.end.y"
      stroke="var(--color-border)" stroke-opacity="0.3" stroke-width="1" />
  </g>
</template>
