<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {ChartSwatchProps} from './chrome.types';

withDefaults(defineProps<ChartSwatchProps>(), {variant: 'square'});
</script>

<template>
  <div aria-hidden="true" class="astryx-chart-swatch" :class="'astryx-chart-swatch--' + variant"
    :style="{'--chart-swatch-color': color}" />
</template>

<style scoped>
.astryx-chart-swatch {
  flex-shrink: 0;
  background-color: var(--chart-swatch-color);
}
.astryx-chart-swatch--square { width: 8px; height: 8px; border-radius: 2px; margin-inline: 1px; }
.astryx-chart-swatch--line { width: 10px; height: 3px; border-radius: 1.5px; }
</style>
