<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, watch, watchEffect, shallowRef, useTemplateRef} from 'vue';
import {parseHex, toGLFloats} from '@syntrofic/core';
import {use3D} from './ThreeDContext';
import {createProgram} from './scatterShaders';
import type {ThreeDScatterGLProps} from './ThreeDScatterGL.types';

const props = withDefaults(defineProps<ThreeDScatterGLProps>(), {size: 4, opacity: 0.85});
const context = use3D();
const marker = useTemplateRef<SVGGElement>('marker');
const canvasRef = shallowRef<HTMLCanvasElement | null>(null);
const generation = shallowRef(0);
let gl: WebGLRenderingContext | null = null;
let program: WebGLProgram | null = null;

const positions = computed(() => {
  const {data, xKey, yKey, zKey, xDomain, yDomain, zDomain, normalize} = context;
  const buf = new Float32Array(data.length * 3);
  for (let i = 0; i < data.length; i++) {
    buf[i * 3] = normalize(data[i]![xKey] as number, xDomain);
    buf[i * 3 + 1] = normalize(data[i]![yKey] as number, yDomain);
    buf[i * 3 + 2] = normalize(data[i]![zKey] as number, zDomain);
  }
  return buf;
});

watch(marker, (node, _, cleanup) => {
  const parent = node?.ownerSVGElement?.parentElement;
  if (!parent) return;
  const view = parent.ownerDocument.defaultView;
  if (view?.getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
  const canvas = parent.ownerDocument.createElement('canvas');
  Object.assign(canvas.style, {position: 'absolute', top: 0, left: 0, pointerEvents: 'none'});
  canvas.setAttribute('aria-hidden', 'true');
  function lost(event: Event) {
    event.preventDefault();
    program = null;
  }
  function restored() {
    generation.value += 1;
  }
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  parent.appendChild(canvas);
  canvasRef.value = canvas;
  cleanup(() => {
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
    if (program) gl?.deleteProgram(program);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    gl = program = null;
    canvas.remove();
    canvasRef.value = null;
  });
}, {flush: 'post'});

watchEffect(() => {
  void generation.value;
  const canvas = canvasRef.value;
  const {camera, width, height} = context;
  if (!canvas || width <= 0 || height <= 0) return;

  const dpr = (canvas.ownerDocument.defaultView?.devicePixelRatio || 2) * 2;
  const backingWidth = Math.floor(width * dpr);
  const backingHeight = Math.floor(height * dpr);
  if (canvas.width !== backingWidth) canvas.width = backingWidth;
  if (canvas.height !== backingHeight) canvas.height = backingHeight;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  gl ??= canvas.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: true});
  if (!gl || gl.isContextLost()) return;
  program ??= createProgram(gl);
  if (!program) return;

  const buf = gl.createBuffer();
  if (!buf) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, positions.value, gl.STATIC_DRAW);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(program);

  const aPos = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

  // All uniforms in logical pixels — viewport handles DPR
  const azRad = (camera.azimuth * Math.PI) / 180;
  const elRad = (camera.elevation * Math.PI) / 180;
  const scale = Math.min(width, height) * 0.35;
  const [r, g, b] = toGLFloats(parseHex(props.color));

  gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
  gl.uniform2f(
    gl.getUniformLocation(program, 'u_center'),
    width / 2,
    height / 2,
  );
  gl.uniform1f(gl.getUniformLocation(program, 'u_scale'), scale);
  gl.uniform1f(gl.getUniformLocation(program, 'u_cosAz'), Math.cos(azRad));
  gl.uniform1f(gl.getUniformLocation(program, 'u_sinAz'), Math.sin(azRad));
  gl.uniform1f(gl.getUniformLocation(program, 'u_cosEl'), Math.cos(elRad));
  gl.uniform1f(gl.getUniformLocation(program, 'u_sinEl'), Math.sin(elRad));
  gl.uniform3f(gl.getUniformLocation(program, 'u_color'), r, g, b);
  gl.uniform1f(gl.getUniformLocation(program, 'u_size'), props.size * dpr);
  gl.uniform1f(gl.getUniformLocation(program, 'u_opacity'), props.opacity);

  gl.drawArrays(gl.POINTS, 0, positions.value.length / 3);
  gl.deleteBuffer(buf);
}, {flush: 'post'});
</script>

<template>
  <g ref="marker" />
</template>
