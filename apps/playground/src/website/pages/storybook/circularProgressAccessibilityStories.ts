// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {CircularProgress, type CircularProgressProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

function state(name: string, props: Partial<CircularProgressProps> = {}, link?: string) {
  return story(name, () => () => h('div', {style: {padding: '24px'}}, [
    h(CircularProgress, {label: 'Upload', value: 40, max: 100, ...props}, link
      ? {default: () => h('a', {href: '#upload-details'}, link)}
      : undefined),
  ]));
}

export default [
  state('CircularProgressDeterminate'),
  state('CircularProgressFormatted', {label: 'Steps', value: 3, max: 10, hasValueLabel: true, formatValueLabel: (value, max) => `${value} of ${max}`}),
  state('CircularProgressLabelVisible', {label: 'Storage used', isLabelHidden: false}),
  state('CircularProgressIndeterminate', {label: 'Loading data', value: 50, isIndeterminate: true, hasValueLabel: true}),
  state('CircularProgressCenterContent', {value: 75, isDisabled: true}, 'Upload details'),
] satisfies readonly Fixture[];
