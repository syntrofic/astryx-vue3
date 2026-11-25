// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, bar, line, band, errorBar, referenceLine, ChartGrid} from '@syntrofic/charts';
import {
  apiErrorRateData,
  conversionTestData,
  cpuUtilizationData,
  latencyByConcurrencyData,
  salesData,
  signupForecastData,
} from './chartsStoryData';
import {chartFixture, axes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderReferenceLine = () =>
  h(Chart, {
    data: apiErrorRateData,
    xKey: 'hour',
    title: 'API error rate',
    subtitle: 'Percent of requests that failed, by hour of day',
    series: [
      bar('errorRate', {color: '#3b82f6', label: 'Error rate'}),
      referenceLine({y: 1, label: 'SLO 1%', color: '#ef4444'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const renderReferenceRange = () =>
  h(Chart, {
    data: cpuUtilizationData,
    xKey: 'hour',
    title: 'CPU utilization',
    subtitle: 'Percent of capacity, by hour of day. Shaded: healthy range, 40–70%',
    series: [
      referenceLine({
        y: 40,
        y2: 70,
        label: 'Healthy',
        color: '#22c55e',
        bandOpacity: 0.12,
      }),
      line('cpu', {color: '#3b82f6', label: 'CPU'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const renderVerticalReferenceLine = () =>
  h(Chart, {
    data: latencyByConcurrencyData,
    xKey: 'users',
    title: 'Latency under load',
    subtitle: '95th-percentile response time (ms) by concurrent users',
    series: [
      line('p95LatencyMs', {
        color: '#3b82f6',
        dots: true,
        label: 'p95 latency',
      }),
      referenceLine({x: 800, label: 'Capacity', color: '#6b1efd'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const renderConfidenceBand = () =>
  h(Chart, {
    data: signupForecastData,
    xKey: 'week',
    title: 'Weekly signups',
    subtitle: 'Signups per week. Weeks 1–8 actual; weeks 9–20 forecast with 80% and 95% intervals',
    series: [
      band({
        upper: 'upper95',
        lower: 'lower95',
        color: '#f59e0b',
        opacity: 0.12,
      }),
      band({
        upper: 'upper80',
        lower: 'lower80',
        color: '#f59e0b',
        opacity: 0.22,
      }),
      line('actual', {color: '#3b82f6', strokeWidth: 2, label: 'Actual'}),
      line('forecast', {color: '#f59e0b', strokeWidth: 2, label: 'Forecast'}),
    ],
    legend: true,
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 320,
  });

const renderErrorBars = () =>
  h(Chart, {
    data: conversionTestData,
    xKey: 'variant',
    title: 'Checkout conversion by variant',
    subtitle: 'Percent of sessions that converted, with 95% confidence intervals',
    series: [
      bar('conversionRate', {color: '#3b82f6', label: 'Conversion rate'}),
      errorBar({high: 'ciHigh', low: 'ciLow', color: '#1e3a5f'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 320,
  });

const renderLayering = () => {
  const data = salesData.map((d, i, arr) => {
    const avg = arr.slice(0, i + 1).reduce((s, v) => s + v.sales, 0) / (i + 1);
    return {
      ...d,
      runAvg: Math.round(avg * 10) / 10,
      upper: Math.round((avg + 8) * 10) / 10,
      lower: Math.round((avg - 8) * 10) / 10,
    };
  });
  return h(Chart, {
    data: data,
    xKey: 'month',
    title: 'Kitchen sink',
    series: [
      bar('sales', {color: '#3b82f6', label: 'Sales'}),
      referenceLine({y: 40, y2: 60, color: '#22c55e', bandOpacity: 0.08}),
      band({
        upper: 'upper',
        lower: 'lower',
        color: '#f59e0b',
        opacity: 0.15,
      }),
      referenceLine({y: 50, label: 'Target', color: '#ef4444'}),
      line('runAvg', {color: '#f59e0b', strokeWidth: 2, label: 'Run avg'}),
      errorBar({high: 'errorHigh', low: 'errorLow', color: '#1e3a5f'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 400,
  });
};

const stories: readonly Fixture[] = [
  chartFixture('ReferenceLine', renderReferenceLine),
  chartFixture('ReferenceRange', renderReferenceRange),
  chartFixture('VerticalReferenceLine', renderVerticalReferenceLine),
  chartFixture('ConfidenceBand', renderConfidenceBand),
  chartFixture('ErrorBars', renderErrorBars),
  chartFixture('Layering', renderLayering),
];
export default stories;
