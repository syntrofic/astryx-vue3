// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, ref, type VNode} from 'vue';
import {Stack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Chart, ChartAxis, ChartBar, ChartBrush, ChartDot, ChartGrid, ChartReferenceLine, useChartColors} from '@syntrofic/lab';
import {useChartStoryDataset} from './chartStoryDataset';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

interface Car {
  Name: string;
  Horsepower: number;
  Miles_per_Gallon: number;
  Origin: string;
}

function section(label: string, content: VNode) {
  return h(Stack, {direction: 'vertical', gap: 1}, {default: () => [
    h(Text, {type: 'label'}, {default: () => label}), content,
  ]});
}

function axes(vertical = false) {
  return [h(ChartGrid, {horizontal: true, vertical}), h(ChartAxis, {position: 'bottom'}), h(ChartAxis, {position: 'left'})];
}

function carTable(cars: Car[]) {
  const borderBottom = '1px solid var(--color-border)';
  const padding = '4px 8px';
  return h('div', {style: {fontSize: '12px', overflow: 'auto'}}, [
    h('table', {style: {width: '100%', borderCollapse: 'collapse'}}, [
      h('thead', [h('tr', {style: {borderBottom, textAlign: 'left'}},
        ['Name', 'HP', 'MPG', 'Origin'].map(label => h('th', {scope: 'col', style: {padding}}, label)))]),
      h('tbody', cars.slice(0, 10).map((car, index) => h('tr', {key: index, style: {borderBottom}}, [
        car.Name, car.Horsepower, car.Miles_per_Gallon, car.Origin,
      ].map(value => h('td', {style: {padding}}, value))))),
    ]),
  ]);
}

export default [
  story('CoordinatedViews', () => {
    const colors = useChartColors();
    const {rows, pending, failed} = useChartStoryDataset<Car>('cars.json');
    const interval = ref<[number, number] | null>(null);
    const allCars = computed(() => rows.value.filter(row =>
      row.Horsepower != null && row.Miles_per_Gallon != null && row.Origin != null,
    ));
    const scatter = computed(() => allCars.value.map(car => ({hp: car.Horsepower, mpg: car.Miles_per_Gallon})));
    const filtered = computed(() => {
      const range = interval.value;
      return range ? allCars.value.filter(car => car.Horsepower >= range[0] && car.Horsepower <= range[1]) : allCars.value;
    });
    const averages = computed(() => {
      const byOrigin = new Map<string, {sum: number; count: number}>();
      for (const car of filtered.value) {
        const group = byOrigin.get(car.Origin) ?? {sum: 0, count: 0};
        group.count++;
        group.sum += car.Miles_per_Gallon;
        byOrigin.set(car.Origin, group);
      }
      return Array.from(byOrigin, ([origin, {sum, count}]) => ({
        origin, avgMpg: Math.round(sum / count * 10) / 10,
      })).sort((a, b) => b.avgMpg - a.avgMpg);
    });

    return () => {
      if (pending.value || failed.value) return h(Text, {
        type: 'supporting', role: failed.value ? 'alert' : 'status',
      }, {default: () => failed.value ? 'Unable to load the chart data.' : 'Loading…'});
      const [points, bars] = colors.categorical(3);
      const range = interval.value;
      const summary = range ? `Showing ${filtered.value.length} cars with ${range.map(Math.round).join('–')} HP.`
        : `Showing all ${allCars.value.length} cars.`;
      return h(Stack, {direction: 'vertical', gap: 6}, {default: () => [
        h(Heading, {level: 3}, {default: () => 'Coordinated Views'}),
        h(Text, {type: 'supporting', color: 'secondary'},
          {default: () => 'Brush on the scatter to filter the bar chart and table below. ' + summary}),
        section('Horsepower vs MPG', h(Chart, {data: scatter.value, xKey: 'hp', yKeys: ['mpg'], yBaseline: 'data', height: 280},
          {default: () => [
            ...axes(true),
            h(ChartDot, {dataKey: 'mpg', color: points!, radius: 3}),
            h(ChartBrush, {onBrush: value => { interval.value = value.x; }, onClear: () => { interval.value = null; }}),
            ...(range?.map(x => h(ChartReferenceLine, {x, color: points, strokeDasharray: 'none'})) ?? []),
          ]})),
        section('Average MPG by Origin (filtered)', h(Chart, {data: averages.value, xKey: 'origin', yKeys: ['avgMpg'], height: 200},
          {default: () => [...axes(), h(ChartBar, {dataKey: 'avgMpg', color: bars!})]})),
        section('Top 10 cars (filtered)', carTable(filtered.value)),
      ]});
    };
  }),
] satisfies readonly Fixture[];
