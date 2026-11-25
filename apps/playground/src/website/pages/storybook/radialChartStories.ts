// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {Stack} from '@syntrofic/core/Stack';
import {Heading} from '@syntrofic/core/Text';
import {ChartLegend, RadialArea, RadialAxis, RadialChart, RadialGrid, RadialSlice, useChartColors} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const axes = ['speed', 'handling', 'comfort', 'safety', 'efficiency'];
const spiderData = [
  {model: 'Model A', speed: 85, handling: 70, comfort: 90, safety: 95, efficiency: 60},
  {model: 'Model B', speed: 70, handling: 95, comfort: 60, safety: 80, efficiency: 85},
  {model: 'Model C', speed: 95, handling: 60, comfort: 75, safety: 70, efficiency: 90},
];
const pieData = [
  {region: 'North America', revenue: 42}, {region: 'Europe', revenue: 28},
  {region: 'Asia Pacific', revenue: 18}, {region: 'Latin America', revenue: 8}, {region: 'Africa', revenue: 4},
];

function panel(title: string, chart: () => VNode) {
  return h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
    h(Heading, {level: 3}, {default: () => title}), chart(),
  ]});
}

function spider(name: string, title: string, innerRadius = 0) {
  return story(name, () => {
    const colors = useChartColors();
    const filled = innerRadius === 0;
    const models = filled ? spiderData : spiderData.slice(0, 2);
    return () => panel(title, () => {
      const palette = colors.categorical(models.length);
      return h(RadialChart, {data: spiderData, axes, height: 400, innerRadius}, {default: () => [
        h(RadialGrid, {rings: filled ? 5 : 4}),
        ...models.map(({model}, index) => h(RadialArea, {dataKey: model, color: palette[index]!, dots: true})),
        h(RadialAxis),
        filled ? h(ChartLegend, {items: models.map(({model}, index) => ({label: model, color: palette[index]!}))}) : null,
      ]});
    });
  });
}

function pie(name: string, title: string, innerRadius = 0) {
  return story(name, () => {
    const colors = useChartColors();
    return () => panel(title, () => {
      const palette = colors.categorical(pieData.length);
      return h(RadialChart, {data: pieData, valueKey: 'revenue', labelKey: 'region', innerRadius, height: 400}, {default: () => [
        h(RadialSlice, {colors: palette}),
        h(ChartLegend, {items: pieData.map(({region}, index) => ({label: region, color: palette[index]!}))}),
      ]});
    });
  });
}

export default [
  spider('SpiderChart', 'Spider Chart'),
  pie('PieChart', 'Pie Chart'),
  pie('DonutChart', 'Donut Chart', 0.55),
  spider('SpiderDonut', 'Spider with Inner Radius', 0.2),
] satisfies readonly Fixture[];
