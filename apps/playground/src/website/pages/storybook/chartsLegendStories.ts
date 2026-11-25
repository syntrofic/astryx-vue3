// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {ChartLegend, type ChartLegendProps} from '@syntrofic/charts';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const items = [
  {label: 'Revenue', color: '#3b82f6', type: 'bar'},
  {label: 'Costs', color: '#ef4444', type: 'bar'},
  {label: 'Trend', color: '#f59e0b', type: 'line'},
];
const props = {position: 'bottom', alignment: 'start'} satisfies ChartLegendProps;
export default [
  story('Default', attrs => () => h(ChartLegend, {...props, ...attrs, items} as ChartLegendProps), {
    props, argOptions: {position: ['top', 'bottom', 'start', 'end'], alignment: ['start', 'center', 'end']},
  }),
] satisfies readonly Fixture[];
