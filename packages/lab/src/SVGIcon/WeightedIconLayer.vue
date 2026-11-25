<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {WeightedIconLayer} from './buildWeightedIcon';

defineProps<{layer: WeightedIconLayer}>();

// The same CSS on every layer works in inline SVG and in the cloned use tree.
const weight = 'clamp(300, round(var(--astryx-icon-weight, var(--astryx-icon-weight-read, 400)), 100), 700)';
function layerOpacity(from: number, to: number) {
  return `clamp(0, min(${weight} - ${from - 100}, ${to + 100} - ${weight}) / 100, 1)`;
}
</script>

<template>
  <g :style="{opacity: layerOpacity(layer.from, layer.to)}">
    <path v-for="(path, index) in layer.paths" :key="index" :d="path.d" :fill-rule="path.evenOdd ? 'evenodd' : undefined" />
  </g>
</template>
