<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {SankeyGridProps} from './Sankey.types';
import {useSankey} from './SankeyContext';

withDefaults(defineProps<SankeyGridProps>(), {dashArray: '4 4', opacity: 0.3, showHeaders: true});
const chart = useSankey();
</script>

<template>
  <g>
    <g v-for="(column, index) in chart.columns" :key="index">
      <line :x1="column.x + chart.nodeWidth / 2" :x2="column.x + chart.nodeWidth / 2"
        y1="0" :y2="chart.height" :stroke="color || 'var(--color-border, #d0d0d8)'"
        :stroke-opacity="opacity" :stroke-dasharray="dashArray" stroke-width="1" />
      <text v-if="showHeaders && column.label" :x="column.x + chart.nodeWidth / 2"
        :y="chart.height - 2" text-anchor="middle"
        style="font: 500 10px/1 system-ui; fill: var(--color-text-secondary, #6e6e80); text-transform: uppercase; letter-spacing: 0.04em">
        {{ column.label }}
      </text>
    </g>
  </g>
</template>
