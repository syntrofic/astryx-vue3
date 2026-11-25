// Copyright (c) Meta Platforms, Inc. and affiliates.
// LayoutContent parity fixtures（parity-dom 输入）。

/** @file LayoutContent.fixtures.ts — `parity-dom LayoutContent` 的输入。 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Content'}},
  {name: 'not-scrollable', props: {isScrollable: false}, slots: {default: 'Content'}},
  {name: 'padding-0', props: {padding: 0}, slots: {default: 'Content'}},
  {name: 'padding-2', props: {padding: 2}, slots: {default: 'Content'}},
  {name: 'role-main-label', props: {role: 'main', label: 'Main'}, slots: {default: 'Content'}},
] as const;
