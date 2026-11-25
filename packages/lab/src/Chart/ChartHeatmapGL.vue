<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useTemplateRef} from 'vue';
import type {ChartHeatmapGLProps} from './Chart.types';
import {isBandScale, useChart} from './ChartContext';
import {bandScale} from './scales';
import {numberAt} from './chartPoints';
import {hexToGL, uploadAttribute, useWebGLChart} from './webgl';

const props = withDefaults(defineProps<ChartHeatmapGLProps>(), {cellGap: 1});
const chart = useChart();
const marker = useTemplateRef<SVGGElement>('marker');
const hasPlot = computed(() => chart.width > 0 && chart.height > 0);
const ramp = computed(() => props.colorRange.map(hexToGL));
const domain = computed(() => {
  if (props.domain) return props.domain;
  let min = Infinity;
  let max = -Infinity;
  for (const row of chart.data) {
    const value = row[props.valueKey];
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return Number.isFinite(min) ? [min, max] as const : [0, 1] as const;
});

function sampleRamp(colors: ReturnType<typeof hexToGL>[], fraction: number) {
  const position = Math.max(0, Math.min(1, fraction)) * (colors.length - 1);
  const index = Math.floor(position);
  const from = colors[index]!;
  const to = colors[Math.min(index + 1, colors.length - 1)]!;
  const weight = position - index;
  return from.map((channel, i) => channel + weight * (to[i]! - channel));
}

const geometry = computed(() => {
  const {data, height, xScale} = chart;
  const colorRange = ramp.value;
  if (!colorRange.length || !isBandScale(xScale)) return null;
  const {xKey, yKey, valueKey, cellGap} = props;
  const yScale = bandScale([...new Set(data.map(row => String(row[yKey])))], [0, height], 0.05);
  const [min, max] = domain.value;
  const extent = max - min || 1;
  const halfGap = cellGap / 2;
  const xCenter = xScale.bandwidth() / 2;
  const yCenter = yScale.bandwidth() / 2;
  const halfWidth = xScale.step() / 2;
  const halfHeight = yScale.step() / 2;
  const positions: number[] = [];
  const colors: number[] = [];

  for (const row of data) {
    const x = xScale(String(row[xKey]));
    const y = yScale(String(row[yKey]));
    if (x === undefined || y === undefined) continue;
    const x0 = x + xCenter - halfWidth + halfGap;
    const x1 = x + xCenter + halfWidth - halfGap;
    const y0 = y + yCenter - halfHeight + halfGap;
    const y1 = y + yCenter + halfHeight - halfGap;
    positions.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
    const color = sampleRamp(colorRange, (numberAt(row, valueKey) - min) / extent);
    for (let vertex = 0; vertex < 6; vertex++) colors.push(...color);
  }
  return {positions: new Float32Array(positions), colors: new Float32Array(colors)};
});

const vertex = `
  attribute vec2 a_position;
  attribute vec3 a_color;
  uniform vec2 u_resolution;
  varying vec3 v_color;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    v_color = a_color;
  }
`;
const fragment = `
  precision mediump float;
  varying vec3 v_color;
  void main() {
    gl_FragColor = vec4(v_color, 1.0);
  }
`;

useWebGLChart(marker, chart, vertex, fragment, (gl, program) => {
  const cells = geometry.value;
  if (!cells?.positions.length) return;
  const positions = uploadAttribute(gl, program, 'a_position', cells.positions, 2);
  const colors = uploadAttribute(gl, program, 'a_color', cells.colors, 3);
  if (positions && colors) gl.drawArrays(gl.TRIANGLES, 0, cells.positions.length / 2);
  if (positions) gl.deleteBuffer(positions);
  if (colors) gl.deleteBuffer(colors);
});
</script>

<template>
  <g v-if="hasPlot" ref="marker" />
</template>
