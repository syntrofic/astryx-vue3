<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab ChartTooltip v0.7.17 (MIT).
import {computed, h, ref, useId} from 'vue';
import {Layer} from '@syntrofic/core/Layer';
import type {ChartTooltipProps, DataPoint} from './Chart.types';
import {useChart} from './ChartContext';
import {xPixel} from './chartPoints';

const props = withDefaults(defineProps<ChartTooltipProps>(), {
  crosshair: 'x', crosshairLabels: false, snap: true,
  crosshairColor: 'var(--color-border-emphasized)', dot: true,
});
interface HoverState {index: number; point: DataPoint}
const chart = useChart();
const tooltipId = useId();
const hovered = ref<HoverState | null>(null);
const coordinates = ref({x: 0, y: 0});
let contact: number | undefined;
const portal = computed(() => chart.svgRef.value?.parentElement ?? null);
const point = computed(() => hovered.value?.point ?? null);
const showX = computed(() => props.crosshair === 'x' || props.crosshair === 'xy');
const showY = computed(() => props.crosshair === 'y' || props.crosshair === 'xy');

function coordinateX(value: DataPoint['x']): string {
  return props.xFormat?.(value) ?? (value == null ? '' : typeof value === 'number' ? value.toFixed(1) : value);
}
function coordinateY(value: number): string {
  return props.yFormat?.(value) ?? value.toFixed(1);
}

function nearest(px: number, py: number): HoverState | null {
  const {data, xKey, xScale, yScale, height} = chart;
  const first = data[0];
  if (!first) return null;
  const yKeys = Object.keys(first).filter(key => key !== xKey && typeof first[key] === 'number');
  let index = 0;
  let x = xPixel(first, xKey, xScale);
  let y = height / 2;
  let value = 0;
  let distance = Number.POSITIVE_INFINITY;
  for (const [rowIndex, row] of data.entries()) {
    const nextX = xPixel(row, xKey, xScale);
    const dx = (nextX - px) ** 2;
    for (const key of yKeys) {
      const number = row[key];
      if (typeof number !== 'number') continue;
      const nextY = yScale(number);
      const nextDistance = dx + (nextY - py) ** 2;
      if (nextDistance < distance) {
        distance = nextDistance;
        index = rowIndex;
        value = number;
        x = nextX;
        y = nextY;
      }
    }
  }
  const raw = data[index]?.[xKey];
  const xValue = raw == null ? null : typeof raw === 'number' ? raw : String(raw);
  return {index, point: {x: xValue, y: value, px: x, py: y}};
}

function update(event: PointerEvent) {
  const hit = chart.pointerToData(event);
  hovered.value = props.snap ? nearest(hit.px, hit.py) : {point: hit, index: -1};
  if (hovered.value) coordinates.value = {x: event.clientX + 12, y: event.clientY - 8};
}
function pointerDown(event: PointerEvent) {
  if (event.pointerType === 'mouse' || contact !== undefined) return;
  event.preventDefault();
  contact = event.pointerId;
  update(event);
}
function pointerMove(event: PointerEvent) {
  if (event.pointerType === 'mouse' || event.pointerId === contact) update(event);
}
function clear() {
  contact = undefined;
  hovered.value = null;
}
function pointerUp(event: PointerEvent) {
  if (event.pointerId === contact) clear();
}
function pointerLeave() {
  if (contact === undefined) clear();
}

const content = computed(() => {
  if (!hovered.value) return null;
  const index = hovered.value.index;
  const datum = chart.data[index];
  if (!datum) return null;
  return props.render ? props.render(datum, index) : h('div', {style: {
    display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px',
  }}, Object.entries(datum).map(([key, value]) => h('div', {key}, [
    h('span', {style: {color: 'var(--color-text-secondary)'}}, key + ': '),
    h('span', {style: {fontWeight: 500}}, String(value)),
  ])));
});
const cardBody = () => content.value;
</script>

<template>
  <g>
    <rect x="0" y="0" :width="chart.width" :height="chart.height" fill="transparent" style="touch-action: none"
      @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerUp"
      @pointercancel="pointerUp" @pointerleave="pointerLeave" />
    <template v-if="point">
      <line v-if="showX" :x1="point.px" :x2="point.px" y1="0" :y2="chart.height"
        :stroke="crosshairColor" stroke-width="1" stroke-dasharray="3 3" pointer-events="none" />
      <line v-if="showY" x1="0" :x2="chart.width" :y1="point.py" :y2="point.py"
        :stroke="crosshairColor" stroke-width="1" stroke-dasharray="3 3" pointer-events="none" />
      <circle v-if="dot && snap && (hovered?.index ?? -1) >= 0" :cx="point.px" :cy="point.py" r="4"
        fill="var(--color-background-surface)" :stroke="crosshairColor" stroke-width="2" pointer-events="none" />
      <g v-if="crosshairLabels && showX && point.x != null" :transform="`translate(${point.px},${chart.height})`" pointer-events="none">
        <rect x="-24" y="2" width="48" height="16" rx="4" fill="var(--color-background-popover)"
          :stroke="crosshairColor" stroke-width="0.5" />
        <text y="14" text-anchor="middle" font-size="10" fill="var(--color-text-primary)">{{ coordinateX(point.x) }}</text>
      </g>
      <g v-if="crosshairLabels && showY" :transform="`translate(0,${point.py})`" pointer-events="none">
        <rect x="-48" y="-8" width="44" height="16" rx="4" fill="var(--color-background-popover)"
          :stroke="crosshairColor" stroke-width="0.5" />
        <text x="-26" dy="0.35em" text-anchor="middle" font-size="10" fill="var(--color-text-primary)">{{ coordinateY(point.y) }}</text>
      </g>
    </template>
  </g>
  <Layer v-if="portal && content != null" mode="fixed" :open="true" :teleport-to="portal"
    :x="coordinates.x" :y="coordinates.y" :dismiss-on-outside-press="false" :return-focus="false"
    role="tooltip" :aria-labelledby="tooltipId" :xstyle="{pointerEvents: 'none'}" @update:open="open => { if (!open) clear(); }">
    <div v-if="content != null" :id="tooltipId" style="background: var(--color-background-popover); border: 1px solid var(--color-border);
      border-radius: 8px; padding: 8px 12px; box-shadow: var(--shadow-med); white-space: nowrap; width: fit-content; pointer-events: none">
      <component :is="cardBody" />
    </div>
  </Layer>
</template>
