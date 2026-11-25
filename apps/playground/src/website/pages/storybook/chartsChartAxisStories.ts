// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, ChartAxis, bar, type ChartAxisProps} from '@syntrofic/charts';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const data = [
  {month: 'January', value: 18}, {month: 'February', value: 31},
  {month: 'March', value: 24}, {month: 'April', value: 42},
];
const graphemes = [
  {month: '👨‍👩‍👧‍👦 Family', value: 18}, {month: '👩🏽‍🚀 Space', value: 31},
  {month: '🇯🇵 Japan', value: 24}, {month: 'éclair', value: 42},
];
const positions = ['top', 'right', 'bottom', 'left'] as const;

export default [
  story('Playground', attrs => () => h(Chart, {data, xKey: 'month', series: [bar('value')], height: 300}, {
    axes: () => h(ChartAxis, {position: 'bottom', ...attrs} as ChartAxisProps),
  }), {
    props: {position: 'bottom', tickCount: 5, maxTicks: 0, truncate: 0, animated: true, showAxisLine: true, showTicks: false},
    argOptions: {position: positions},
    fullscreenArgs: ['tickCount', 'maxTicks', 'truncate', 'animated', 'showAxisLine', 'showTicks'],
  }),
  story('AllPositions', () => () => h(Chart, {data, xKey: 'month', series: [bar('value')], height: 300}, {
    axes: () => positions.map(position => h(ChartAxis, {key: position, position, showAxisLine: true, showTicks: true})),
  })),
  story('GraphemeTruncation', attrs => () => h(Chart, {data: graphemes, xKey: 'month', series: [bar('value')], height: 300}, {
    axes: () => h(ChartAxis, {position: 'bottom', truncate: 1, animated: false, ...attrs} as ChartAxisProps),
  }), {
    props: {position: 'bottom', truncate: 1, animated: false}, argOptions: {position: positions},
    fullscreenArgs: ['truncate', 'animated'],
  }),
] satisfies readonly Fixture[];
