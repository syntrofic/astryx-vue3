<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, useTemplateRef, watch, type CSSProperties} from 'vue';
import {IconButton} from '@syntrofic/core/IconButton';
import {isBandScale, useChart} from './ChartContext';
import type {ChartZoomProps} from './ChartInteractions.types';
import {scaleExtent} from './scales';

const props = withDefaults(defineProps<ChartZoomProps>(), {zoomSpeed: 0.1, toolbar: 'top-right'});
const chart = useChart();
const surface = useTemplateRef<SVGRectElement>('surface');
type Domain = [number, number];
type Point = {x: number; y: number};
type Domains = {x: Domain | null; y: Domain};
const domains = (): Domains => ({
  x: isBandScale(chart.xScale) ? null : scaleExtent(chart.xScale),
  y: scaleExtent(chart.yScale),
});
const initialDomains = domains();
const pointers = new Map<number, Point>();
let drag: {start: Point; domains: Domains} | null = null;
let pinch: {distance: number; domains: Domains} | null = null;

function zoom(domain: Domain, factor: number, pivot = (domain[0] + domain[1]) / 2): Domain {
  return [pivot + (domain[0] - pivot) * factor, pivot + (domain[1] - pivot) * factor];
}

function zoomBy(factor: number, pivot?: Point) {
  if (!Number.isFinite(factor) || factor <= 0) return;
  const {xScale, yScale} = chart;
  if (!props.yOnly && !isBandScale(xScale)) {
    props.onXDomainChange?.(zoom(scaleExtent(xScale), factor, pivot && xScale.invert(pivot.x)));
  }
  if (!props.xOnly) props.onYDomainChange?.(zoom(scaleExtent(yScale), factor, pivot && yScale.invert(pivot.y)));
}

function wheel(event: WheelEvent) {
  if (!event.deltaY) return;
  event.preventDefault();
  const surface = event.currentTarget as SVGRectElement;
  const inverse = surface.getScreenCTM()?.inverse();
  const svg = surface.ownerSVGElement;
  if (!inverse || !svg) return;
  const cursor = svg.createSVGPoint();
  cursor.x = event.clientX;
  cursor.y = event.clientY;
  const {x, y} = cursor.matrixTransform(inverse);
  const delta = Math.max(-50, Math.min(50, event.deltaY));
  zoomBy(1 + delta / 50 * props.zoomSpeed, {x, y});
}

watch(surface, (node, _, cleanup) => {
  if (!node) return;
  node.addEventListener('wheel', wheel, {passive: false});
  cleanup(() => node.removeEventListener('wheel', wheel));
}, {flush: 'post'});

function pointerDistance() {
  const [first, second] = pointers.values();
  return first && second ? Math.hypot(second.x - first.x, second.y - first.y) : 0;
}

function begin(event: PointerEvent) {
  if (event.button !== 0 || pointers.size >= 2) return;
  const start = {x: event.clientX, y: event.clientY};
  pointers.set(event.pointerId, start);
  (event.currentTarget as SVGRectElement).setPointerCapture?.(event.pointerId);
  event.preventDefault();
  if (pointers.size === 2) {
    pinch = {distance: pointerDistance(), domains: domains()};
    drag = null;
  } else {
    drag = {start, domains: domains()};
  }
}

function move(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
  if (pinch) {
    const distance = pointerDistance();
    if (!distance || !pinch.distance) return;
    const factor = pinch.distance / distance;
    if (!props.yOnly && pinch.domains.x) props.onXDomainChange?.(zoom(pinch.domains.x, factor));
    if (!props.xOnly) props.onYDomainChange?.(zoom(pinch.domains.y, factor));
    return;
  }
  if (!drag || !chart.width || !chart.height) return;
  const {start, domains: {x, y}} = drag;
  if (!props.yOnly && x) {
    const offset = (start.x - event.clientX) / chart.width * (x[1] - x[0]);
    props.onXDomainChange?.([x[0] + offset, x[1] + offset]);
  }
  if (!props.xOnly) {
    const offset = (event.clientY - start.y) / chart.height * (y[1] - y[0]);
    props.onYDomainChange?.([y[0] + offset, y[1] + offset]);
  }
}

function finish(event: PointerEvent) {
  if (!pointers.delete(event.pointerId)) return;
  if (pointers.size < 2) pinch = null;
  if (pointers.size === 0) drag = null;
}

function reset() {
  if (initialDomains.x) props.onXDomainChange?.([...initialDomains.x]);
  props.onYDomainChange?.([...initialDomains.y]);
}

const target = computed(() => chart.svgRef.value?.parentElement);
const toolbarStyle = computed<CSSProperties>(() => {
  const [vertical, horizontal] = (props.toolbar || 'top-right').split('-');
  return {
    position: 'absolute', display: 'flex', flexDirection: 'column', gap: '4px', zIndex: 1,
    top: vertical === 'top' ? '8px' : undefined,
    bottom: vertical === 'bottom' ? '8px' : undefined,
    right: horizontal === 'right' ? '8px' : undefined,
    left: horizontal === 'left' ? '8px' : undefined,
  };
});

function icon(d: string, roundedJoin = false) {
  return h('svg', {
    width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': roundedJoin ? 'round' : undefined, 'aria-hidden': 'true',
  }, [h('path', {d})]);
}
</script>

<template>
  <g>
    <rect ref="surface" x="0" y="0" :width="chart.width" :height="chart.height" fill="transparent"
      style="cursor: grab; touch-action: none; user-select: none"
      @pointerdown="begin" @pointermove="move" @pointerup="finish"
      @pointercancel="finish" @lostpointercapture="finish" />
  </g>
  <Teleport v-if="toolbar && target" :to="target">
    <div :style="toolbarStyle">
      <IconButton label="Zoom in" :icon="icon('M8 3v10M3 8h10')" variant="ghost" size="sm"
        @click="zoomBy(1 / (1 + zoomSpeed))" />
      <IconButton label="Zoom out" :icon="icon('M3 8h10')" variant="ghost" size="sm"
        @click="zoomBy(1 + zoomSpeed)" />
      <IconButton label="Reset zoom" :icon="icon('M2 8a6 6 0 1 1 1.5 4M2 12V8h4', true)" variant="ghost" size="sm"
        @click="reset" />
    </div>
  </Teleport>
</template>
