// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {CircularProgress, type CircularProgressProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const sizes = [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] as const;
const variants = [
  ['accent', 'Accent', 60], ['success', 'Positive', 80], ['warning', 'Warning', 50], ['error', 'Negative', 92],
  ['neutral', 'Neutral', 35],
] as const;
const argOptions = {
  size: sizes.map(([size]) => size), variant: variants.map(([variant]) => variant),
};
const defaults = {value: 0, max: 100, size: 'md', variant: 'accent', isLabelHidden: true,
  hasValueLabel: false, isIndeterminate: false, isDisabled: false,
} as const;
function argsStory(name: string, props: CircularProgressProps) {
  const args = {...defaults, ...props};
  return story(name, attrs => () => h(CircularProgress, {...args, ...attrs}), {
    props: args, argOptions,
    fullscreenArgs: ['value', 'label', 'max', 'isLabelHidden', 'hasValueLabel', 'isIndeterminate', 'isDisabled',
      ...(typeof props.children === 'string' ? ['children'] : [])],
  });
}
function row(name: string, children: () => VNode[]) {
  return story(name, () => () => h('div', {style: {display: 'flex', gap: '24px', alignItems: 'center'}}, children()));
}
export default [
  argsStory('Default', {value: 60, label: 'Progress'}),
  argsStory('WithCenterLabel', {value: 75, label: 'Upload progress', size: 'lg', children: '75%'}),
  row('Sizes', () => sizes.map(([size, label]) => h(CircularProgress, {key: size, size, label, value: 60}))),
  row('SizesWithLabels', () => sizes.map(([size, label], index) => h(CircularProgress, {key: size, size, label, value: 60}, {
    default: () => h(Text, {type: index === 2 ? 'body' : 'supporting',
      style: index < 2 ? {fontSize: index === 0 ? '8px' : '11px'} : undefined,
    }, {default: () => '60%'}),
  }))),
  row('Variants', () => variants.map(([variant, label, value]) => h(CircularProgress, {key: variant, variant, label, value}))),
  argsStory('Empty', {value: 0, label: 'Not started'}),
  argsStory('Full', {value: 100, label: 'Complete', variant: 'success', size: 'lg', children: '100%'}),
  argsStory('WithValueLabel', {value: 75, label: 'Upload progress', size: 'lg', hasValueLabel: true}),
  argsStory('CustomValueFormat', {value: 3, max: 5, label: 'Steps completed', size: 'lg', hasValueLabel: true,
    formatValueLabel: (value, max) => `${value}/${max}`,
  }),
  row('Disabled', () => [
    h(CircularProgress, {value: 30, label: 'Canceled', isDisabled: true}),
    h(CircularProgress, {value: 30, label: 'Canceled with value', size: 'lg', isDisabled: true, hasValueLabel: true}),
    h(CircularProgress, {isIndeterminate: true, label: 'Canceled loading', isDisabled: true}),
  ]),
  argsStory('Indeterminate', {isIndeterminate: true, label: 'Loading...'}),
  row('IndeterminateSizes', () => sizes.map(([size, label]) =>
    h(CircularProgress, {key: size, size, isIndeterminate: true, label: 'Loading ' + label.toLowerCase()}))),
  row('IndeterminateVariants', () => variants.map(([variant, label]) =>
    h(CircularProgress, {key: variant, variant, label, isIndeterminate: true}))),
] satisfies readonly Fixture[];
