<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, shallowRef, useTemplateRef, watch, watchPostEffect} from 'vue';
import {useChart} from './ChartContext';
import {xPixel} from './chartPoints';
import {createPickColors, createPickingRenderer} from './ChartDotGLInteractiveRenderer';
import type {ChartDotGLInteractiveProps} from './ChartDotGLInteractive.types';

const props = withDefaults(defineProps<ChartDotGLInteractiveProps>(), {size: 6, opacity: 0.8});
const chart = useChart();
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const renderer = shallowRef<ReturnType<typeof createPickingRenderer>>(null);
const hover = shallowRef<{index: number; x: number; y: number}>();
function clearHover() {
  hover.value = undefined;
}

const points = computed(() => {
  const {data, xKey, xScale, yScale} = chart;
  const result = new Float32Array(data.length * 2);
  data.forEach((row, index) => {
    const value = row[props.dataKey];
    result[index * 2] = xPixel(row, xKey, xScale);
    result[index * 2 + 1] = yScale(typeof value === 'number' ? value : 0);
  });
  return result;
});
const pickColors = computed(() => createPickColors(chart.data.length));
const datum = computed(() => hover.value == null ? undefined : chart.data[hover.value.index]);

watch(canvas, (element, _, cleanup) => {
  if (!element) return;
  function release() {
    renderer.value?.dispose();
    renderer.value = null;
    clearHover();
  }
  function restore() {
    if (element) renderer.value = createPickingRenderer(element);
  }
  function lost(event: Event) {
    event.preventDefault();
    release();
  }
  element.addEventListener('webglcontextlost', lost);
  element.addEventListener('webglcontextrestored', restore);
  restore();
  cleanup(() => {
    element.removeEventListener('webglcontextlost', lost);
    element.removeEventListener('webglcontextrestored', restore);
    release();
  });
}, {flush: 'post'});

watchPostEffect(() => {
  const {width, height} = chart;
  const current = renderer.value;
  if (current && width > 0 && height > 0) {
    current.draw(points.value, pickColors.value, width, height, props.size, props.opacity, props.color);
  }
});
watch([points, () => chart.width, () => chart.height], clearHover);

function handleMove(event: MouseEvent) {
  const target = event.currentTarget as SVGRectElement;
  const matrix = target.getScreenCTM();
  const svg = target.ownerSVGElement;
  const current = renderer.value;
  if (!svg || !matrix || !current) {
    clearHover();
    return;
  }
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const {x, y} = point.matrixTransform(matrix.inverse());
  const index = current.pick(x, y, chart.width, chart.height);
  hover.value = index >= 0 && index < chart.data.length ? {index, x, y} : undefined;
}

const TooltipContent = defineComponent({
  setup: () => () => {
    const row = datum.value;
    const hit = hover.value;
    if (!row || !hit) return null;
    if (props.renderTooltip) return props.renderTooltip(row, hit.index);
    return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px'}}, [
      h('div', {style: {fontWeight: 600, color: 'var(--color-text-primary)'}}, `Point ${hit.index}`),
      ...Object.entries(row).map(([key, value]) => h('div', {key}, [
        h('span', {style: {color: 'var(--color-text-secondary)'}}, `${key}:`), ' ',
        h('span', {style: {fontWeight: 500}}, String(value)),
      ])),
    ]);
  },
});

const surfaceStyle = {
  background: 'var(--color-background-popover)', border: '1px solid var(--color-border)', borderRadius: '8px',
  padding: '8px 12px', boxShadow: 'var(--shadow-med)', whiteSpace: 'nowrap', width: 'fit-content',
} as const;
</script>

<template>
  <g v-if="chart.width > 0 && chart.height > 0">
    <foreignObject x="0" y="0" :width="chart.width" :height="chart.height" style="overflow: hidden">
      <canvas ref="canvas" aria-hidden="true" :style="{width: `${chart.width}px`, height: `${chart.height}px`, pointerEvents: 'none'}" />
    </foreignObject>

    <rect x="0" y="0" :width="chart.width" :height="chart.height" fill="transparent"
      @mousemove="handleMove" @mouseleave="clearHover" />

    <template v-if="datum && hover">
      <circle :cx="points[hover.index * 2]" :cy="points[hover.index * 2 + 1]" :r="size / 2 + 3"
        fill="none" :stroke="color" stroke-width="2" stroke-opacity="0.8" pointer-events="none" />
      <foreignObject :x="hover.x + 12" :y="Math.max(0, hover.y - 40)" width="200" height="120"
        pointer-events="none" style="overflow: visible">
        <div :style="surfaceStyle"><TooltipContent /></div>
      </foreignObject>
    </template>
  </g>
</template>
