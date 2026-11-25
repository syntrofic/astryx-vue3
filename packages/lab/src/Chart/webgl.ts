// Copyright (c) Meta Platforms, Inc. and affiliates.
import {parseHex, toGLFloats} from '@syntrofic/core/utils';
import {shallowRef, watch, watchPostEffect, type Ref} from 'vue';
import type {ChartContext} from './Chart.types';

export function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

export function createProgram(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertex);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragment);
  const program = vs && fs ? gl.createProgram() : null;
  if (program && vs && fs) {
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
  }
  if (vs) gl.deleteShader(vs);
  if (fs) gl.deleteShader(fs);
  if (!program || gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export function hexToGL(color: string) {
  return toGLFloats(parseHex(color));
}

export function setupGLState(gl: WebGLRenderingContext) {
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

export function mountCanvasOverSVG(marker: SVGGraphicsElement, canvas: HTMLCanvasElement) {
  const parent = marker.ownerSVGElement?.parentElement;
  const win = marker.ownerDocument.defaultView;
  if (!parent || !win) return false;
  if (win.getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
  canvas.style.position = 'absolute';
  canvas.style.pointerEvents = 'none';
  canvas.setAttribute('aria-hidden', 'true');
  parent.append(canvas);
  return true;
}

export function positionChartCanvas(marker: SVGGraphicsElement, canvas: HTMLCanvasElement, width: number, height: number) {
  const offset = canvas.parentElement?.getBoundingClientRect();
  const markerPosition = marker.getScreenCTM();
  canvas.style.left = `${offset && markerPosition ? markerPosition.e - offset.left : 0}px`;
  canvas.style.top = `${offset && markerPosition ? markerPosition.f - offset.top : 0}px`;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const dpr = (canvas.ownerDocument.defaultView?.devicePixelRatio || 2) * 2;
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  return dpr;
}

export const POINT_SIZE_COMPENSATION = 1 / 0.96;
export const CIRCLE_FRAG_BODY = `
  vec2 coord = gl_PointCoord - vec2(0.5);
  float dist = length(coord);
  if (dist > 0.5) discard;
  float edge = 1.0 - smoothstep(0.48, 0.5, dist);
  float a = v_alpha * edge;
  gl_FragColor = vec4(u_color * a, a);
`;

interface WebGLChart {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  program: WebGLProgram;
}

/** Bind a WebGL program to the SVG plot and release it when its marker is removed. */
export function useWebGLChart(
  marker: Readonly<Ref<SVGGElement | null>>,
  chart: ChartContext,
  vertex: string,
  fragment: string,
  draw: (gl: WebGLRenderingContext, program: WebGLProgram, dpr: number) => void,
  onRelease?: (gl: WebGLRenderingContext, program: WebGLProgram) => void,
) {
  const state = shallowRef<WebGLChart | null>(null);
  watch(marker, (node, _previous, onCleanup) => {
    if (!node) return;
    const canvas = node.ownerDocument.createElement('canvas');
    if (!mountCanvasOverSVG(node, canvas)) return;
    const release = () => {
      if (state.value) {
        const {gl, program} = state.value;
        onRelease?.(gl, program);
        gl.deleteProgram(program);
      }
      state.value = null;
    };
    const initialize = () => {
      release();
      const gl = canvas.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: true});
      const program = gl && createProgram(gl, vertex, fragment);
      if (gl && program) state.value = {canvas, gl, program};
    };
    const lost = (event: Event) => {
      event.preventDefault();
      release();
    };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', initialize);
    initialize();
    onCleanup(() => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', initialize);
      release();
      canvas.remove();
    });
  }, {flush: 'post'});

  watchPostEffect(() => {
    const node = marker.value;
    const {width, height} = chart;
    const current = state.value;
    if (!node || !current || width <= 0 || height <= 0) return;
    const {canvas, gl, program} = current;
    const dpr = positionChartCanvas(node, canvas, width, height);
    gl.viewport(0, 0, canvas.width, canvas.height);
    setupGLState(gl);
    gl.useProgram(program);
    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
    draw(gl, program, dpr);
  });
}

export function uploadAttribute(
  gl: WebGLRenderingContext, program: WebGLProgram, attribute: string, values: Float32Array, size: number,
) {
  const location = gl.getAttribLocation(program, attribute);
  const buffer = location >= 0 ? gl.createBuffer() : null;
  if (!buffer) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  return buffer;
}
