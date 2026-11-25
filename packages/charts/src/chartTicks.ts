// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {ChartScale} from './types';
import {isBandScale} from './utils';

export function safeTickCount(count: number) {
  return Number.isFinite(count) && count >= 0 ? Math.min(Math.floor(count), 1000) : 5;
}

export function scaleTicks(scale: ChartScale, count: number): {value: number | string; offset: number}[] {
  return isBandScale(scale) ? scale.domain().map(value => ({
    value, offset: (scale(value) ?? 0) + scale.bandwidth() / 2,
  })) : scale.ticks(count).map(value => ({value, offset: scale(value)}));
}
