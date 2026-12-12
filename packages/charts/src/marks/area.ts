// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file marks/area.ts
 * @output Area series — fill under line with stacking + gradient support
 *
 * Missing / non-finite values (including gaps in a stacked baseline) become
 * holes rather than collapsing to zero. Each gradient
 * fill takes its id from `useId()`. The id is unique on the page, so an area
 * never paints another area's gradient.
 */
import {h as svg, useId, defineComponent, Fragment} from 'vue';
import {areaPath, linePath, type CurveType} from './curvePath';
import type {ChartValueFormat, SeriesDef, ResolvedPoint} from '../types';
import {seriesFill} from '../markColor';
import {xPixel} from '../utils';

const GradientFill = defineComponent({
  name: 'ChartAreaGradient',
  props: {
    pathD: {type: String, required: true},
    color: {type: String, required: true},
    opacity: {type: Number, required: true},
  },
  setup(props) {
    const id = `area-grad-${useId().replace(/:/g, '')}`;
    return () =>
      svg(Fragment, null, [
        svg('defs', null, [
          svg('linearGradient', {id, x1: '0', y1: '0', x2: '0', y2: '1'}, [
            svg('stop', {offset: '0%', 'stop-color': props.color, 'stop-opacity': props.opacity}),
            svg('stop', {offset: '100%', 'stop-color': props.color, 'stop-opacity': 0}),
          ]),
        ]),
        svg('path', {d: props.pathD, fill: `url(#${id})`, 'fill-opacity': 1, stroke: 'none'}),
      ]);
  },
});

export interface AreaOptions {
  formatValue?: ChartValueFormat;
  color?: string;
  opacity?: number;
  /** How points join. Default `'linear'`: straight segments. */
  curve?: CurveType;
  stack?: string;
  gradient?: boolean;
  stroke?: boolean;
  label?: string;
}

function isFinitePoint(p: ResolvedPoint): boolean {
  return Number.isFinite(p.px) && Number.isFinite(p.py) && Number.isFinite(p.py0);
}

export function area(dataKey: string, options: AreaOptions = {}): SeriesDef {
  const color = options.color;
  const opacity =
    typeof options.opacity === 'number' && Number.isFinite(options.opacity)
      ? Math.min(1, Math.max(0, options.opacity))
      : 0.3;
  const curve = options.curve ?? 'linear';
  const gradient = options.gradient ?? false;
  const stroke = options.stroke ?? true;

  const seriesDef: SeriesDef = {
    type: 'area',
    key: dataKey,
    dataKeys: [dataKey],
    formatValue: options.formatValue,
    color,
    label: options.label ?? dataKey,
    layout: {stack: options.stack, includeZero: true},

    resolve(ctx, stackOffsets) {
      const {data, xKey, xScale, yScale} = ctx;
      const points: ResolvedPoint[] = [];
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        let py: number, py0: number;
        if (stackOffsets) {
          const offset = stackOffsets[i];
          py = offset ? yScale(offset.y1) : NaN;
          py0 = offset ? yScale(offset.y0) : NaN;
        } else {
          const raw = d![dataKey];
          const v = typeof raw === 'number' && Number.isFinite(raw) ? raw : NaN;
          py = yScale(v);
          py0 = yScale(0);
        }
        points.push({px: xPixel(d!, xKey, xScale), py, py0, dataIndex: i});
      }
      return points;
    },

    render(resolved) {
      if (resolved.length === 0) {
        return null;
      }
      const pathD = areaPath(resolved, curve);
      const strokeD = linePath(resolved, isFinitePoint, curve);

      const fillColor = seriesFill(seriesDef, color);

      return svg('g', null, [
        gradient
          ? svg(GradientFill, {pathD: pathD, color: fillColor, opacity: opacity})
          : svg('path', {d: pathD, fill: fillColor, 'fill-opacity': opacity, stroke: 'none'}),
        stroke && svg('path', {d: strokeD, fill: 'none', stroke: fillColor, 'stroke-width': 2}),
      ]);
    },
  };

  return seriesDef;
}
