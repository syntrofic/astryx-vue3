// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, area, line, ChartGrid} from '@syntrofic/charts';
import {subscriberGrowthData, visitsByDeviceData} from './chartsStoryData';
import {chartFixture, CompactAxes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderGradient = () =>
  h(Chart, {
    data: subscriberGrowthData,
    xKey: 'month',
    title: 'Newsletter subscribers',
    subtitle: 'Subscribers at the end of each month, January to December',
    series: [
      area('subscribers', {color: '#3b82f6', gradient: true}),
      line('subscribers', {color: '#3b82f6', label: 'Subscribers'}),
    ],
    grid: h(ChartGrid, null),
    axes: h(CompactAxes, null),
    height: 300,
  });

const renderStacked = () =>
  h(Chart, {
    data: visitsByDeviceData,
    xKey: 'month',
    title: 'Website visits by device',
    subtitle: 'Visits per month, January to December',
    series: [
      area('mobile', {color: '#3b82f6', stack: 'total', label: 'Mobile'}),
      area('desktop', {color: '#f59e0b', stack: 'total', label: 'Desktop'}),
    ],
    legend: true,
    grid: h(ChartGrid, null),
    axes: h(CompactAxes, null),
    height: 300,
  });

const stories: readonly Fixture[] = [
  chartFixture('Gradient', renderGradient),
  chartFixture('Stacked', renderStacked),
];
export default stories;
