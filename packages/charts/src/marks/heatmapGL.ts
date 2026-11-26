// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, defineComponent, h, watch, type PropType} from 'vue';
import type {SeriesContext, SeriesDef} from '../types';
import {isBandScale} from '../utils';
import {bindAttribute, useGLCanvas} from './glCanvas';
import {createProgram, hexToGL, setupGLState} from './glWebgl';

const VERT = `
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

const FRAG = `
  precision mediump float;
  varying vec3 v_color;
  void main() {
    gl_FragColor = vec4(v_color, 1.0);
  }
`;

export interface HeatmapGLOptions {
  xKey: string;
  yKey: string;
  valueKey: string;
  colorRange: string[];
  domain?: [number, number];
  cellGap?: number;
}

type HeatmapCellOptions = Required<Omit<HeatmapGLOptions, 'domain'>>;

function cellGeometry(ctx: SeriesContext, options: HeatmapCellOptions, domain?: [number, number]) {
  const {data, xScale, yBandScale} = ctx;
  const {xKey, yKey, valueKey, cellGap} = options;
  const positions: number[] = [];
  const colors: number[] = [];
  if (isBandScale(xScale) && yBandScale) {
    let min = Infinity;
    let max = -Infinity;
    if (domain) {
      [min, max] = domain;
    } else {
      for (const datum of data) {
        const value = datum[valueKey];
        if (typeof value === 'number' && Number.isFinite(value)) {
          min = Math.min(value, min);
          max = Math.max(value, max);
        }
      }
      if (!Number.isFinite(min) || !Number.isFinite(max)) [min, max] = [0, 1];
    }
    const range = max - min || 1;
    const ramp = options.colorRange.map(hexToGL);
    const xBandwidth = xScale.bandwidth();
    const yBandwidth = yBandScale.bandwidth();
    const xStep = typeof xScale.step === 'function' ? xScale.step() : xBandwidth;
    const yStep = yBandScale.step();
    for (const datum of data) {
      const x = xScale(String(datum[xKey]));
      const y = yBandScale(String(datum[yKey]));
      if (x == null || y == null) continue;
      const xv = x + xBandwidth / 2;
      const yv = y + yBandwidth / 2;
      const x0 = xv - xStep / 2 + cellGap / 2;
      const x1 = xv + xStep / 2 - cellGap / 2;
      const y0 = yv - yStep / 2 + cellGap / 2;
      const y1 = yv + yStep / 2 - cellGap / 2;
      const raw = datum[valueKey];
      const v = typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
      const t = (v - min) / range;
      positions.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
      const sampled = sampleRamp(ramp, t);
      for (let i = 0; i < 6; i++) colors.push(...sampled);
    }
  }
  return {positions: new Float32Array(positions), colors: new Float32Array(colors)};
}
function sampleRamp(
  ramp: [number, number, number][],
  t: number,
): [number, number, number] {
  if (ramp.length === 0) {
    return [0, 0, 0];
  }
  const c = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  if (ramp.length === 1) {
    return ramp[0]!;
  }
  const s = c * (ramp.length - 1);
  const lo = Math.floor(s);
  const hi = Math.min(lo + 1, ramp.length - 1);
  const f = s - lo;
  return [
    ramp[lo]![0] + f * (ramp[hi]![0] - ramp[lo]![0]),
    ramp[lo]![1] + f * (ramp[hi]![1] - ramp[lo]![1]),
    ramp[lo]![2] + f * (ramp[hi]![2] - ramp[lo]![2]),
  ];
}

const HeatmapGLCanvas = defineComponent({
  props: {
    ctx: {type: Object as PropType<SeriesContext>, required: true},
    options: {type: Object as PropType<HeatmapCellOptions>, required: true},
    domain: Array as unknown as PropType<[number, number]>,
  },
  setup(props) {
    const geometry = computed(() => cellGeometry(props.ctx, props.options, props.domain));
    const {marker, schedule} = useGLCanvas(() => props.ctx, (gl) => {
      const program = createProgram(gl, VERT, FRAG);
      const positions = gl.createBuffer();
      const colors = gl.createBuffer();
      if (!program || !positions || !colors) {
        gl.deleteProgram(program);
        gl.deleteBuffer(positions);
        gl.deleteBuffer(colors);
        return;
      }
      const position = gl.getAttribLocation(program, 'a_position');
      const color = gl.getAttribLocation(program, 'a_color');
      const resolution = gl.getUniformLocation(program, 'u_resolution');
      let uploaded: typeof geometry.value | undefined;
      return {
        draw(width, height) {
          setupGLState(gl);
          gl.useProgram(program);
          const next = geometry.value;
          if (uploaded !== next) {
            bindAttribute(gl, positions, position, 2, next.positions);
            bindAttribute(gl, colors, color, 3, next.colors);
            uploaded = next;
          }
          gl.uniform2f(resolution, width, height);
          gl.drawArrays(gl.TRIANGLES, 0, next.positions.length / 2);
        },
        dispose() {
          gl.deleteBuffer(positions);
          gl.deleteBuffer(colors);
          gl.deleteProgram(program);
        },
      };
    });
    watch(geometry, schedule, {flush: 'post'});
    return () => h('g', {ref: marker, 'aria-hidden': 'true'});
  },
});

export function heatmapGL(options: HeatmapGLOptions): SeriesDef {
  const {xKey, yKey, valueKey, colorRange} = options;
  const cellOptions = {xKey, yKey, valueKey, colorRange, cellGap: options.cellGap ?? 1};
  return {
    type: 'heatmapGL',
    key: `heatmap-${valueKey}`,
    dataKeys: [],
    layout: {yBandKey: yKey},
    resolve({data, xScale, yBandScale}) {
      if (!isBandScale(xScale) || !yBandScale) return [];
      return data.map((datum, dataIndex) => {
        const px = (xScale(String(datum[xKey])) ?? 0) + xScale.bandwidth() / 2;
        const py = (yBandScale(String(datum[yKey])) ?? 0) + yBandScale.bandwidth() / 2;
        return {px, py, py0: py, dataIndex};
      });
    },
    render: (_points, ctx) => isBandScale(ctx.xScale) && ctx.yBandScale
      ? h(HeatmapGLCanvas, {ctx, options: cellOptions, domain: options.domain})
      : null,
  };
}
