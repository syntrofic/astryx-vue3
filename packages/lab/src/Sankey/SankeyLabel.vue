<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {SankeyLabelProps} from './Sankey.types';
import {useSankey} from './SankeyContext';

function formatCompact(value: number): string {
  if (value >= 10000) return Math.round(value / 1000) + 'k';
  if (value >= 1000) return (value / 1000).toFixed(1) + 'k';
  return value.toLocaleString();
}
const props = withDefaults(defineProps<SankeyLabelProps>(), {showPercent: true});
const chart = useSankey();

function onSurface(lightness: number, override?: string) {
  const color = override?.toLowerCase().trim();
  const dark = color
    ? color === 'black' || /^#[0-3]/.test(color) || /^#.[0-3]/.test(color) || /^rgb\(\s*[0-7]\d?\s*,/.test(color)
    : lightness < 0.6;
  return dark ? 'var(--color-on-dark, #fff)' : 'var(--color-on-light, #000)';
}

const labels = computed(() => chart.nodes.map(node => {
  const text = `${node.label} = ${(props.formatValue ?? formatCompact)(node.value)}`;
  const percent = chart.maxValue > 0 ? node.value / chart.maxValue * 100 : 0;
  const rightmost = node.column === chart.columns.length - 1;
  const x = rightmost ? node.x - 6 : node.x + chart.nodeWidth + 6;
  const pillWidth = text.length * 6 + 10;
  return {
    node, text, percent: (percent >= 10 ? Math.round(percent) : percent.toFixed(1)) + '%',
    rotated: node.height >= text.length * 6.5 + 8,
    cx: node.x + chart.nodeWidth / 2, cy: node.y + node.height / 2, x,
    percentY: Math.min(chart.height - 2, node.y + node.height + 12),
    pillWidth, pillX: rightmost ? x - pillWidth + 4 : x - 4,
    textAnchor: rightmost ? 'end' : 'start',
    fill: onSurface(node.color[0], chart.nodeColor),
  };
}));
</script>

<template>
  <g>
    <g v-for="item in labels" :key="item.node.id">
      <g v-if="item.rotated" :transform="`translate(${item.cx}, ${item.cy}) rotate(-90)`">
        <text x="0" y="0" text-anchor="middle" dominant-baseline="central"
          :style="{font: '600 10px/1 system-ui', fill: item.fill, letterSpacing: '-0.01em'}">{{ item.text }}</text>
      </g>
      <template v-else>
        <rect :x="item.pillX" :y="item.cy - 8" :width="item.pillWidth" height="16" rx="3"
          fill="var(--color-background-surface, #fff)" fill-opacity="0.9" />
        <text :x="item.x" :y="item.cy" :text-anchor="item.textAnchor" dominant-baseline="central"
          style="font: 600 10px/1 system-ui; fill: var(--color-text-primary, #1c1c1e); letter-spacing: -0.01em">{{ item.text }}</text>
      </template>
      <text v-if="showPercent && item.node.column > 0" :x="item.cx" :y="item.percentY" text-anchor="middle"
        style="font: 500 9px/1 system-ui; fill: var(--color-text-tertiary, #8e8ea0)">{{ item.percent }}</text>
    </g>
  </g>
</template>
