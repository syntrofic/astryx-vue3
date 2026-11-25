<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {isBandScale, useChart} from './ChartContext';
import type {ChartReferenceLineProps} from './ChartInteractions.types';

const props = withDefaults(defineProps<ChartReferenceLineProps>(), {
  color: 'var(--color-border-emphasized)', strokeWidth: 1, strokeDasharray: '6 3', labelPosition: 'end',
});
const chart = useChart();
const badgeHeight = 14;
const badgeWidth = computed(() => props.label ? props.label.length * 5.5 + 8 : 0);
const line = computed(() => {
  const {width, height, xScale, yScale} = chart;
  const end = props.labelPosition === 'end';
  if (props.y != null) {
    const y = yScale(props.y);
    return {
      x1: 0, x2: width, y1: y, y2: y,
      badgeX: end ? width - badgeWidth.value - 2 : 2, badgeY: y,
      rectY: -badgeHeight / 2, textY: undefined,
    };
  }
  if (props.x != null && !isBandScale(xScale)) {
    const x = xScale(props.x);
    return {
      x1: x, x2: x, y1: 0, y2: height,
      badgeX: x - badgeWidth.value / 2, badgeY: end ? 4 : height - badgeHeight - 4,
      rectY: 0, textY: badgeHeight / 2,
    };
  }
  return null;
});
</script>

<template>
  <g v-if="line">
    <line :x1="line.x1" :x2="line.x2" :y1="line.y1" :y2="line.y2" :stroke="color"
      :stroke-width="strokeWidth" :stroke-dasharray="strokeDasharray" />
    <g v-if="label" :transform="`translate(${line.badgeX},${line.badgeY})`" pointer-events="none">
      <rect x="0" :y="line.rectY" :width="badgeWidth" :height="badgeHeight" rx="3"
        fill="var(--color-background-popover)" fill-opacity="0.85" :stroke="color" stroke-width="0.5" />
      <text :x="badgeWidth / 2" :y="line.textY" dy="0.35em" text-anchor="middle" font-size="10"
        font-weight="500" :fill="color">{{ label }}</text>
    </g>
  </g>
</template>
