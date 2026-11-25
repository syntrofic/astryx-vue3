// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from A11y/Progressbar in Astryx Storybook v0.7.17 (MIT).

import {ProgressBar, type ProgressBarProps} from '@syntrofic/core/ProgressBar';
import type {Fixture} from './storyCatalog';

function story(name: string, props: Partial<ProgressBarProps> = {}): Fixture {
  return {name, view: ProgressBar, props: {style: {width: '320px', maxWidth: '100%'}, label: 'Upload', value: 40, max: 100, ...props}};
}
const stories: readonly Fixture[] = [
  story('ProgressBarDeterminate'),
  story('ProgressBarFormatted', {label: 'Disk', value: 3, max: 5, hasValueLabel: true,
    formatValueLabel: (value, max) => `${value} GB / ${max} GB`}),
  story('ProgressBarComplete', {value: 100}),
  story('ProgressBarLabelHidden', {label: 'Storage used', isLabelHidden: true}),
  story('ProgressBarIndeterminate', {label: 'Loading data', value: 50, hasValueLabel: true, isIndeterminate: true}),
  story('ProgressBarDisabled', {isDisabled: true}),
  story('ProgressBarTargetMarks', {value: 50, marks: [{value: 25, label: 'Q1 target'}, {value: 80, label: 'Goal'}]}),
];

export default stories;
