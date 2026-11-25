// Copyright (c) Meta Platforms, Inc. and affiliates.
// LayoutFooter parity fixtures（parity-dom 输入）。

/** @file LayoutFooter.fixtures.ts — `parity-dom LayoutFooter` 的输入。 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Footer'}},
  {name: 'has-divider', props: {hasDivider: true}, slots: {default: 'Footer'}},
  {name: 'height-number', props: {height: 48}, slots: {default: 'Footer'}},
  {name: 'height-string', props: {height: '3rem'}, slots: {default: 'Footer'}},
  {name: 'padding-0', props: {padding: 0}, slots: {default: 'Footer'}},
  {name: 'padding-2', props: {padding: 2}, slots: {default: 'Footer'}},
  {name: 'role-contentinfo-label', props: {role: 'contentinfo', label: 'Site'}, slots: {default: 'Footer'}},
] as const;
