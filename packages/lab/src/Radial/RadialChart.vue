<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab RadialChart v0.7.17 (MIT).
import {computed, useTemplateRef} from 'vue';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useChartContainerWidth} from '../Chart/useChartContainerWidth';
import type {RadialChartProps} from './Radial.types';
import {provideRadial} from './RadialContext';
import type {RadialContext} from './types';

const props = withDefaults(defineProps<RadialChartProps>(), {
  height: 400, innerRadius: 0, padAngle: 0.02, interactive: false,
});
const el = useTemplateRef<HTMLDivElement>('root');
defineExpose({el});
const width = useChartContainerWidth(el);
const mode = computed(() => props.axes ? 'spider' : 'pie');
const radius = computed(() => Math.max(0, Math.min(width.value, props.height) / 2 - 40));
const innerRadiusPx = computed(() => radius.value * Math.max(0, Math.min(1, props.innerRadius)));
const label = computed(() => props.label ?? (mode.value === 'spider'
  ? `Radar chart of ${props.axes?.join(', ') ?? ''}`
  : `Pie chart of ${props.valueKey ?? 'values'}`));
const body = () => props.children;

const scales = computed<Pick<RadialContext, 'axes' | 'angleByAxis' | 'radiusScale' | 'axisDomains'>>(() => {
  const {axes, data} = props;
  if (!axes?.length) return {};
  const step = 2 * Math.PI / axes.length;
  const angleByAxis = new Map(axes.map((key, index) => [key, -Math.PI / 2 + step * index]));
  const axisDomains = new Map<string, [number, number]>();
  for (const key of axes) {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const row of data) {
      const value = row[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
    axisDomains.set(key, Number.isFinite(max) ? [Math.min(min, 0), max] : [0, 0]);
  }
  const inner = innerRadiusPx.value;
  const outer = radius.value;
  return {axes, angleByAxis, axisDomains, radiusScale: t => inner + t * (outer - inner)};
});

const slices = computed<RadialContext['slices']>(() => {
  const {data, valueKey, labelKey, padAngle} = props;
  if (!valueKey) return undefined;
  const amounts = data.map(row => {
    const value = row[valueKey];
    return typeof value === 'number' && Number.isFinite(value) ? value : 0;
  });
  const total = amounts.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [];
  const pad = Math.max(0, Math.min(2 * Math.PI / data.length, padAngle));
  const available = 2 * Math.PI - pad * data.length;
  let startAngle = -Math.PI / 2;
  return data.map((row, index) => {
    const value = amounts[index]!;
    const percentage = value / total;
    const endAngle = startAngle + percentage * available;
    const slice = {key: labelKey ? String(row[labelKey]) : String(value), value, startAngle, endAngle, percentage};
    startAngle = endAngle + pad;
    return slice;
  });
});

provideRadial(computed(() => ({
  cx: width.value / 2, cy: props.height / 2, radius: radius.value, innerRadius: innerRadiusPx.value,
  data: props.data, mode: mode.value, interactive: props.interactive, ...scales.value, slices: slices.value,
})));

const hasPieTable = computed(() => mode.value === 'pie' && !!slices.value?.length && slices.value.length <= 100);
const hasSpiderTable = computed(() => mode.value === 'spider' && !!props.axes?.length && props.data.length > 0
  && props.data.length * props.axes.length <= 100);
const rowName = (row: Record<string, unknown>, index: number) =>
  Object.values(row).find((value): value is string => typeof value === 'string') ?? `Series ${index + 1}`;
</script>

<template>
  <div ref="root" :style="{width: '100%', touchAction: interactive ? 'none' : undefined}">
    <svg v-if="width > 0" role="img" :aria-label="label" :width="width" :height="height">
      <slot><component :is="body" /></slot>
    </svg>
    <VisuallyHidden v-if="hasPieTable" as="div">
      <table>
        <caption>{{ label }} data</caption>
        <thead><tr><th scope="col">{{ labelKey ?? 'Label' }}</th><th scope="col">{{ valueKey }}</th><th scope="col">Percentage</th></tr></thead>
        <tbody>
          <tr v-for="(slice, index) in slices" :key="index">
            <th scope="row">{{ slice.key }}</th><td>{{ String(slice.value) }}</td><td>{{ (slice.percentage * 100).toFixed(1) }}%</td>
          </tr>
        </tbody>
      </table>
    </VisuallyHidden>
    <VisuallyHidden v-if="hasSpiderTable" as="div">
      <table>
        <caption>{{ label }} data</caption>
        <thead><tr><th scope="col">Series</th><th v-for="key in axes" :key="key" scope="col">{{ key }}</th></tr></thead>
        <tbody>
          <tr v-for="(row, index) in data" :key="index">
            <th scope="row">{{ rowName(row, index) }}</th>
            <td v-for="key in axes" :key="key">{{ row[key] == null ? '' : String(row[key]) }}</td>
          </tr>
        </tbody>
      </table>
    </VisuallyHidden>
  </div>
</template>
