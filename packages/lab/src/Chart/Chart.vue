<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab Chart v0.7.17 (MIT).
import {computed, useId, useTemplateRef, watch} from 'vue';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import type {ChartMargin, ChartProps, DataPoint} from './Chart.types';
import {isBandScale, provideChart} from './ChartContext';
import {bandScale, linearScale} from './scales';
import {useChartContainerWidth} from './useChartContainerWidth';

const props = withDefaults(defineProps<ChartProps>(), {height: 300, yBaseline: 'auto', interactive: false});
const defaults: ChartMargin = {top: 16, right: 16, bottom: 32, left: 48};
const el = useTemplateRef<HTMLDivElement>('root');
const svgRef = useTemplateRef<SVGSVGElement>('svg');
const plot = useTemplateRef<SVGGElement>('plot');
const clipPathId = 'astryx-chart-plot-' + useId();
defineExpose({el, svgRef});

const containerWidth = useChartContainerWidth(el);
const margin = computed(() => ({...defaults, ...props.margin}));
const width = computed(() => Math.max(0, containerWidth.value - margin.value.left - margin.value.right));
const height = computed(() => Math.max(0, props.height - margin.value.top - margin.value.bottom));
const accessibleLabel = computed(() => props.label ?? `Chart of ${props.yKeys.join(', ')} by ${props.xKey}`);
const showTable = computed(() => props.data.length > 0 && props.data.length * Math.max(1, props.yKeys.length) <= 100);
const body = () => props.children;
const tableCell = (value: unknown) => value == null ? '' : String(value);

watch([el, () => props.interactive], ([node, interactive], _previous, onCleanup) => {
  if (!node || !interactive) return;
  const preventScroll = (event: TouchEvent) => event.preventDefault();
  node.addEventListener('touchstart', preventScroll, {passive: false});
  node.addEventListener('touchmove', preventScroll, {passive: false});
  onCleanup(() => {
    node.removeEventListener('touchstart', preventScroll);
    node.removeEventListener('touchmove', preventScroll);
  });
}, {flush: 'post'});

function extent(values: Iterable<unknown>): [number, number] {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return Number.isFinite(min) ? [min, max] : [0, 1];
}

const xScale = computed(() => {
  const values = props.data.map(row => row[props.xKey]);
  const range: [number, number] = [0, width.value];
  if (!values.every(value => typeof value === 'number')) return bandScale(values.map(String), range, 0.2);
  return props.xDomain ? linearScale(props.xDomain, range) : linearScale(extent(values), range).nice();
});
function* yValues() {
  for (const row of props.data) for (const key of props.yKeys) yield row[key];
}
const yScale = computed(() => {
  const range: [number, number] = [height.value, 0];
  if (props.yDomain) return linearScale(props.yDomain, range);
  let [min, max] = extent(yValues());
  if (props.yBaseline === 'zero') {
    const bound = Math.max(Math.abs(min), Math.abs(max));
    min = -bound;
    max = bound;
  } else if (props.yBaseline === 'auto') {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
  }
  return linearScale([min, max], range).nice();
});

function pixelToData(px: number, py: number): DataPoint {
  const xAxis = xScale.value;
  let x: number | string | null;
  if (isBandScale(xAxis)) {
    const domain = xAxis.domain();
    const step = xAxis.step();
    const index = Math.min(domain.length - 1, Math.max(0, step > 0 ? Math.floor(px / step) : 0));
    x = domain[index] ?? null;
  } else {
    x = xAxis.invert(px);
  }
  return {x, y: yScale.value.invert(py), px, py};
}

function pointerToData(event: PointerEvent): DataPoint {
  const svg = svgRef.value;
  if (!svg) return {x: null, y: 0, px: 0, py: 0};
  const matrix = plot.value?.getScreenCTM();
  if (!matrix) return pixelToData(0, 0);
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const local = point.matrixTransform(matrix.inverse());
  return pixelToData(local.x, local.y);
}

provideChart({
  get width() { return width.value; },
  get height() { return height.value; },
  get margin() { return margin.value; },
  get xKey() { return props.xKey; },
  get data() { return props.data; },
  get xScale() { return xScale.value; },
  get yScale() { return yScale.value; },
  svgRef, clipPathId, pointerToData, pixelToData,
});
</script>

<template>
  <div ref="root" :style="{position: 'relative', width: '100%', touchAction: interactive ? 'none' : undefined, userSelect: interactive ? 'none' : undefined}">
    <svg v-if="containerWidth > 0" ref="svg" role="img" :aria-label="accessibleLabel"
      :width="containerWidth" :height="props.height" :style="interactive ? {touchAction: 'none'} : undefined">
      <defs>
        <clipPath :id="clipPathId"><rect x="0" y="0" :width="width" :height="height" /></clipPath>
      </defs>
      <g ref="plot" :transform="`translate(${margin.left},${margin.top})`">
        <slot><component :is="body" /></slot>
      </g>
    </svg>
    <VisuallyHidden v-if="showTable" as="div">
      <table>
        <caption>{{ accessibleLabel }} data</caption>
        <thead><tr><th scope="col">{{ xKey }}</th><th v-for="key in yKeys" :key="key" scope="col">{{ key }}</th></tr></thead>
        <tbody>
          <tr v-for="(row, index) in data" :key="index">
            <th scope="row">{{ tableCell(row[xKey]) }}</th>
            <td v-for="key in yKeys" :key="key">{{ tableCell(row[key]) }}</td>
          </tr>
        </tbody>
      </table>
    </VisuallyHidden>
  </div>
</template>
