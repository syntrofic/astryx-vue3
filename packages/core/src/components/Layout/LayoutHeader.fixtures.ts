// Copyright (c) Meta Platforms, Inc. and affiliates.
// LayoutHeader parity fixtures（parity-dom 输入）。

/** @file LayoutHeader.fixtures.ts — `parity-dom LayoutHeader` 的输入。 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Header'}},
  {name: 'has-divider', props: {hasDivider: true}, slots: {default: 'Header'}},
  {name: 'height-number', props: {height: 64}, slots: {default: 'Header'}},
  {name: 'height-string', props: {height: '3rem'}, slots: {default: 'Header'}},
  {name: 'padding-0', props: {padding: 0}, slots: {default: 'Header'}},
  {name: 'padding-2', props: {padding: 2}, slots: {default: 'Header'}},
  {name: 'padding-block-end-0', props: {paddingBlockEnd: 0}, slots: {default: 'Header'}},
  {name: 'role-banner-label', props: {role: 'banner', label: 'Site'}, slots: {default: 'Header'}},
] as const;
