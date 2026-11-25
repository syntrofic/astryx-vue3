// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, line, ChartGrid} from '@syntrofic/charts';
import {Grid} from '@syntrofic/core';
import {
  dailyVisitorsData,
  dailyVisitorsWithGapData,
  pageLoadTimeData,
  subscriberGrowthData,
} from './chartsStoryData';
import {chartFixture, CompactAxes, axes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderDefault = () =>
  h(Chart, {
    data: dailyVisitorsData,
    xKey: 'day',
    title: 'Daily website visitors',
    subtitle: 'Unique visitors per day, June 2–15',
    series: [line('visitors', {color: '#3b82f6', label: 'Visitors'})],
    tooltip: true,
    grid: h(ChartGrid, null),
    axes: h(CompactAxes, null),
    height: 300,
  });

const renderWithDots = () =>
  h(Chart, {
    data: dailyVisitorsData,
    xKey: 'day',
    title: 'Daily website visitors',
    subtitle: 'Unique visitors per day, June 2–15',
    series: [
      line('visitors', {
        color: '#3b82f6',
        label: 'Visitors',
        dots: true,
        strokeWidth: 2,
      }),
    ],
    grid: h(ChartGrid, null),
    axes: h(CompactAxes, null),
    height: 300,
  });

const renderMultiSeries = () =>
  h(Chart, {
    data: pageLoadTimeData,
    xKey: 'hour',
    title: 'Page load time',
    subtitle: 'Milliseconds, by hour of day, every 2 hours',
    series: [
      line('median', {color: '#3b82f6', label: 'Median'}),
      line('p75', {color: '#f59e0b', label: '75th percentile'}),
      line('p95', {color: '#6b1efd', label: '95th percentile'}),
    ],
    legend: true,
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const CURVES = [
  {curve: 'linear', note: 'Straight segments between points'},
  {curve: 'monotone', note: 'Default. Smooth, with no overshoot'},
  {curve: 'natural', note: 'Smooth, can overshoot the data'},
  {curve: 'step', note: 'Changes value halfway between points'},
] as const;

const renderCurves = () =>
  h(
    Grid,
    {columns: {minWidth: 280, max: 4}, gap: 6},
    {
      default: () => [
        CURVES.map(({curve, note}) =>
          h(Chart, {
            key: curve,
            data: subscriberGrowthData,
            xKey: 'month',
            title: `Curve: ${curve}`,
            subtitle: `${note}. Newsletter subscribers, January to December`,
            series: [
              line('subscribers', {
                color: '#3b82f6',
                curve,
                label: 'Subscribers',
              }),
            ],
            grid: h(ChartGrid, null),
            axes: h(CompactAxes, null),
            height: 220,
          }),
        ),
      ],
    },
  );

const renderMissingData = () =>
  h(Chart, {
    data: dailyVisitorsWithGapData,
    xKey: 'day',
    title: 'Daily website visitors',
    subtitle: 'Unique visitors per day, June 2–15. No data for June 10–11 (tracking outage)',
    series: [line('visitors', {color: '#3b82f6', label: 'Visitors', dots: true})],
    tooltip: true,
    grid: h(ChartGrid, null),
    axes: h(CompactAxes, null),
    height: 300,
  });

const stories: readonly Fixture[] = [
  chartFixture('Default', renderDefault),
  chartFixture('WithDots', renderWithDots),
  chartFixture('MultiSeries', renderMultiSeries),
  chartFixture('Curves', renderCurves),
  chartFixture('MissingData', renderMissingData),
];
export default stories;
