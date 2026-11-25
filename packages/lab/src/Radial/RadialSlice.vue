<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {RadialSliceProps} from './Radial.types';
import {useRadial} from './RadialContext';
import {arcPath, pointAt} from './polar';

const props = withDefaults(defineProps<RadialSliceProps>(), {cornerRadius: 0, labels: true, labelThreshold: 5});
const chart = useRadial();
const parts = computed(() => {
  const {cx, cy, innerRadius, radius, slices} = chart;
  const labelRadius = innerRadius + (radius - innerRadius) * 0.6;
  return (slices ?? []).map((slice, index) => ({
    ...slice,
    color: props.colors[index % props.colors.length],
    d: arcPath(cx, cy, innerRadius, radius, slice.startAngle, slice.endAngle),
    label: pointAt(cx, cy, labelRadius, (slice.startAngle + slice.endAngle) / 2),
  }));
});
</script>

<template>
  <g v-if="parts.length">
    <g v-for="(part, index) in parts" :key="index">
      <path :d="part.d" :fill="part.color" stroke="var(--color-background-surface)" :stroke-width="cornerRadius > 0 ? 0 : 1" />
      <text v-if="labels && part.percentage * 100 >= labelThreshold" :x="part.label.x" :y="part.label.y"
        text-anchor="middle" dominant-baseline="central" fill="var(--color-text-primary)" font-size="12" font-weight="500">
        {{ Math.round(part.percentage * 100) }}%
      </text>
    </g>
  </g>
</template>
