// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, type VNode} from 'vue';
import {Stack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {
  Chart, ChartArea, ChartAxis, ChartBar, ChartDot, ChartDotGL, ChartGrid, ChartHeatmapGL, ChartLegend, ChartLine,
  ChartTooltip, useChartColors, type ChartProps,
} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';
import {useChartStoryDataset} from './chartStoryDataset';

type Barley = {yield: number; variety: string; year: number; site: string};
type Stock = {symbol: string; date: string; price: number};
type Car = {Horsepower: number; Miles_per_Gallon: number};
type Weather = {date: string; temp_min: number; temp_max: number};
type Flight = {delay: number; distance: number};
type Gapminder = {country: string; year: number; life_expect: number};
const heatmapCountries = new Set(['United States', 'China', 'India', 'Brazil', 'Japan', 'Germany', 'Nigeria', 'Russia']);

function plot<Row>(
  name: string, file: string, prepare: (rows: Row[]) => Record<string, unknown>[],
  props: Omit<ChartProps, 'data'>, marks: (colors: string[]) => VNode[], vertical = false,
): Fixture {
  return story(name, () => {
    const colors = useChartColors();
    const {rows, pending, failed} = useChartStoryDataset<Row>(file);
    const data = computed(() => prepare(rows.value));
    return () => {
      if (pending.value || failed.value) return h(Text, {
        type: 'supporting', role: failed.value ? 'alert' : 'status',
      }, {default: () => failed.value ? 'Unable to load the chart data.' : 'Loading…'});
      return h(Chart, {...props, data: data.value}, {default: () => [
        h(ChartGrid, {horizontal: true, vertical}),
        h(ChartAxis, {position: 'bottom'}),
        h(ChartAxis, {position: 'left'}),
        ...marks(colors.categorical(props.yKeys.length)),
      ]});
    };
  });
}

function barleyYield(rows: Barley[]) {
  const byVariety = new Map<string, {sum: number; count: number}>();
  for (const {variety, yield: amount} of rows) {
    const bucket = byVariety.get(variety) ?? {sum: 0, count: 0};
    bucket.sum += amount;
    bucket.count++;
    byVariety.set(variety, bucket);
  }
  return Array.from(byVariety, ([variety, {sum, count}]) =>
    ({variety, avgYield: Math.round(sum / count * 10) / 10}))
    .sort((a, b) => b.avgYield - a.avgYield).slice(0, 10);
}

function stockPrices(rows: Stock[]) {
  const dates = new Map<string, Record<string, unknown>>();
  for (const {date, symbol, price} of rows) {
    if (symbol !== 'AAPL' && symbol !== 'GOOG') continue;
    const row = dates.get(date) ?? {date};
    row[symbol] = price;
    dates.set(date, row);
  }
  return [...dates.values()].filter(row => row.AAPL != null && row.GOOG != null).slice(-12);
}

function monthlyTemperatures(rows: Weather[]) {
  const months = new Map<string, {max: number; min: number; count: number}>();
  for (const row of rows) {
    const month = String(row.date).slice(0, 7);
    const totals = months.get(month) ?? {max: 0, min: 0, count: 0};
    totals.max += row.temp_max;
    totals.min += row.temp_min;
    totals.count++;
    months.set(month, totals);
  }
  return Array.from(months, ([month, {max, min, count}]) => ({
    month,
    avgMax: Math.round(max / count * 10) / 10,
    avgMin: Math.round(min / count * 10) / 10,
    avgMid: Math.round((max + min) / (2 * count) * 10) / 10,
  })).sort((a, b) => a.month.localeCompare(b.month)).slice(-24);
}

export default [
  plot('BarChart', 'barley.json', barleyYield, {xKey: 'variety', yKeys: ['avgYield'], height: 300}, colors => [
    h(ChartBar, {dataKey: 'avgYield', color: colors[0]!}), h(ChartTooltip),
  ]),
  plot('LineChart', 'stocks.csv', stockPrices, {xKey: 'date', yKeys: ['AAPL', 'GOOG'], yBaseline: 'data', height: 300}, colors => [
    h(ChartLine, {dataKey: 'AAPL', color: colors[0]!, dots: true}),
    h(ChartLine, {dataKey: 'GOOG', color: colors[1]!, dots: true}),
    h(ChartLegend, {items: [{label: 'AAPL', color: colors[0]!}, {label: 'GOOG', color: colors[1]!}]}),
    h(ChartTooltip),
  ]),
  plot('ScatterPlot', 'cars.json', (rows: Car[]) => rows
    .filter(row => row.Horsepower != null && row.Miles_per_Gallon != null)
    .map(row => ({hp: row.Horsepower, mpg: row.Miles_per_Gallon})),
  {xKey: 'hp', yKeys: ['mpg'], yBaseline: 'data', height: 350}, colors => [
    h(ChartDot, {dataKey: 'mpg', color: colors[0]!, radius: 3}),
    h(ChartTooltip, {crosshair: 'xy'}),
  ], true),
  story('WebGLScatter', () => {
    const colors = useChartColors();
    const {rows, pending, failed} = useChartStoryDataset<Flight>('flights-10k.json');
    const data = computed(() => rows.value
      .filter(row => row.delay != null && row.distance != null)
      .map(({distance, delay}) => ({distance, delay})));
    return () => {
      if (pending.value || failed.value) return h(Text, {
        type: 'supporting', role: failed.value ? 'alert' : 'status',
      }, {default: () => failed.value ? 'Unable to load the chart data.' : 'Loading 10k flights…'});
      return h(Stack, {direction: 'vertical', gap: 2}, {default: () => [
        h(Text, {type: 'supporting', color: 'secondary'}, {default: () => data.value.length.toLocaleString() + ' flights'}),
        h(Chart, {data: data.value, xKey: 'distance', yKeys: ['delay'], yBaseline: 'zero', height: 400},
          {default: () => [
            h(ChartGrid, {horizontal: true}),
            h(ChartAxis, {position: 'bottom'}),
            h(ChartAxis, {position: 'left'}),
            h(ChartDotGL, {dataKey: 'delay', color: colors.categorical(1)[0]!, size: 3, opacity: 0.3}),
          ]}),
      ]});
    };
  }),
  plot('ConfidenceBand', 'seattle-weather.csv', monthlyTemperatures,
    {xKey: 'month', yKeys: ['avgMax', 'avgMin'], yBaseline: 'data', height: 300}, colors => [
      h(ChartArea, {yUpper: 'avgMax', yLower: 'avgMin', color: colors[0]!, opacity: 0.15}),
      h(ChartLine, {dataKey: 'avgMid', color: colors[0]!, dots: true}),
      h(ChartTooltip),
    ]),
  story('Heatmap', () => {
    const colors = useChartColors();
    const {rows, pending, failed} = useChartStoryDataset<Gapminder>('gapminder.json');
    const data = computed(() => rows.value
      .filter(row => heatmapCountries.has(row.country) && row.year >= 1960 && row.year % 10 === 0)
      .map(row => ({country: row.country, year: String(row.year), lifeExp: Math.round(row.life_expect)})));
    return () => {
      if (pending.value || failed.value) return h(Text, {
        type: 'supporting', role: failed.value ? 'alert' : 'status',
      }, {default: () => failed.value ? 'Unable to load the chart data.' : 'Loading…'});
      const gradient = colors.sequential.blue(5);
      return h(Chart, {data: data.value, xKey: 'year', yKeys: ['lifeExp'], height: 300}, {default: () => [
        h(ChartAxis, {position: 'bottom'}),
        h(ChartHeatmapGL, {xKey: 'year', yKey: 'country', valueKey: 'lifeExp', colorRange: gradient}),
        h(ChartLegend, {gradient, domain: [30, 85], label: 'Life Expectancy'}),
      ]});
    };
  }),
] satisfies readonly Fixture[];
