// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, ref, type VNode} from 'vue';
import {Stack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {
  Chart, ChartAxis, ChartBar, ChartBrush, ChartDot, ChartGrid, ChartLine, ChartReferenceLine,
  ChartSelect, ChartTooltip, ChartZoom, useChartColors, type ChartProps,
} from '@syntrofic/lab';
import {useChartStoryDataset} from './chartStoryDataset';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const monthlyData = [
  {month: 'Jan', revenue: 4200, expenses: 2800}, {month: 'Feb', revenue: 3800, expenses: 2600},
  {month: 'Mar', revenue: 5100, expenses: 3200}, {month: 'Apr', revenue: 4600, expenses: 2900},
  {month: 'May', revenue: 5400, expenses: 3100}, {month: 'Jun', revenue: 6200, expenses: 3400},
  {month: 'Jul', revenue: 5800, expenses: 3300}, {month: 'Aug', revenue: 5500, expenses: 3000},
  {month: 'Sep', revenue: 4900, expenses: 2700}, {month: 'Oct', revenue: 5200, expenses: 3100},
  {month: 'Nov', revenue: 5700, expenses: 3200}, {month: 'Dec', revenue: 6800, expenses: 3600},
];
type Car = {Horsepower: number; Miles_per_Gallon: number};

function plot(title: string, props: ChartProps, marks: () => VNode[], description?: string) {
  return h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
    h(Heading, {level: 3}, {default: () => title}),
    description ? h(Text, {type: 'supporting', color: 'secondary'}, {default: () => description}) : null,
    h(Chart, props, {default: () => [
      h(ChartGrid, {horizontal: true, vertical: props.xKey === 'hp'}),
      h(ChartAxis, {position: 'bottom'}),
      h(ChartAxis, {position: 'left'}),
      ...marks(),
    ]}),
  ]});
}

function monthlyBrush(name: string, line = false) {
  const title = line ? '1D Brush — Line Chart' : '1D Brush — Bar Chart';
  return story(name, () => {
    const selected = ref<string | null>(null);
    const colors = useChartColors();
    const keys = line ? ['revenue', 'expenses'] : ['revenue'];
    return () => plot(title, {data: monthlyData, xKey: 'month', yKeys: keys, height: 300}, () => {
      const palette = colors.categorical(keys.length);
      const marks = line ? keys.map((dataKey, index) => h(ChartLine, {dataKey, color: palette[index]!, dots: true}))
        : [h(ChartBar, {dataKey: 'revenue', color: palette[0]!})];
      return [...marks, h(ChartBrush, {
        onBrush: (_range, points) => { selected.value = points.length + ' months selected'; },
        onClear: () => { selected.value = null; },
      })];
    }, 'Drag to select a range. ' + (selected.value ?? 'Click to clear.'));
  });
}

function scatter(
  name: string, title: string,
  interaction: () => {layer: () => VNode; description?: () => string; domains?: () => Partial<ChartProps>},
) {
  return story(name, () => {
    const colors = useChartColors();
    const {rows, pending, failed} = useChartStoryDataset<Car>('cars.json');
    const data = computed(() => rows.value.filter(row => row.Horsepower != null && row.Miles_per_Gallon != null)
      .map(row => ({hp: row.Horsepower, mpg: row.Miles_per_Gallon})));
    const {layer, description, domains} = interaction();
    return () => {
      if (pending.value || failed.value) return h(Text, {
        type: 'supporting', role: failed.value ? 'alert' : 'status',
      }, {default: () => failed.value ? 'Unable to load the chart data.' : 'Loading…'});
      return plot(title, {
        data: data.value, xKey: 'hp', yKeys: ['mpg'], yBaseline: 'data', height: 350, ...domains?.(),
      }, () => [
        h(ChartDot, {dataKey: 'mpg', color: colors.categorical(1)[0]!, radius: 3}), layer(),
      ], description?.());
    };
  });
}

export default [
  monthlyBrush('BrushBars'),
  monthlyBrush('BrushLine', true),
  scatter('Brush2D', '2D Brush — Scatter Plot', () => {
    const count = ref<number | null>(null);
    return {
      layer: () => h(ChartBrush, {
        mode: 'xy',
        onBrush: (_range, points) => { count.value = points.length; },
        onClear: () => { count.value = null; },
      }),
      description: () => 'Drag a rectangle to select. ' + (count.value == null ? 'Click to clear.' : count.value + ' points selected.'),
    };
  }),
  scatter('Crosshair', 'Crosshair', () => ({
    layer: () => h(ChartTooltip, {
      crosshair: 'xy', crosshairLabels: true,
      xFormat: value => Math.round(Number(value)) + ' hp',
      yFormat: value => Math.round(value) + ' mpg',
    }),
  })),
  scatter('ZoomPan', 'Zoom & Pan', () => {
    const xDomain = ref<[number, number]>([40, 230]);
    const yDomain = ref<[number, number]>([8, 47]);
    return {
      layer: () => h(ChartZoom, {
        onXDomainChange: value => { xDomain.value = value; },
        onYDomainChange: value => { yDomain.value = value; },
      }),
      domains: () => ({xDomain: xDomain.value, yDomain: yDomain.value}),
      description: () => 'Scroll to zoom, drag to pan. x: [' + xDomain.value.map(Math.round).join(', ') + ']',
    };
  }),
  scatter('ClickSelect', 'Click to Select', () => {
    const selected = ref<number[]>([]);
    return {
      layer: () => h(ChartSelect, {selected: selected.value, onSelectionChange: value => { selected.value = value; }}),
      description: () => 'Click a point. Shift-click for multi. ' + selected.value.length + ' selected.',
    };
  }),
  story('ReferenceLines', () => {
    const colors = useChartColors();
    return () => plot('Reference Lines', {data: monthlyData, xKey: 'month', yKeys: ['revenue'], height: 300}, () => [
      h(ChartBar, {dataKey: 'revenue', color: colors.categorical(1)[0]!}),
      h(ChartReferenceLine, {y: 5000, label: 'Target', color: colors.semantic.positive}),
      h(ChartReferenceLine, {y: 4700, label: 'Average', color: colors.semantic.neutral}),
    ]);
  }),
] satisfies readonly Fixture[];
