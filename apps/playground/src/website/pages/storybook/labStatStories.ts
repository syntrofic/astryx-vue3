// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/Stat in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, type VNode} from 'vue';
import {Card, Grid, HStack, VStack} from '@syntrofic/core';
import {Stat, type StatProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

function story(name: string, render: () => VNode): Fixture {
  return {name, layout: 'centered', view: defineComponent({
    name: `LabStat${name}`,
    setup: () => () => h('div', {style: {width: '760px', maxWidth: '100%'}}, [render()]),
  })};
}
const showcase: readonly StatProps[] = [
  {label: 'Total revenue', value: '$1.28M', delta: {value: '+12.4%', direction: 'up'}, description: 'vs. previous 30 days'},
  {label: 'Error rate', value: '0.42%', delta: {value: '-0.08%', direction: 'down', sentiment: 'positive'}, description: 'vs. previous 30 days'},
  {label: 'Active users', value: '18,204', delta: {value: '0.0%', direction: 'flat'}, description: 'vs. previous 30 days'},
];
const stories: readonly Fixture[] = [
  story('Showcase', () => h(Grid, {columns: {minWidth: 160, repeat: 'fit'}, gap: 6}, {
    default: () => showcase.map(props => h(Card, {key: props.label}, {default: () => h(Stat, props)})),
  })),
  story('Sizes', () => h(HStack, {gap: 8, vAlign: 'end'}, {
    default: () => (['sm', 'md', 'lg'] as const).map(size =>
      h(Stat, {key: size, label: 'Deploys', value: '128', size, delta: {value: '+6', direction: 'up'}})),
  })),
  story('WithMedia', () => h(Card, null, {
    default: () => h(VStack, {gap: 4}, {
      default: () => h(Stat, {label: 'Conversion', value: '7.8%', delta: {value: '+0.9%', direction: 'up'}, description: 'checkout completion'}, {
        media: () => h('svg', {viewBox: '0 0 160 36', role: 'img', 'aria-label': 'Rising trend'}, [
          h('polyline', {points: '0,28 24,26 48,30 72,18 96,20 120,10 160,8', fill: 'none', stroke: 'var(--color-accent)',
            'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}),
        ]),
      }),
    }),
  })),
];
export default stories;
