<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useTemplateRef} from 'vue';
import type {ChartDotGLProps} from './Chart.types';
import {useChart} from './ChartContext';
import {numberAt, xPixel} from './chartPoints';
import {CIRCLE_FRAG_BODY, hexToGL, POINT_SIZE_COMPENSATION, uploadAttribute, useWebGLChart} from './webgl';

const props = withDefaults(defineProps<ChartDotGLProps>(), {size: 6, opacity: 0.8});
const marker = useTemplateRef<SVGGElement>('marker');
const chart = useChart();
const hasPlot = computed(() => chart.width > 0 && chart.height > 0);
const positions = computed(() => {
  const {data, xKey, xScale, yScale} = chart;
  const points = new Float32Array(data.length * 2);
  data.forEach((row, index) => {
    points[index * 2] = xPixel(row, xKey, xScale);
    points[index * 2 + 1] = yScale(numberAt(row, props.dataKey));
  });
  return points;
});

const vertex = `
  attribute vec2 a_position;
  uniform vec2 u_resolution;
  uniform float u_size;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = u_size * ${POINT_SIZE_COMPENSATION.toFixed(6)};
  }
`;
const fragment = `
  precision mediump float;
  uniform vec3 u_color;
  uniform float u_opacity;
  void main() {
    float v_alpha = u_opacity;
    ${CIRCLE_FRAG_BODY}
  }
`;

useWebGLChart(marker, chart, vertex, fragment, (gl, program, dpr) => {
  const points = positions.value;
  const [r, g, b] = hexToGL(props.color);
  const {size, opacity} = props;
  if (!points.length) return;
  const buffer = uploadAttribute(gl, program, 'a_position', points, 2);
  if (!buffer) return;
  gl.uniform3f(gl.getUniformLocation(program, 'u_color'), r, g, b);
  gl.uniform1f(gl.getUniformLocation(program, 'u_size'), size * dpr);
  gl.uniform1f(gl.getUniformLocation(program, 'u_opacity'), opacity);
  gl.drawArrays(gl.POINTS, 0, points.length / 2);
  gl.deleteBuffer(buffer);
});
</script>

<template>
  <g v-if="hasPlot" ref="marker" />
</template>
