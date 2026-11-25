<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {isBandScale, useChart} from './ChartContext';
import type {BrushRange, ChartBrushProps} from './ChartInteractions.types';

const props = withDefaults(defineProps<ChartBrushProps>(), {mode: 'x', color: 'var(--color-accent)', opacity: 0.15});
const chart = useChart();
const brush = ref<{left: number; top: number; right: number; bottom: number} | null>(null);
let gesture: {id: number; x: number; y: number} | null = null;

function begin(event: PointerEvent) {
  if (gesture || event.button !== 0) return;
  const {px: x, py: y} = chart.pointerToData(event);
  gesture = {id: event.pointerId, x, y};
  brush.value = {left: x, top: y, right: x, bottom: y};
  (event.currentTarget as SVGRectElement).setPointerCapture?.(event.pointerId);
}

function move(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.id) return;
  const {px: x, py: y} = chart.pointerToData(event);
  brush.value = {
    left: Math.min(x, gesture.x),
    right: Math.max(x, gesture.x),
    top: props.mode === 'x' ? 0 : Math.min(y, gesture.y),
    bottom: props.mode === 'x' ? chart.height : Math.max(y, gesture.y),
  };
}

function finish(event: PointerEvent) {
  if (gesture?.id !== event.pointerId) return;
  gesture = null;
  const region = brush.value;
  if (!region) return;
  if (region.right - region.left < 3 && (props.mode === 'x' || region.bottom - region.top < 3)) {
    brush.value = null;
    props.onClear?.();
    return;
  }
  const {data, xKey, xScale, yScale} = chart;
  if (isBandScale(xScale)) {
    brush.value = null;
    return;
  }
  const xMin = xScale.invert(region.left);
  const xMax = xScale.invert(region.right);
  const range: BrushRange = {x: [xMin, xMax]};
  if (props.mode === 'xy') range.y = [yScale.invert(region.bottom), yScale.invert(region.top)];
  const selected = data.filter(row => {
    const x = row[xKey];
    if (typeof x !== 'number' || x < xMin || x > xMax) return false;
    const yRange = range.y;
    return !yRange || Object.entries(row).some(([key, value]) =>
      key !== xKey && typeof value === 'number' && value >= yRange[0] && value <= yRange[1],
    );
  });
  props.onBrush?.(range, selected);
}
</script>

<template>
  <g>
    <rect x="0" y="0" :width="chart.width" :height="chart.height" fill="transparent"
      style="cursor: crosshair; touch-action: none; user-select: none"
      @pointerdown="begin" @pointermove="move" @pointerup="finish" @pointercancel="finish"
      @lostpointercapture="finish" />
    <rect v-if="brush && (brush.right - brush.left > 1 || brush.bottom - brush.top > 1)"
      :x="brush.left" :y="brush.top" :width="brush.right - brush.left" :height="brush.bottom - brush.top"
      :fill="color" :fill-opacity="opacity" :stroke="color" stroke-width="1" stroke-opacity="0.4"
      :rx="mode === 'xy' ? 2 : 0" pointer-events="none" />
  </g>
</template>
