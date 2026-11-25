<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {RadialAxisProps} from './Radial.types';
import {useRadial} from './RadialContext';
import {pointAt} from './polar';

const props = withDefaults(defineProps<RadialAxisProps>(), {labelOffset: 16});
const chart = useRadial();
const labels = computed(() => (chart.axes ?? []).flatMap(key => {
  const angle = chart.angleByAxis?.get(key);
  if (angle == null) return [];
  const cosine = Math.cos(angle);
  return [{key, ...pointAt(chart.cx, chart.cy, chart.radius + props.labelOffset, angle),
    anchor: cosine > 0.1 ? 'start' : cosine < -0.1 ? 'end' : 'middle'}];
}));
</script>

<template>
  <g v-if="chart.axes && chart.angleByAxis">
    <text v-for="item in labels" :key="item.key" :x="item.x" :y="item.y" :text-anchor="item.anchor"
      dominant-baseline="central" fill="var(--color-text-secondary)" font-size="12">{{ item.key }}</text>
  </g>
</template>
