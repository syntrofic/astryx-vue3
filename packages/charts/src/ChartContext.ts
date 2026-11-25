// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, provide, type InjectionKey} from 'vue';
import type {ChartContext} from './types';

const key: InjectionKey<ChartContext | null> = Symbol.for('@syntrofic/charts/chart-context/v1');

export function provideChart(chart: ChartContext) {
  provide(key, chart);
}

export function useChart(): ChartContext {
  const chart = inject(key, null);
  if (!chart) throw new Error('Must be used inside <Chart>');
  return chart;
}
