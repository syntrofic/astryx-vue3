// Copyright (c) Meta Platforms, Inc. and affiliates.

export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Navigation options'}},
  {name: 'size-sm', props: {size: 'sm'}},
  {name: 'size-lg', props: {size: 'lg'}},
  {name: 'minimum-width', props: {minWidth: 240}},
] as const;
