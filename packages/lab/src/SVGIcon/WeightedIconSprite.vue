<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {weightedIconSymbolId, type WeightedIconSpriteProps} from './WeightedSVGIcon';
import WeightedIconLayer from './WeightedIconLayer.vue';
import './svgIcon.css';

defineProps<WeightedIconSpriteProps>();
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" class="astryx-weighted-icon-sprite" aria-hidden="true" focusable="false">
    <symbol v-for="icon in icons" :key="icon.name" :id="weightedIconSymbolId(icon)" :viewBox="icon.viewBox ?? '0 0 24 24'">
      <WeightedIconLayer v-for="layer in icon.layers" :key="`${layer.from}-${layer.to}`" :layer="layer" />
    </symbol>
  </svg>
</template>
