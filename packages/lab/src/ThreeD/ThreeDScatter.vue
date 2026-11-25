<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {use3D} from './ThreeDContext';
import type {ThreeDScatterProps} from './ThreeDScatter.types';

withDefaults(defineProps<ThreeDScatterProps>(), {radius: 4, opacity: 0.85});
const context = use3D();

const points = computed(() => {
  const {data, xKey, yKey, zKey, project, xDomain, yDomain, zDomain, normalize} = context;
  return data
    .map((d, i) => {
      const nx = normalize(d[xKey] as number, xDomain);
      const ny = normalize(d[yKey] as number, yDomain);
      const nz = normalize(d[zKey] as number, zDomain);
      const {px, py, depth} = project(nx, ny, nz);
      return {px, py, depth, index: i};
    })
    .sort((a, b) => a.depth - b.depth); // painter's algorithm
});
</script>

<template>
  <g>
    <circle v-for="point in points" :key="point.index" :cx="point.px" :cy="point.py" :r="radius * (0.75 + (point.depth + 0.5) * 0.25)" :fill="color" :fill-opacity="opacity * (0.75 + (point.depth + 0.5) * 0.25)" />
  </g>
</template>
