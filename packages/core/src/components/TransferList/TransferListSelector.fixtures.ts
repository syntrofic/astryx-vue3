// Copyright (c) Meta Platforms, Inc. and affiliates.
const options = [{label: 'Apple', value: 'a'}, {label: 'Bean', value: 'b'}];
const base = {label: 'Choices', options, value: ['b'], onChange() {}};
export const fixtures = [
  {name: 'default', props: base},
  {name: 'empty', props: {...base, value: []}},
  {name: 'staged', props: {...base, commitBehavior: 'staged'}},
  {name: 'disabled', props: {...base, isDisabled: true}},
  {name: 'loading', props: {...base, isLoading: true}},
  {name: 'size-sm', props: {...base, size: 'sm', triggerLabel: 'Manage choices'}},
  {name: 'size-lg', props: {...base, size: 'lg', description: 'Select a food'}},
];
