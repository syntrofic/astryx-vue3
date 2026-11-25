<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onMounted, ref, useTemplateRef, watch} from 'vue';
import {mergeRefs} from '@syntrofic/core/utils';
import type {ChartStreamGLHandle, ChartStreamGLProps} from './Chart.types';
import {isBandScale, useChart} from './ChartContext';
import {hexToGL, useWebGLChart} from './webgl';

const props = withDefaults(defineProps<ChartStreamGLProps>(), {bufferSize: 500, lineWidth: 2, opacity: 1});
const chart = useChart();
const marker = useTemplateRef<SVGGElement>('marker');
const hasPlot = computed(() => chart.width > 0 && chart.height > 0);
const revision = ref(0);

const capacityOf = (size: number) => Number.isFinite(size) ? Math.max(1, Math.trunc(size)) : 500;
let capacity = capacityOf(props.bufferSize);
let points = new Float32Array(capacity * 2);
let vertices = new Float32Array(capacity * 2);
let head = 0;
let count = 0;
let buffer: WebGLBuffer | null = null;

function resize(size: number) {
  const nextCapacity = capacityOf(size);
  if (nextCapacity === capacity) return;
  const newest = Math.min(count, nextCapacity);
  const resized = new Float32Array(nextCapacity * 2);
  for (let index = 0; index < newest; index++) {
    const source = ((head - newest + index + capacity) % capacity) * 2;
    resized[index * 2] = points[source]!;
    resized[index * 2 + 1] = points[source + 1]!;
  }
  points = resized;
  vertices = new Float32Array(nextCapacity * 2);
  capacity = nextCapacity;
  head = newest % capacity;
  count = newest;
  revision.value++;
}

const handle: ChartStreamGLHandle = {
  push(x, y) {
    resize(props.bufferSize);
    points[head * 2] = x;
    points[head * 2 + 1] = y;
    head = (head + 1) % capacity;
    count = Math.min(count + 1, capacity);
    revision.value++;
  },
  clear() {
    head = 0;
    count = 0;
    revision.value++;
  },
};
defineExpose({el: marker, ...handle});
watch(() => props.bufferSize, resize);
onMounted(() => {
  watch(() => props.handleRef, (target, _previous, onCleanup) => {
    if (!target) return;
    const release = mergeRefs<ChartStreamGLHandle>(target)(handle);
    if (release) onCleanup(release);
  }, {immediate: true, flush: 'post'});
});

const vertex = `
  attribute vec2 a_position;
  uniform vec2 u_resolution;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  }
`;
const fragment = `
  precision mediump float;
  uniform vec3 u_color;
  uniform float u_opacity;
  void main() {
    gl_FragColor = vec4(u_color * u_opacity, u_opacity);
  }
`;

useWebGLChart(marker, chart, vertex, fragment, (gl, program) => {
  // The revision tracks mutations to the ring while the draw uses the latest axes.
  void revision.value;
  const {xScale, yScale} = chart;
  if (count < 2 || isBandScale(xScale)) return;
  const [r, g, b] = hexToGL(props.color);
  const position = gl.getAttribLocation(program, 'a_position');
  buffer ??= gl.createBuffer();
  if (!buffer || position < 0) return;
  for (let index = 0; index < count; index++) {
    const source = ((head - count + index + capacity) % capacity) * 2;
    vertices[index * 2] = xScale(points[source]!);
    vertices[index * 2 + 1] = yScale(points[source + 1]!);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices.subarray(0, count * 2), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.uniform3f(gl.getUniformLocation(program, 'u_color'), r, g, b);
  gl.uniform1f(gl.getUniformLocation(program, 'u_opacity'), props.opacity);
  gl.lineWidth(props.lineWidth);
  gl.drawArrays(gl.LINE_STRIP, 0, count);
}, gl => {
  if (buffer) gl.deleteBuffer(buffer);
  buffer = null;
});
</script>

<template>
  <g v-if="hasPlot" ref="marker" />
</template>
