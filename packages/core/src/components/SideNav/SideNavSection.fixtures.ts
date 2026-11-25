// Copyright (c) Meta Platforms, Inc. and affiliates.
// SideNavSection parity fixtures（parity-dom 输入）。

/** @file SideNavSection.fixtures.ts — `parity-dom SideNavSection` 的输入。 */
export const fixtures = [
  {name: 'default', props: {title: 'Main'}, slots: {default: 'Item'}},
  {name: 'subtitle', props: {title: 'Main', subtitle: 'All pages'}, slots: {default: 'Item'}},
  {name: 'end-content', props: {title: 'Main', endContent: '3'}, slots: {default: 'Item'}},
  {name: 'header-hidden', props: {title: 'Main', isHeaderHidden: true}, slots: {default: 'Item'}},
] as const;
