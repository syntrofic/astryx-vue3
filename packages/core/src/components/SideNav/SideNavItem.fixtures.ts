// Copyright (c) Meta Platforms, Inc. and affiliates.
// SideNavItem parity fixtures（parity-dom 输入）。

/** @file SideNavItem.fixtures.ts — `parity-dom SideNavItem` 的输入。 */
export const fixtures = [
  {name: 'link', props: {label: 'Home', href: '/home'}},
  {name: 'button', props: {label: 'Home'}},
  {name: 'selected', props: {label: 'Home', isSelected: true}},
  {name: 'disabled', props: {label: 'Home', isDisabled: true}},
  {name: 'size-sm', props: {label: 'Home', size: 'sm'}},
  {name: 'size-lg', props: {label: 'Home', size: 'lg', href: '/x'}},
  {name: 'end-content', props: {label: 'Home', href: '/home', endContent: '3'}},
] as const;
