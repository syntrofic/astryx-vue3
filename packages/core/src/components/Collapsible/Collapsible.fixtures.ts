// Copyright (c) Meta Platforms, Inc. and affiliates.
// Collapsible parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Collapsible.fixtures.ts
 * @output Collapsible 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Collapsible` 的输入。
 *
 * 覆盖：默认（非受控、默认开）、defaultIsOpen=false、受控 isOpen true/false、
 * isDisabled（aria-disabled + tabindex=-1 + data-disabled）、chevronPosition
 * start/end × 开/合、无 children、数字 trigger、data-testid / className。
 *
 * 未覆盖（见 docs/parity/Collapsible.md）：CollapsibleGroup 上下文（divided /
 * density / group chevronPosition）——fixtures 的插槽 schema 只能渲染原生标签，
 * 无法表达 Vue/React 组件树；由 CollapsibleGroup.test.ts 的挂载用例覆盖。
 */

export const fixtures = [
  {
    name: 'default-uncontrolled-open',
    props: {trigger: 'Details'},
    slots: {default: 'Body content'},
  },
  {
    name: 'default-closed',
    props: {trigger: 'Details', defaultIsOpen: false},
    slots: {default: 'Body content'},
  },
  {
    name: 'controlled-open',
    props: {trigger: 'Details', isOpen: true},
    slots: {default: 'Body content'},
  },
  {
    name: 'controlled-closed',
    props: {trigger: 'Details', isOpen: false},
    slots: {default: 'Body content'},
  },
  {
    name: 'disabled',
    props: {trigger: 'Details', isDisabled: true},
    slots: {default: 'Body content'},
  },
  {
    name: 'disabled-controlled-open',
    props: {trigger: 'Details', isDisabled: true, isOpen: true},
    slots: {default: 'Body content'},
  },
  {
    name: 'chevron-start-closed',
    props: {trigger: 'Details', chevronPosition: 'start', defaultIsOpen: false},
    slots: {default: 'Body content'},
  },
  {
    name: 'chevron-start-open',
    props: {trigger: 'Details', chevronPosition: 'start', defaultIsOpen: true},
    slots: {default: 'Body content'},
  },
  {
    name: 'chevron-end-explicit-open',
    props: {trigger: 'Details', chevronPosition: 'end', defaultIsOpen: true},
    slots: {default: 'Body content'},
  },
  {
    name: 'no-children',
    props: {trigger: 'Details'},
  },
  {
    name: 'numeric-trigger',
    props: {trigger: 42},
    slots: {default: 'Body content'},
  },
  {
    name: 'data-testid-and-class',
    props: {trigger: 'Details', 'data-testid': 'collapsible', className: 'custom-collapsible'},
    slots: {default: 'Body content'},
  },
] as const;
