// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file marks/streamGL.ts
 * @output WebGL streaming time-series line — ring buffer, canvas outside SVG
 *
 * Data is pushed imperatively through the handle published to `handleRef`, not
 * from the chart's static dataset. The chart's scales map pushed values to
 * pixels. Draws are coalesced onto one animation frame.
 */

import {defineComponent, h, markRaw, onMounted, watch, type PropType} from 'vue';
import {mergeRefs, type VueRef} from '@syntrofic/core/composables';
import type {SeriesContext, SeriesDef} from '../types';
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
  /**
   * Receives the push/clear handle through a writable Vue ref, a callback,
   * or a mutable object with a `current` field. On detach, the callback's
   * cleanup runs, or the callback receives null if it supplied no cleanup.
   */
  handleRef?: VueRef<StreamGLHandle>;
}

interface StreamRing {
  data: Float32Array;
  head: number;
  count: number;
  capacity: number;
}

const StreamGLCanvas = defineComponent({
  props: {
    ctx: {type: Object as PropType<SeriesContext>, required: true},
    color: {type: String, required: true},
    bufferSize: {type: Number, required: true},
    lineWidth: {type: Number, required: true},
    opacity: {type: Number, required: true},
    handleRef: {type: null as unknown as PropType<VueRef<StreamGLHandle>>, default: undefined},
  },
  setup(props) {
    const ring: StreamRing = {
      data: new Float32Array(props.bufferSize * 2),
      head: 0,
      count: 0,
      capacity: props.bufferSize,
    };
    let scratch = new Float32Array(props.bufferSize * 2);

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
          const {count, capacity, data, head} = ring;
          if (count < 2) return;

          const linearX = props.ctx.xScale as (value: number) => number;
          for (let index = 0; index < count; index++) {
            const offset = ((head - count + index + capacity) % capacity) * 2;
            scratch[index * 2] = linearX(data[offset]!);
            scratch[index * 2 + 1] = props.ctx.yScale(data[offset + 1]!);
          }

          gl.useProgram(program);
          bindAttribute(gl, buffer, position, 2, scratch.subarray(0, count * 2), gl.DYNAMIC_DRAW);
          const [red, green, blue] = hexToGL(props.color);
          gl.uniform2f(resolution, width, height);
          gl.uniform3f(color, red, green, blue);
          gl.uniform1f(opacity, props.opacity);
          gl.lineWidth(props.lineWidth);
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
        const index = ring.head * 2;
        ring.data[index] = x;
        ring.data[index + 1] = y;
        ring.head = (ring.head + 1) % ring.capacity;
        ring.count = Math.min(ring.count + 1, ring.capacity);
        schedule();
      },
      clear() {
        ring.head = 0;
        ring.count = 0;
        clearFrame();
      },
    });

    onMounted(() => {
      watch(() => props.handleRef, (target, _previous, onCleanup) => {
        if (target == null) return;
        const release = mergeRefs(target)(handle);
        if (release) onCleanup(release);
      }, {immediate: true, flush: 'post'});
    });

    watch(() => props.bufferSize, (bufferSize) => {
      if (ring.capacity === bufferSize) return;
      ring.data = new Float32Array(bufferSize * 2);
      ring.head = 0;
      ring.count = 0;
      ring.capacity = bufferSize;
      scratch = new Float32Array(bufferSize * 2);
    }, {flush: 'post'});
    watch(
      [() => props.ctx.xScale, () => props.ctx.yScale, () => props.color, () => props.lineWidth, () => props.opacity],
      schedule,
      {flush: 'post'},
    );

    return () => props.ctx.width > 0 && props.ctx.height > 0
      ? h('g', {ref: marker})
      : null;
  },
});

/**
 * WebGL streaming line. Data is pushed imperatively through `handleRef`, not
 * from the chart's static dataset. Internally uses a ring buffer.
 */
export function streamGL(options: StreamGLOptions): SeriesDef {
  const {color, handleRef} = options;
  const bufferSize = options.bufferSize ?? 500;
  const lineWidth = options.lineWidth ?? 2;
  const opacity = options.opacity ?? 1;

  return {
    type: 'streamGL',
    key: 'stream',
    dataKeys: [],
    layout: {},
    resolve: () => [],
    render: (_points, ctx) => h(StreamGLCanvas, {
      ctx,
      color,
      bufferSize,
      lineWidth,
      opacity,
      handleRef,
    }),
  };
}
