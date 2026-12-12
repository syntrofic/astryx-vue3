// Copyright (c) Meta Platforms, Inc. and affiliates.
const options = [
  {label: 'Apple', value: 'a'},
  {label: 'Bean', value: 'b'},
  {label: 'Cherry', value: 'c'},
];
const base = {label: 'Choices', options, value: ['b'], onChange() {}};
export const fixtures = [
  {name: 'default', props: base},
  {name: 'empty', props: {...base, value: [], options: []}},
  {name: 'all', props: {...base, value: ['c', 'b', 'a']}},
  {name: 'no-search', props: {...base, hasSearch: false}},
  {name: 'search', props: {...base, hasSearch: true, searchLabel: 'Find food'}},
  {name: 'group', props: {...base, options: options.map(item => ({...item, group: 'Food'}))}},
  {name: 'disabled', props: {...base, isDisabled: true}},
  {name: 'hidden-label', props: {...base, description: 'Select food', isLabelHidden: true}},
  {name: 'custom-labels', props: {...base, availableLabel: 'Unassigned', selectedLabel: 'Assigned'}},
];
