// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, ChartAxis, ChartGrid, bar, line, type ChartGridProps} from '@syntrofic/charts';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const monthly = [
  {month: 'January', value: 18}, {month: 'February', value: 31},
  {month: 'March', value: 24}, {month: 'April', value: 42},
];
const hourly = [
  {label: '0 h', hour: 0, requests: 120}, {label: '4 h', hour: 4, requests: 80},
  {label: '8 h', hour: 8, requests: 260}, {label: '12 h', hour: 12, requests: 410},
  {label: '16 h', hour: 16, requests: 380}, {label: '20 h', hour: 20, requests: 300},
  {label: '24 h', hour: 24, requests: 150},
];
const axes = () => [h(ChartAxis, {position: 'bottom'}), h(ChartAxis, {position: 'left'})];
const props = {horizontal: true, vertical: false, tickCount: 5};
const continuousProps = {...props, horizontal: false, vertical: true};
const fullscreenArgs = ['horizontal', 'vertical', 'tickCount'];

export default [
  story('Playground', attrs => () => h(Chart, {
    data: monthly, xKey: 'month', series: [bar('value')], title: 'Monthly value', height: 300,
  }, {axes, grid: () => h(ChartGrid, {...props, ...attrs} as ChartGridProps)}), {props, fullscreenArgs}),
  story('CategoricalX', () => () => h(Chart, {
    data: hourly, xKey: 'label', series: [bar('requests', {label: 'Requests per minute'})],
    title: 'Categorical x: grid on band centers', height: 300,
  }, {axes, grid: () => h(ChartGrid, {horizontal: false, vertical: true, tickCount: 5})})),
  story('ContinuousX', attrs => () => h(Chart, {
    data: hourly, xKey: 'hour', series: [line('requests', {dots: true, label: 'Requests per minute'})],
    title: 'Continuous x: grid on d3 ticks', height: 300,
  }, {axes, grid: () => h(ChartGrid, {...continuousProps, ...attrs} as ChartGridProps)}),
  {props: continuousProps, fullscreenArgs}),
] satisfies readonly Fixture[];
