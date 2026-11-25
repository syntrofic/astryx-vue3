// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Stack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Chart, ChartAxis, ChartHeatmapGL, ChartLegend, useChartColors, type SequentialHue} from '@syntrofic/lab';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hours = ['6am', '8am', '10am', '12pm', '2pm', '4pm', '6pm', '8pm', '10pm'];
const activity = days.flatMap((day, row) => hours.map((hour, column) => ({
  hour, day, activity: Math.round(Math.sin((row + column) * 0.5) * 30 + 50 + Math.random() * 20),
})));
const large = Array.from({length: 50}, (_, row) => Array.from({length: 50}, (_, col) => ({
  row: String(row), col: String(col), value: Math.round(Math.sin(row * 0.2) * Math.cos(col * 0.15) * 50 + 50),
}))).flat();
const ramps: SequentialHue[] = ['blue', 'shamrock', 'orange', 'purple', 'red'];

function activityChart(gradient: string[], height: number, label?: string) {
  return h(Chart, {data: activity, xKey: 'hour', yKeys: ['activity'], height}, {default: () => [
    h(ChartAxis, {position: 'bottom'}),
    h(ChartHeatmapGL, {xKey: 'hour', yKey: 'day', valueKey: 'activity', colorRange: gradient}),
    label ? h(ChartLegend, {gradient, domain: [0, 100], label}) : null,
  ]});
}

export default [
  story('ActivityGrid', () => {
    const colors = useChartColors();
    return () => h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
      h(Heading, {level: 3}, {default: () => 'Heatmap — Activity by Day x Hour'}),
      activityChart(colors.sequential.blue(5), 280, 'Activity'),
    ]});
  }),
  story('ColorRamps', () => {
    const colors = useChartColors();
    return () => h(Stack, {direction: 'vertical', gap: 6}, {default: () => [
      h(Heading, {level: 3}, {default: () => 'Heatmap Color Ramps'}),
      ...ramps.map(hue => h(Stack, {key: hue, direction: 'vertical', gap: 1}, {default: () => [
        h(Text, {type: 'label'}, {default: () => `sequential.${hue}(5)`}),
        activityChart(colors.sequential[hue](5), 200),
      ]})),
    ]});
  }),
  story('LargeGrid', () => {
    const colors = useChartColors();
    return () => {
      const gradient = colors.sequential.red(5);
      return h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
        h(Heading, {level: 3}, {default: () => 'Heatmap — 50x50 Grid'}),
        h(Chart, {data: large, xKey: 'col', yKeys: ['value'], height: 400}, {default: () => [
          h(ChartHeatmapGL, {xKey: 'col', yKey: 'row', valueKey: 'value', colorRange: gradient, cellGap: 0}),
          h(ChartLegend, {gradient, domain: [0, 100], label: 'Intensity'}),
        ]}),
      ]});
    };
  }),
] satisfies readonly Fixture[];
