// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file marks/line.ts
 * @output Line series — self-contained resolve + render
 *
 * Missing / non-finite values become gaps (via d3's `.defined()`) instead of a
 * misleading drop to the baseline, and per-point dots are only drawn where the
 * point is finite.
 */
import {h as svg} from 'vue';
import {linePath, type CurveType} from './curvePath';
import type {SeriesDef, ResolvedPoint} from '../types';
import {seriesFill} from '../markColor';
import {xPixel} from '../utils';

export type {CurveType} from './curvePath';

export interface LineOptions {
  color?: string;
  /** How points join. Default `'linear'`: straight segments. */
  curve?: CurveType;
  strokeWidth?: number;
  dots?: boolean;
  label?: string;
}

function isFinitePoint(p: ResolvedPoint): boolean {
  return Number.isFinite(p.px) && Number.isFinite(p.py);
}

export function line(dataKey: string, options: LineOptions = {}): SeriesDef {
  const color = options.color;
  const curve = options.curve ?? 'linear';
  const strokeWidth =
    typeof options.strokeWidth === 'number' && Number.isFinite(options.strokeWidth)
      ? Math.max(0, options.strokeWidth)
      : 2;
  const dots = options.dots ?? false;
  const dotRadius = 3;

  const seriesDef: SeriesDef = {
    type: 'line',
    key: dataKey,
    dataKeys: [dataKey],
    color,
    label: options.label ?? dataKey,
    layout: dots ? {xOverhang: dotRadius} : {},

    resolve(ctx) {
      const {data, xKey, xScale, yScale} = ctx;
      const points: ResolvedPoint[] = [];
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        const raw = d![dataKey];
        const v = typeof raw === 'number' && Number.isFinite(raw) ? raw : NaN;
        points.push({
          px: xPixel(d!, xKey, xScale),
          py: yScale(v),
          py0: yScale(0),
          dataIndex: i,
        });
      }
      return points;
    },

    render(resolved) {
      if (resolved.length === 0) {
        return null;
      }
      const pathD = linePath(resolved, isFinitePoint, curve);
      const strokeColor = seriesFill(seriesDef, color);
      return svg('g', null, [
        svg('path', {d: pathD, fill: 'none', stroke: strokeColor, 'stroke-width': strokeWidth}),
        dots &&
          resolved
            .filter(isFinitePoint)
            .map((p) =>
              svg('circle', {
                key: p.dataIndex,
                cx: p.px,
                cy: p.py,
                r: dotRadius,
                fill: strokeColor,
              }),
            ),
      ]);
    },
  };

  return seriesDef;
}
