// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx's Cartesian scales, shared by Lab and Charts.
import {scaleBand, scaleLinear, type ScaleBand, type ScaleLinear} from 'd3-scale';

type Extent = [number, number];
export type LinearScale<Range = number, Output = Range, Unknown = never> =
  ScaleLinear<Range, Output, Unknown>;
export type BandScale = ScaleBand<string>;

export function linearScale<Range, Output = Range>(
  domain: Iterable<number>,
  range: Iterable<Range>,
): LinearScale<Range, Output> {
  return scaleLinear<Range, Output>(domain, range);
}

export function bandScale(
  keys: Iterable<string>,
  pixels: Extent,
  padding = 0,
): BandScale {
  return scaleBand<string>(keys, pixels).padding(padding);
}

export function scaleExtent(scale: {domain: () => number[]}): Extent {
  const domain = scale.domain();
  return [domain[0] ?? NaN, domain.at(-1) ?? NaN];
}
