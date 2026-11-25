// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, dot, ChartGrid} from '@syntrofic/charts';
import {pageWeightLoadTimeData, ticketResolutionData} from './chartsStoryData';
import {chartFixture, axes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderScatter = () =>
  h(Chart, {
    data: pageWeightLoadTimeData,
    xKey: 'pageWeightKb',
    title: 'Page load time by page weight',
    subtitle: 'Load time (ms) against page weight (KB), 60 pages of one site',
    series: [
      dot('loadTimeMs', {
        color: '#3b82f6',
        radius: 4,
        opacity: 0.7,
        label: 'Load time',
      }),
    ],
    grid: h(ChartGrid, {horizontal: true, vertical: true}),
    axes: axes(),
    height: 360,
  });

const renderDodged = () =>
  h(Chart, {
    data: ticketResolutionData,
    xKey: 'priority',
    title: 'Support ticket resolution time',
    subtitle: 'Hours to resolve, by priority, 12 tickets each',
    series: [dot('hours', {dodge: true, radius: 5, label: 'Hours'})],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const stories: readonly Fixture[] = [
  chartFixture('Scatter', renderScatter),
  chartFixture('Dodged', renderDodged),
];
export default stories;
