// Copyright (c) Meta Platforms, Inc. and affiliates.
// CheckboxIndicator parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file CheckboxIndicator.fixtures.ts
 * @output CheckboxIndicator 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs CheckboxIndicator` 的输入
 *   （官方导出 `@astryxdesign/core/Indicator` 的 `CheckboxIndicator`）。
 *
 * 覆盖：3 个 state × 2 个 size、默认值分支、disabled × state 组合、
 * children 替换标记分支、调用方 className。
 */

export const fixtures = [
  {name: 'default', props: {state: 'unchecked'}},
  {name: 'checked', props: {state: 'checked'}},
  {name: 'indeterminate', props: {state: 'indeterminate'}},
  {name: 'size-sm-checked', props: {state: 'checked', size: 'sm'}},
  {name: 'size-md-checked', props: {state: 'checked', size: 'md'}},
  {name: 'size-sm-unchecked', props: {state: 'unchecked', size: 'sm'}},
  {name: 'disabled-unchecked', props: {state: 'unchecked', isDisabled: true}},
  {name: 'disabled-checked', props: {state: 'checked', isDisabled: true}},
  {
    name: 'disabled-indeterminate',
    props: {state: 'indeterminate', isDisabled: true},
  },
  {
    name: 'children-replaces-mark',
    props: {state: 'unchecked'},
    slots: {default: 'Busy'},
  },
  {
    name: 'children-with-checked',
    props: {state: 'checked'},
    slots: {default: 'Busy'},
  },
  {
    name: 'class-name',
    props: {state: 'checked', className: 'consumer-mark'},
  },
] as const;
