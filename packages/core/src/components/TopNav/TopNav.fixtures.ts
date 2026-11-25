// Copyright (c) Meta Platforms, Inc. and affiliates.
// TopNav parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file TopNav.fixtures.ts — `parity-dom TopNav` 的输入。 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Items'}},
  {name: 'label', props: {label: 'Main navigation'}, slots: {default: 'Items'}},
  {name: 'heading', props: {heading: 'My App'}, slots: {default: 'Items'}},
  {
    name: 'heading-start',
    props: {heading: 'My App', startContent: 'Home'},
  },
  {name: 'end-only', props: {endContent: 'End'}},
  {name: 'center-only', props: {centerContent: 'Search'}},
  {
    name: 'all-regions',
    props: {
      heading: 'App',
      startContent: 'Home',
      centerContent: 'Search',
      endContent: 'End',
    },
  },
] as const;
