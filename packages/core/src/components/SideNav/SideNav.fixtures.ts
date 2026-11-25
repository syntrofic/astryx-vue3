// Copyright (c) Meta Platforms, Inc. and affiliates.
// SideNav parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file SideNav.fixtures.ts — `parity-dom SideNav` 的输入。 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Items'}},
  {name: 'header-footer', props: {header: 'H', footer: 'F'}, slots: {default: 'Items'}},
  {name: 'top-content-footer-icons', props: {topContent: 'TC', footerIcons: 'FI'}, slots: {default: 'Items'}},
  {
    name: 'all-slots',
    props: {header: 'H', topContent: 'TC', footer: 'F', footerIcons: 'FI'},
    slots: {default: 'Items'},
  },
  {name: 'collapsible', props: {collapsible: true}, slots: {default: 'Items'}},
  {
    name: 'collapsible-no-button',
    props: {collapsible: {hasButton: false}},
    slots: {default: 'Items'},
  },
  {
    name: 'collapsible-default-collapsed',
    props: {collapsible: {defaultIsCollapsed: true}, header: 'H'},
    slots: {default: 'Items'},
  },
] as const;
