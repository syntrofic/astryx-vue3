// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {
  Chart, ChartAxis, ChartGrid, area, band, bar, dot, line, referenceLine, useChartColors,
  type LegendAlignment, type LegendPosition, type SeriesDef, type YBaseline,
} from '@syntrofic/charts';
import {monthlyData} from './chartsStoryData';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const markOptions = ['bar', 'line', 'area', 'dot'] as const;
type Mark = typeof markOptions[number];
interface Args {
  dataState: 'default' | 'empty' | 'large';
  titleState: 'default' | 'none' | 'long';
  revenueMark: Mark;
  trendMark: Mark;
  seriesLayout: 'grouped' | 'stacked';
  curve: 'linear' | 'monotone' | 'natural' | 'step';
  lineDots: boolean;
  hasTooltip: boolean;
  hoverIndicator: boolean;
  showHoverDots: boolean;
  targetLine: boolean;
  targetRange: boolean;
  trendBand: boolean;
  horizontalGrid: boolean;
  verticalGrid: boolean;
  bottomAxisLine: boolean;
  leftAxisLine: boolean;
  showTicks: boolean;
  yBaseline: YBaseline;
  fixedYDomain: boolean;
  yDomainMin: number;
  yDomainMax: number;
  legendPosition: LegendPosition | 'off';
  legendAlignment: LegendAlignment;
  height: number;
}
const defaults: Args = {
  dataState: 'default', titleState: 'default', revenueMark: 'bar', trendMark: 'line', seriesLayout: 'grouped',
  curve: 'monotone', lineDots: false, hasTooltip: true, hoverIndicator: true, showHoverDots: true,
  targetLine: false, targetRange: false, trendBand: false, horizontalGrid: true, verticalGrid: false,
  bottomAxisLine: true, leftAxisLine: false, showTicks: false, yBaseline: 'auto', fixedYDomain: false,
  yDomainMin: 0, yDomainMax: 100, legendPosition: 'bottom', legendAlignment: 'start', height: 300,
};
const longData = Array.from({length: 51}, (_, index) => ({
  month: 'Period ' + (index + 1), revenue: 40 + index % 8 * 6, trend: 42 + index * 0.75,
}));
const longTitle = 'Monthly revenue across every regional sales program and reporting period';
const longSubtitle = 'A deliberately expanded description that verifies the chart heading wraps without hiding the plot or creating horizontal scrolling.';

function makeMark(dataKey: string, label: string, mark: Mark, color: string, args: Args): SeriesDef {
  const stacked = args.seriesLayout === 'stacked';
  switch (mark) {
    case 'bar': return bar(dataKey, stacked ? {color, label, stack: 'bars'} : {color, label, group: 'comparison'});
    case 'line': return line(dataKey, {color, label, curve: args.curve, dots: args.lineDots});
    case 'area': return area(dataKey, {color, label, curve: args.curve, stack: stacked ? 'areas' : undefined});
    case 'dot': return dot(dataKey, {color, label});
  }
}

export default [
  story('Playground', attrs => {
    const colors = useChartColors();
    return () => {
      const args = {...defaults, ...attrs} as Args;
      const [revenueColor, trendColor] = colors.categorical(2);
      const rows = args.dataState === 'empty' ? [] : args.dataState === 'large' ? longData : monthlyData;
      const data = args.trendBand ? rows.map(row => ({...row, trendUpper: row.trend + 6, trendLower: row.trend - 6})) : rows;
      const marks = [
        makeMark('revenue', 'Revenue', args.revenueMark, revenueColor!, args),
        makeMark('trend', 'Trend', args.trendMark, trendColor!, args),
      ];
      const series = marks.filter(mark => mark.type === 'bar');
      if (args.targetRange) series.push(referenceLine({
        y: 40, y2: 50, label: 'Acceptable', color: 'var(--color-data-gray-3)', bandOpacity: 0.15,
      }));
      if (args.trendBand) series.push(band({upper: 'trendUpper', lower: 'trendLower', color: trendColor, opacity: 0.2}));
      if (args.targetLine) series.push(referenceLine({y: 60, label: 'Target', color: 'var(--color-data-gray-4)'}));
      series.push(...marks.filter(mark => mark.type !== 'bar'));

      return h(Chart, {
        data, series, xKey: 'month', height: args.height, yBaseline: args.yBaseline,
        yDomain: args.fixedYDomain ? [args.yDomainMin, args.yDomainMax] : undefined,
        title: args.titleState === 'none' ? undefined : args.titleState === 'long' ? longTitle : 'Monthly revenue',
        subtitle: args.titleState === 'long' ? longSubtitle : undefined,
        legend: args.legendPosition === 'off' ? false : {position: args.legendPosition, alignment: args.legendAlignment},
        tooltip: args.hasTooltip && {hoverIndicator: args.hoverIndicator, showHoverDots: args.showHoverDots},
      }, {
        grid: () => h(ChartGrid, {horizontal: args.horizontalGrid, vertical: args.verticalGrid}),
        axes: () => [
          h(ChartAxis, {position: 'bottom', showAxisLine: args.bottomAxisLine, showTicks: args.showTicks}),
          h(ChartAxis, {position: 'left', showAxisLine: args.leftAxisLine, showTicks: args.showTicks}),
        ],
      });
    };
  }, {
    props: {...defaults},
    fullscreenArgs: Object.keys(defaults),
    argOptions: {
      dataState: ['default', 'empty', 'large'], titleState: ['default', 'none', 'long'],
      revenueMark: markOptions, trendMark: markOptions, seriesLayout: ['grouped', 'stacked'],
      curve: ['linear', 'monotone', 'natural', 'step'], yBaseline: ['auto', 'zero', 'data'],
      legendPosition: ['off', 'top', 'bottom', 'start', 'end'], legendAlignment: ['start', 'center', 'end'],
    },
  }),
] satisfies readonly Fixture[];
