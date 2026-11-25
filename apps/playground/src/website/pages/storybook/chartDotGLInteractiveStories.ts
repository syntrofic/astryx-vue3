// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/ChartDotGLInteractive in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h} from 'vue';
import {Heading, Text, VStack} from '@syntrofic/core';
import {Chart, ChartAxis, ChartDotGLInteractive, ChartGrid, useChartColors} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

const scatterData = Array.from({length: 5000}, () => ({
  x: Math.random() * 100,
  y: Math.random() * 100,
}));
const bigScatter = Array.from({length: 50000}, (_, i) => ({
  x: Math.random() * 1000,
  y: Math.sin(i * 0.001) * 40 + Math.random() * 60,
}));

function detail(point: Record<string, unknown>, index: number) {
  return h('div', {style: {fontSize: '12px'}}, [
    h('div', {style: {fontWeight: 600}}, `#${index.toLocaleString()}`),
    h('div', `x: ${Number(point.x).toFixed(1)}`),
    h('div', `y: ${Number(point.y).toFixed(1)}`),
  ]);
}
function story(name: string, large: boolean): Fixture {
  return {name, view: defineComponent({
    name,
    setup() {
      const colors = useChartColors();
      return () => h(VStack, {gap: 4}, {default: () => [
        h(Heading, {level: 3}, {default: () => `GPU Color-Picking — ${large ? '50,000' : '5,000'} points`}),
        h(Text, {type: 'supporting', color: 'secondary'}, {default: () => 'Hover any point. O(1) via readPixels.'}),
        h(Chart, {data: large ? bigScatter : scatterData, xKey: 'x', yKeys: ['y'], height: 400}, {default: () => [
          h(ChartGrid, {horizontal: true, vertical: !large}),
          h(ChartAxis, {position: 'bottom'}),
          h(ChartAxis, {position: 'left'}),
          h(ChartDotGLInteractive, {dataKey: 'y', color: colors.categorical(large ? 2 : 1)[large ? 1 : 0]!,
            size: large ? 3 : 6, opacity: large ? 0.4 : 0.6, renderTooltip: large ? detail : undefined}),
        ]}),
      ]});
    },
  })};
}
const stories: readonly Fixture[] = [story('GPUPicking5k', false), story('GPUPicking50k', true)];
export default stories;
