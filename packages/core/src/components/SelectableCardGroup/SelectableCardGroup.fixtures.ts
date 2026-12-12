// Copyright (c) Meta Platforms, Inc. and affiliates.
const members = ['basic', 'plus', 'pro'].map(value => ({
  component: 'SelectableCard', props: {label: value, value, isDisabled: value === 'plus'}, text: value,
}));
const base = {label: 'Choose a plan', value: 'basic', onChange() {}};
export const fixtures = [
  {name: 'single', props: base, members},
  {name: 'empty', props: {...base, value: null}, members},
  {name: 'single-clearable', props: {...base, type: 'singleClearable'}, members},
  {name: 'multiple', props: {...base, type: 'multiple', value: ['basic', 'pro']}, members},
  {name: 'form', props: {...base, htmlName: 'plan', description: 'Select one'}, members},
  {name: 'disabled', props: {...base, isDisabled: true}, members},
  {name: 'vertical', props: {...base, isLabelHidden: true, orientation: 'vertical'}, members},
];
