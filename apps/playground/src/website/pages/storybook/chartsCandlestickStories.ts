// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, candlestick, line, ChartGrid} from '@syntrofic/charts';
import {dailySharePriceData} from './chartsStoryData';
import {chartFixture, axes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderBasic = () =>
  h(Chart, {
    data: dailySharePriceData,
    xKey: 'day',
    title: 'Example Co. share price',
    subtitle: 'US dollars per share, 30 trading days from Mar 3',
    series: [candlestick({open: 'open', high: 'high', low: 'low', close: 'close'})],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 360,
  });

const renderWithMovingAverage = () =>
  h(Chart, {
    data: dailySharePriceData,
    xKey: 'day',
    title: 'Example Co. share price',
    subtitle: 'US dollars per share, 30 trading days from Mar 3, with a 5-day moving average',
    series: [
      candlestick({open: 'open', high: 'high', low: 'low', close: 'close'}),
      line('movingAverage5', {
        color: '#f59e0b',
        strokeWidth: 1.5,
        label: '5-day moving average',
      }),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 360,
  });

const stories: readonly Fixture[] = [
  chartFixture('Basic', renderBasic),
  chartFixture('WithMovingAverage', renderWithMovingAverage),
];
export default stories;
