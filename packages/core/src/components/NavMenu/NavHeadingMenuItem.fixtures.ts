// Copyright (c) Meta Platforms, Inc. and affiliates.

export const fixtures = [
  {name: 'label', props: {label: 'Dashboard'}},
  {name: 'description', props: {label: 'Dashboard', description: 'Open the workspace'}},
  {name: 'link', props: {label: 'Account', href: '/account'}},
  {name: 'disabled-link', props: {label: 'Account', href: '/account', isDisabled: true}},
] as const;
