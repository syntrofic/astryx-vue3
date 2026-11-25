// Copyright (c) Meta Platforms, Inc. and affiliates.
// LayoutPanel parity fixtures（parity-dom 输入）。

/** @file LayoutPanel.fixtures.ts — `parity-dom LayoutPanel` 的输入。 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Panel'}},
  {name: 'has-divider', props: {hasDivider: true}, slots: {default: 'Panel'}},
  {name: 'width-number', props: {width: 240}, slots: {default: 'Panel'}},
  {name: 'width-string', props: {width: '20%'}, slots: {default: 'Panel'}},
  {name: 'width-zero', props: {width: 0}, slots: {default: 'Panel'}},
  {name: 'padding-0', props: {padding: 0}, slots: {default: 'Panel'}},
  {name: 'not-scrollable', props: {isScrollable: false}, slots: {default: 'Panel'}},
  {name: 'role-navigation-label', props: {role: 'navigation', label: 'Main'}, slots: {default: 'Panel'}},
] as const;
