// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {Stack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Chart, ChartAxis, ChartDot, ChartDotGL, ChartGrid, useChartColors} from '@syntrofic/lab';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const small = Array.from({length: 30}, (_, x) => ({x, y: Math.sin(x * 0.3) * 40 + 50 + Math.random() * 20}));
const large = Array.from({length: 5000}, () => ({x: Math.random() * 100, y: Math.random() * 100}));

function plot(data: typeof small, height: number, mark: VNode, vertical = false) {
  return h(Chart, {data, xKey: 'x', yKeys: ['y'], height}, {default: () => [
    h(ChartGrid, {horizontal: true, vertical}),
    h(ChartAxis, {position: 'bottom'}),
    h(ChartAxis, {position: 'left'}),
    mark,
  ]});
}

function column(label: string, mark: VNode) {
  return h(Stack, {
    direction: 'vertical', gap: 1, style: {flex: '1 1 0', minWidth: 0},
  }, {default: () => [h(Text, {type: 'label'}, {default: () => label}), plot(small, 250, mark)]});
}

export default [
  story('SVGvsWebGL', () => {
    const colors = useChartColors();
    return () => {
      const color = colors.categorical(2)[0]!;
      return h(Stack, {direction: 'vertical', gap: 6}, {default: () => [
        h(Heading, {level: 3}, {default: () => 'SVG vs WebGL'}),
        h(Stack, {direction: 'horizontal', gap: 6}, {default: () => [
          column('SVG (ChartDot)', h(ChartDot, {dataKey: 'y', color, radius: 4})),
          column('WebGL (ChartDotGL)', h(ChartDotGL, {dataKey: 'y', color, size: 8})),
        ]}),
      ]});
    };
  }),
  story('LargeDataset', () => {
    const colors = useChartColors();
    return () => h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
      h(Heading, {level: 3}, {default: () => 'WebGL — 5,000 points'}),
      plot(large, 400, h(ChartDotGL, {dataKey: 'y', color: colors.categorical(1)[0]!, size: 4, opacity: 0.5}), true),
    ]});
  }),
] satisfies readonly Fixture[];
