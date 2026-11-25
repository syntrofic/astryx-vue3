// Copyright (c) Meta Platforms, Inc. and affiliates.
// MobileNav parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file MobileNav.fixtures.ts — `parity-dom MobileNav` 的输入。 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Items'}},
  {name: 'header-string', props: {header: 'Navigation'}, slots: {default: 'Items'}},
  {name: 'header-menu', props: {header: 'Menu'}, slots: {default: 'Items'}},
  {
    name: 'side-start',
    props: {header: 'Menu', width: 280, side: 'start'},
    slots: {default: 'Items'},
  },
  {
    name: 'side-end',
    props: {header: 'Menu', side: 'end'},
    slots: {default: 'Items'},
  },
  {name: 'label', props: {label: 'Main menu'}, slots: {default: 'Items'}},
  {name: 'is-open', props: {header: 'Menu', isOpen: true}, slots: {default: 'Items'}},
] as const;
