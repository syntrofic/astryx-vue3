// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, bar, line, ChartGrid} from '@syntrofic/charts';
import {monthlyData} from './chartsStoryData';
import {chartFixture, axes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderBarsAndLine = () =>
  h(Chart, {
    data: monthlyData,
    xKey: 'month',
    title: 'Revenue vs trend',
    subtitle: 'Bars with a trendline overlay',
    series: [
      bar('revenue', {color: '#3b82f6', label: 'Revenue'}),
      line('trend', {color: '#f59e0b', label: 'Trend'}),
    ],
    tooltip: true,
    legend: true,
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 320,
  });

const stories: readonly Fixture[] = [chartFixture('BarsAndLine', renderBarsAndLine, 'Bars + line')];
export default stories;
