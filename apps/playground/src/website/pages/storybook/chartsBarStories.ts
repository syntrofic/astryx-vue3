// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, bar, ChartGrid} from '@syntrofic/charts';
import {
  customersByQuarterData,
  departmentSpendData,
  monthlyRevenueData,
  netCashFlowData,
  ordersByChannelData,
} from './chartsStoryData';
import {chartFixture, CompactAxes, CurrencyAxes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderDefault = () =>
  h(Chart, {
    data: monthlyRevenueData,
    xKey: 'month',
    title: 'Monthly revenue',
    subtitle: 'US dollars, January to December',
    series: [bar('revenue', {color: '#3b82f6', label: 'Revenue'})],
    tooltip: true,
    grid: h(ChartGrid, null),
    axes: h(CurrencyAxes, null),
    height: 300,
  });

const renderStacked = () =>
  h(Chart, {
    data: ordersByChannelData,
    xKey: 'month',
    title: 'Orders by channel',
    subtitle: 'Orders per month, January to December',
    series: [
      bar('online', {color: '#3b82f6', stack: 'totals', label: 'Online'}),
      bar('inStore', {color: '#f59e0b', stack: 'totals', label: 'In-store'}),
    ],
    legend: {position: 'bottom', alignment: 'center'},
    grid: h(ChartGrid, null),
    axes: h(CompactAxes, null),
    height: 300,
  });

const renderGrouped = () =>
  h(Chart, {
    data: departmentSpendData,
    xKey: 'department',
    title: 'Budget and actual spend',
    subtitle: 'US dollars by department, Q3',
    series: [
      bar('budget', {color: '#93c5fd', group: 'compare', label: 'Budget'}),
      bar('actual', {color: '#3b82f6', group: 'compare', label: 'Actual'}),
    ],
    legend: {position: 'top', alignment: 'end'},
    grid: h(ChartGrid, null),
    axes: h(CurrencyAxes, null),
    height: 300,
  });

const renderGroupedStacked = () =>
  h(Chart, {
    data: customersByQuarterData,
    xKey: 'quarter',
    title: 'Customers by quarter',
    subtitle: 'New and returning customers, last year and this year, Q1 to Q4',
    series: [
      bar('newLastYear', {
        color: '#3b82f6',
        stack: 'lastYear',
        group: 'year',
        label: 'New, last year',
      }),
      bar('returningLastYear', {
        color: '#93c5fd',
        stack: 'lastYear',
        group: 'year',
        label: 'Returning, last year',
      }),
      bar('newThisYear', {
        color: '#f59e0b',
        stack: 'thisYear',
        group: 'year',
        label: 'New, this year',
      }),
      bar('returningThisYear', {
        color: '#fcd34d',
        stack: 'thisYear',
        group: 'year',
        label: 'Returning, this year',
      }),
    ],
    legend: true,
    grid: h(ChartGrid, null),
    axes: h(CompactAxes, null),
    height: 300,
  });

const renderNegativeValues = () =>
  h(Chart, {
    data: netCashFlowData,
    xKey: 'month',
    title: 'Net cash flow',
    subtitle: 'US dollars per month, January to December',
    series: [bar('netCashFlow', {color: '#3b82f6', label: 'Net cash flow'})],
    grid: h(ChartGrid, null),
    axes: h(CurrencyAxes, null),
    height: 300,
  });

const stories: readonly Fixture[] = [
  chartFixture('Default', renderDefault),
  chartFixture('Stacked', renderStacked),
  chartFixture('Grouped', renderGrouped),
  chartFixture('GroupedStacked', renderGroupedStacked),
  chartFixture('NegativeValues', renderNegativeValues),
];
export default stories;
