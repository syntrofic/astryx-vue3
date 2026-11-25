// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, provide, type InjectionKey} from 'vue';
import type {ChartContext, ChartScale} from './Chart.types';
import type {BandScale} from './scales';

const key: InjectionKey<ChartContext | null> = Symbol.for('@syntrofic/lab/chart-context/v1');

export function provideChart(value: ChartContext) { provide(key, value); }

export function useChart(): ChartContext {
  const context = inject(key, null);
  if (!context) throw new Error('Must be used inside <Chart>');
  return context;
}

export function isBandScale(scale: ChartScale): scale is BandScale {
  return 'bandwidth' in scale;
}
