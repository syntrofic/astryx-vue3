// Copyright (c) Meta Platforms, Inc. and affiliates.
import {isBandScale} from './ChartContext';
import type {ChartScale} from './Chart.types';

export function axisTicks(scale: ChartScale, count: number) {
  return isBandScale(scale)
    ? scale.domain().map(value => ({value, offset: (scale(value) ?? 0) + scale.bandwidth() / 2}))
    : scale.ticks(count).map(value => ({value, offset: scale(value)}));
}
