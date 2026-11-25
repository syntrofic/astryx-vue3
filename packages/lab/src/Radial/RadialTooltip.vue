<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onScopeDispose, ref, useTemplateRef, watch} from 'vue';
import {Layer} from '@syntrofic/core/Layer';
import type {RadialTooltipDatum, RadialTooltipProps} from './Radial.types';
import {useRadial, useRadialInteractive} from './RadialContext';

const props = withDefaults(defineProps<RadialTooltipProps>(), {highlight: true, highlightOffset: 6});
const chart = useRadial();
const interactive = useRadialInteractive();
const target = useTemplateRef<SVGGElement>('surface');
const svg = computed(() => target.value?.ownerSVGElement ?? null);
const portal = computed(() => svg.value?.parentElement ?? null);
const hover = ref<RadialTooltipDatum | null>(null);
const coordinates = ref({x: 0, y: 0});
let contact: {id: number; owner: Document} | undefined;

const customContent = () => hover.value ? props.render?.(hover.value) : undefined;
const highlightTransform = computed(() => {
  if (!props.highlight || !hover.value || chart.mode !== 'pie') return null;
  const slice = chart.slices?.[hover.value.index];
  if (!slice) return null;
  const angle = (slice.startAngle + slice.endAngle) / 2;
  return `translate(${Math.cos(angle) * props.highlightOffset},${Math.sin(angle) * props.highlightOffset})`;
});

function hitTest(x: number, y: number): RadialTooltipDatum | null {
  const dx = x - chart.cx;
  const dy = y - chart.cy;
  const distance = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  if (chart.mode === 'pie') {
    if (distance > chart.radius || distance < chart.innerRadius) return null;
    const position = angle < -Math.PI / 2 ? angle + 2 * Math.PI : angle;
    const index = chart.slices?.findIndex(slice => position >= slice.startAngle && position <= slice.endAngle) ?? -1;
    const selected = chart.slices?.[index];
    return selected ? {index, label: selected.key, value: selected.value, percentage: selected.percentage} : null;
  }
  if (distance > chart.radius + 20 || !chart.axes?.length || !chart.angleByAxis) return null;
  let nearest: string | undefined;
  let separation = Number.POSITIVE_INFINITY;
  for (const [axis, direction] of chart.angleByAxis) {
    const delta = angle - direction;
    const difference = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
    if (difference < separation) {
      nearest = axis;
      separation = difference;
    }
  }
  if (nearest === undefined || separation > Math.PI / chart.axes.length) return null;
  let index = 0;
  let value = 0;
  for (const [rowIndex, row] of chart.data.entries()) {
    const candidate = row[nearest];
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate > value) {
      index = rowIndex;
      value = candidate;
    }
  }
  return {index, label: nearest, value};
}

function move(event: PointerEvent) {
  const surface = svg.value;
  const matrix = surface?.getScreenCTM();
  if (!surface || !matrix) return;
  const point = surface.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const local = point.matrixTransform(matrix.inverse());
  hover.value = hitTest(local.x, local.y);
  if (hover.value) coordinates.value = {x: event.clientX + 12, y: event.clientY - 8};
}

function pointerDown(event: PointerEvent) {
  if (!interactive.value || event.pointerType === 'mouse' || contact !== undefined) return;
  const owner = svg.value?.ownerDocument;
  if (!owner) return;
  event.preventDefault();
  contact = {id: event.pointerId, owner};
  owner.addEventListener('pointerup', pointerUp, true);
  owner.addEventListener('pointercancel', pointerUp, true);
  move(event);
}

function pointerMove(event: PointerEvent) {
  if (event.pointerType === 'mouse' || interactive.value && contact && event.pointerId === contact.id) move(event);
}

function clear() {
  contact?.owner.removeEventListener('pointerup', pointerUp, true);
  contact?.owner.removeEventListener('pointercancel', pointerUp, true);
  contact = undefined;
  hover.value = null;
}

function pointerUp(event: PointerEvent) {
  if (contact && event.pointerId === contact.id) clear();
}

function pointerLeave() {
  if (contact === undefined) clear();
}

watch(interactive, enabled => { if (!enabled && contact !== undefined) clear(); });
onScopeDispose(clear);
</script>

<template>
  <g ref="surface">
    <circle :cx="chart.cx" :cy="chart.cy" :r="chart.radius + 10" fill="transparent"
      @pointerdown="pointerDown" @pointermove="pointerMove" @pointerleave="pointerLeave" />
    <g v-if="highlightTransform" :transform="highlightTransform" pointer-events="none" opacity="0.3">
      <circle :cx="chart.cx" :cy="chart.cy" :r="chart.radius" fill="none"
        stroke="var(--color-border-emphasized)" stroke-width="2" />
    </g>
  </g>
  <Layer v-if="portal" mode="fixed" :open="hover !== null" :teleport-to="portal"
    :x="coordinates.x" :y="coordinates.y" :dismiss-on-outside-press="false" :return-focus="false"
    :xstyle="{pointerEvents: 'none'}" role="tooltip" @update:open="open => { if (!open) clear(); }">
    <div v-if="hover" style="background: var(--color-background-popover); border: 1px solid var(--color-border);
      border-radius: 8px; padding: 8px 12px; box-shadow: var(--shadow-med); white-space: nowrap; width: fit-content; pointer-events: none">
      <component :is="customContent" v-if="render" />
      <div v-else style="display: flex; flex-direction: column; gap: 2px; font-size: 12px">
        <div style="font-weight: 600">{{ hover.label }}</div>
        <div><span style="color: var(--color-text-secondary)">Value:</span> <span style="font-weight: 500">{{ hover.value.toLocaleString() }}</span></div>
        <div v-if="hover.percentage != null">
          <span style="color: var(--color-text-secondary)">Share:</span> <span style="font-weight: 500">{{ Math.round(hover.percentage * 100) }}%</span>
        </div>
      </div>
    </div>
  </Layer>
</template>
