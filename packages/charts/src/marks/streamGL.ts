// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, isRef, markRaw, onMounted, watch, type PropType} from 'vue';
import {mergeRefs, type VueRef} from '@syntrofic/core/composables';
import type {SeriesContext, SeriesDef} from '../types';
import {isBandScale} from '../utils';
import {bindAttribute, useGLCanvas} from './glCanvas';
import {createProgram, hexToGL, setupGLState} from './glWebgl';

const VERT = `
  attribute vec2 a_position;
  uniform vec2 u_resolution;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  }
`;

const FRAG = `
  precision mediump float;
  uniform vec3 u_color;
  uniform float u_opacity;
  void main() {
    float a = u_opacity;
    gl_FragColor = vec4(u_color * a, a);
  }
`;

export interface StreamGLHandle {
  push(x: number, y: number): void;
  clear(): void;
}

export interface StreamGLOptions {
  color: string;
  bufferSize?: number;
  lineWidth?: number;
  opacity?: number;
  handleRef?: VueRef<StreamGLHandle>;
}

const StreamGLCanvas = defineComponent({
  props: {
    ctx: {type: Object as PropType<SeriesContext>, required: true},
    options: {type: Object as PropType<StreamGLOptions>, required: true},
  },
  setup(props) {
    function capacity() {
      const value = props.options.bufferSize ?? 500;
      return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 500;
    }
    let ring = new Float64Array(capacity() * 2);
    let scratch = new Float32Array(ring.length);
    let head = 0;
    let count = 0;
    const {marker, schedule, clearFrame} = useGLCanvas(() => props.ctx, (gl) => {
      const program = createProgram(gl, VERT, FRAG);
      const buffer = gl.createBuffer();
      if (!program || !buffer) {
        gl.deleteProgram(program);
        gl.deleteBuffer(buffer);
        return;
      }
      const position = gl.getAttribLocation(program, 'a_position');
      const resolution = gl.getUniformLocation(program, 'u_resolution');
      const color = gl.getUniformLocation(program, 'u_color');
      const opacity = gl.getUniformLocation(program, 'u_opacity');
      return {
        draw(width, height) {
          setupGLState(gl);
          const {xScale, yScale} = props.ctx;
          if (count < 2 || isBandScale(xScale)) return;
          const slots = ring.length / 2;
          for (let i = 0; i < count; i++) {
            const offset = ((head - count + i + slots) % slots) * 2;
            scratch[i * 2] = xScale(ring[offset]);
            scratch[i * 2 + 1] = yScale(ring[offset + 1]);
          }
          gl.useProgram(program);
          bindAttribute(gl, buffer, position, 2, scratch.subarray(0, count * 2), gl.DYNAMIC_DRAW);
          gl.uniform2f(resolution, width, height);
          gl.uniform3f(color, ...hexToGL(props.options.color));
          gl.uniform1f(opacity, props.options.opacity ?? 1);
          gl.lineWidth(props.options.lineWidth ?? 2);
          gl.drawArrays(gl.LINE_STRIP, 0, count);
        },
        dispose() {
          gl.deleteBuffer(buffer);
          gl.deleteProgram(program);
        },
      };
    });

    const handle = markRaw<StreamGLHandle>({
      push(x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const slots = ring.length / 2;
        if (slots === 0) return;
        ring[head * 2] = x;
        ring[head * 2 + 1] = y;
        head = (head + 1) % slots;
        count = Math.min(count + 1, slots);
        schedule();
      },
      clear() {
        head = 0;
        count = 0;
        clearFrame();
      },
    });
    onMounted(() => {
      watch(() => props.options.handleRef, (target, _previous, cleanup) => {
        if (target == null) return;
        if (typeof target === 'function') {
          const detach = mergeRefs(target)(handle);
          if (detach) cleanup(detach);
        } else if (isRef(target)) {
          target.value = handle;
          cleanup(() => { if (target.value === handle) target.value = null; });
        } else {
          target.current = handle;
          cleanup(() => { if (target.current === handle) target.current = null; });
        }
      }, {immediate: true, flush: 'post'});
    });
    watch(capacity, (value) => {
      ring = new Float64Array(value * 2);
      scratch = new Float32Array(ring.length);
      handle.clear();
    });
    watch([() => props.ctx, () => props.options.color, () => props.options.lineWidth, () => props.options.opacity],
      schedule, {flush: 'post'});
    return () => h('g', {ref: marker, 'aria-hidden': 'true'});
  },
});

export function streamGL(options: StreamGLOptions): SeriesDef {
  return {
    type: 'streamGL',
    key: 'stream',
    dataKeys: [],
    layout: {},
    resolve: () => [],
    render: (_points, ctx) => h(StreamGLCanvas, {ctx, options}),
  };
}
