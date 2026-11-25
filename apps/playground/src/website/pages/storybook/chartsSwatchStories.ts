// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {ChartSwatch, type ChartSwatchProps, type ChartSwatchVariant} from '@syntrofic/charts';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const colors = ['#3b82f6', '#eb6e00', '#6b1efd', '#0b991f', '#f351c0', '#f5394f'];
const variants: ChartSwatchVariant[] = ['square', 'line'];
const props = {color: colors[0]!, variant: 'square'} satisfies ChartSwatchProps;

export default [
  story('Gallery', () => () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '12px'}},
    variants.map(variant => h('div', {key: variant, style: {display: 'flex', gap: '12px', alignItems: 'center'}},
      colors.map(color => h(ChartSwatch, {key: color, color, variant})),
    )))),
  story('Playground', attrs => () => h(ChartSwatch, {...props, ...attrs} as ChartSwatchProps),
    {props, argOptions: {variant: variants}, fullscreenArgs: ['color']}),
] satisfies readonly Fixture[];
