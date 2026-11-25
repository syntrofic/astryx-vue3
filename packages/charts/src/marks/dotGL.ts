// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, watch, type PropType} from 'vue';
import type {ResolvedPoint, SeriesContext, SeriesDef} from '../types';
import {xPixel} from '../utils';
import {bindAttribute, useGLCanvas} from './glCanvas';
import {createProgram, hexToGL, POINT_SIZE_COMPENSATION, setupGLState} from './glWebgl';

const VERT = `
  attribute vec2 a_position;
  uniform vec2 u_resolution;
  uniform float u_size;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = u_size * ${POINT_SIZE_COMPENSATION.toFixed(6)};
  }
`;

const FRAG = `
  precision mediump float;
  uniform vec3 u_color;
  uniform float u_opacity;
  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    float edge = 1.0 - smoothstep(0.48, 0.5, dist);
    float a = u_opacity * edge;
    gl_FragColor = vec4(u_color * a, a);
  }
`;

export interface DotGLOptions {
  color: string;
  size?: number;
  opacity?: number;
}

export function resolveGLDots(ctx: SeriesContext, dataKey: string): ResolvedPoint[] {
  const baseline = ctx.yScale(0);
  return ctx.data.map((datum, dataIndex) => {
    const raw = datum[dataKey];
    return {
      px: xPixel(datum, ctx.xKey, ctx.xScale),
      py: ctx.yScale(typeof raw === 'number' ? raw : 0),
      py0: baseline,
      dataIndex,
    };
  });
}

const DotGLCanvas = defineComponent({
  props: {
    points: {type: Array as PropType<ResolvedPoint[]>, required: true},
    ctx: {type: Object as PropType<SeriesContext>, required: true},
    options: {type: Object as PropType<DotGLOptions>, required: true},
  },
  setup(props) {
    const {marker, schedule} = useGLCanvas(() => props.ctx, (gl) => {
      const program = createProgram(gl, VERT, FRAG);
      const buffer = gl.createBuffer();
      if (!program || !buffer) {
        gl.deleteProgram(program);
        gl.deleteBuffer(buffer);
        return;
      }
      const position = gl.getAttribLocation(program, 'a_position');
      const resolution = gl.getUniformLocation(program, 'u_resolution');
      const size = gl.getUniformLocation(program, 'u_size');
      const color = gl.getUniformLocation(program, 'u_color');
      const opacity = gl.getUniformLocation(program, 'u_opacity');
      let uploaded: ResolvedPoint[] | undefined;
      let pointCount = 0;
      return {
        draw(width, height, dpr) {
          setupGLState(gl);
          gl.useProgram(program);
          if (uploaded !== props.points) {
            const data = new Float32Array(props.points.length * 2);
            pointCount = 0;
            for (const {px, py} of props.points) {
              if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
              data[pointCount * 2] = px;
              data[pointCount * 2 + 1] = py;
              pointCount++;
            }
            bindAttribute(gl, buffer, position, 2, data.subarray(0, pointCount * 2));
            uploaded = props.points;
          }
          const {color: hex, size: diameter = 6, opacity: alpha = 0.8} = props.options;
          gl.uniform2f(resolution, width, height);
          gl.uniform1f(size, diameter * dpr);
          gl.uniform3f(color, ...hexToGL(hex));
          gl.uniform1f(opacity, alpha);
          gl.drawArrays(gl.POINTS, 0, pointCount);
        },
        dispose() {
          gl.deleteBuffer(buffer);
          gl.deleteProgram(program);
        },
      };
    });
    watch(() => [props.points, props.options], schedule, {flush: 'post'});
    return () => h('g', {ref: marker, 'aria-hidden': 'true'});
  },
});

export function dotGL(dataKey: string, options: DotGLOptions): SeriesDef {
  return {
    type: 'dotGL',
    key: dataKey,
    dataKeys: [dataKey],
    layout: {},
    resolve: (ctx) => resolveGLDots(ctx, dataKey),
    render: (points, ctx) => h(DotGLCanvas, {points, ctx, options}),
  };
}
