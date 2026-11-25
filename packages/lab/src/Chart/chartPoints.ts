// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {ChartContext, ChartScale} from './Chart.types';
import {isBandScale} from './ChartContext';

export function xPixel(row: Record<string, unknown>, key: string, scale: ChartScale): number {
  return isBandScale(scale)
    ? (scale(String(row[key])) ?? 0) + scale.bandwidth() / 2
    : scale(Number(row[key]));
}

export function numberAt(row: Record<string, unknown>, key: string): number {
  const value = row[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function chartPoints(chart: ChartContext, key: string) {
  const {xKey, xScale, yScale} = chart;
  return chart.data.map(row => ({x: xPixel(row, xKey, xScale), y: yScale(numberAt(row, key))}));
}
