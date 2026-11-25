// Copyright (c) Meta Platforms, Inc. and affiliates.
// CheckIndicator parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file CheckIndicator.fixtures.ts
 * @output CheckIndicator 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs CheckIndicator` 的输入
 *   （官方导出 `@astryxdesign/core/Indicator` 的 `CheckIndicator`）。
 *
 * 覆盖：unchecked（官方渲染 null，DOM 为空）与 checked 两个 state、disabled、
 * children 优先于 state 的替换分支（含未选中行）、调用方 className。
 */

export const fixtures = [
  {name: 'unchecked', props: {state: 'unchecked'}},
  {name: 'checked', props: {state: 'checked'}},
  {name: 'checked-size-sm', props: {state: 'checked', size: 'sm'}},
  {name: 'checked-disabled', props: {state: 'checked', isDisabled: true}},
  {name: 'unchecked-disabled', props: {state: 'unchecked', isDisabled: true}},
  {
    name: 'children-replaces-mark',
    props: {state: 'checked'},
    slots: {default: 'Busy'},
  },
  {
    name: 'children-wins-over-unchecked',
    props: {state: 'unchecked'},
    slots: {default: 'Busy'},
  },
  {
    name: 'class-name',
    props: {state: 'checked', className: 'consumer-mark'},
  },
] as const;
