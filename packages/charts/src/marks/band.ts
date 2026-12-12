// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file marks/band.ts
 * @output Band (confidence interval) series — area between upper/lower bounds.
 *   Non-numeric/NaN bounds break the area into gaps instead of collapsing to a
 *   false zero baseline.
 */
import {h as svg} from 'vue';
import {warnOnce} from '@syntrofic/core/utils';
import type {FollowedSeries} from './follow';
import {attachSeries, linkedColorOf} from './linkHook';
import {areaPath} from './curvePath';
import {DEFAULT_SERIES_COLOR, type SeriesDef, type ResolvedPoint} from '../types';
import {xPixel} from '../utils';

export type BandOptions = {
  upper: string;
  lower: string;
  opacity?: number;
} & ({color?: string; series?: never} | {series: FollowedSeries; color?: never});

export function band(options: BandOptions): SeriesDef {
  const standaloneColor = (options.series === undefined ? options.color : undefined) ?? DEFAULT_SERIES_COLOR;
  const opacity = options.opacity ?? 0.15;

  const def: SeriesDef = {
    type: 'band',
    key: `band-${options.upper}-${options.lower}`,
    dataKeys: [options.upper, options.lower],
    layout: {},

    resolve(ctx) {
      const {data, xKey, xScale, yScale} = ctx;
      const points: ResolvedPoint[] = [];
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        // NaN for missing/non-numeric bounds so render() can gap the area
        // rather than draw a spike down to the axis.
        const upperVal = d![options.upper];
        const lowerVal = d![options.lower];
        const upper = typeof upperVal === 'number' && Number.isFinite(upperVal) ? upperVal : NaN;
        const lower = typeof lowerVal === 'number' && Number.isFinite(lowerVal) ? lowerVal : NaN;
        points.push({
          px: xPixel(d!, xKey, xScale),
          py: yScale(upper),
          py0: yScale(lower),
          dataIndex: i,
        });
      }
      return points;
    },

    render(resolved, ctx) {
      if (resolved.length === 0) {
        return null;
      }
      const pathD = areaPath(resolved, 'linear');
      if (!pathD) {
        return null;
      }
      const color = linkedColorOf(ctx) ?? standaloneColor;
      return svg('path', {d: pathD, fill: color, 'fill-opacity': opacity, stroke: 'none'});
    },
  };
  attachSeries(def, 'band', options.series, import.meta.env.DEV ? () => {
    warnOnce('charts/band/series-not-follow-handle', 'band', 'series takes follow(line).');
  } : undefined);
  return def;
}
