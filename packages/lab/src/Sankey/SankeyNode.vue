<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {SankeyNodeProps} from './Sankey.types';
import {useSankey} from './SankeyContext';
import {oklch} from './oklch';

withDefaults(defineProps<SankeyNodeProps>(), {glow: true});
const chart = useSankey();
</script>

<template>
  <g>
    <g v-for="node in chart.nodes" :key="node.id">
      <rect v-if="glow" :x="node.x - 3" :y="node.y - 1" :width="node.width + 6" :height="node.height + 2" rx="4"
        :fill="chart.nodeColor || oklch(node.color, 0.12)" :opacity="chart.nodeColor ? 0.12 : 1" />
      <rect :x="node.x" :y="node.y" :width="node.width" :height="node.height" rx="1.5"
        :fill="chart.nodeColor || oklch(node.color, 0.9)" />
    </g>
  </g>
</template>
