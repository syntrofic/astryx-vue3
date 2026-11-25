<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {RadialAreaProps} from './Radial.types';
import {useRadial} from './RadialContext';
import {pointAt} from './polar';

const props = withDefaults(defineProps<RadialAreaProps>(), {opacity: 0.2, strokeWidth: 2, dots: false, dotRadius: 4});
const chart = useRadial();
const points = computed(() => {
  const {cx, cy, data, axes, angleByAxis, axisDomains, radiusScale} = chart;
  if (!axes || !angleByAxis || !axisDomains || !radiusScale) return [];
  const datum = data.find(row => Object.values(row).some(value => value === props.dataKey)) ?? data[0];
  if (!datum) return [];
  return axes.map(key => {
    const angle = angleByAxis.get(key);
    const domain = axisDomains.get(key);
    if (angle == null || !domain) return {key, x: cx, y: cy};
    const value = datum[key];
    const raw = typeof value === 'number' && Number.isFinite(value) ? value : 0;
    const [min, max] = domain;
    const t = max > min ? Math.max(0, Math.min(1, (raw - min) / (max - min))) : 0;
    return {key, ...pointAt(cx, cy, radiusScale(t), angle)};
  });
});
</script>

<template>
  <g v-if="points.length">
    <polygon :points="points.map(point => point.x + ',' + point.y).join(' ')" :fill="color"
      :fill-opacity="opacity" :stroke="color" :stroke-width="strokeWidth" stroke-linejoin="round" />
    <template v-if="dots">
      <circle v-for="point in points" :key="point.key" :cx="point.x" :cy="point.y" :r="dotRadius" :fill="color" />
    </template>
  </g>
</template>
