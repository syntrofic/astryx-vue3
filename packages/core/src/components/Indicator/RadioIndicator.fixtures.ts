// Copyright (c) Meta Platforms, Inc. and affiliates.
// RadioIndicator parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file RadioIndicator.fixtures.ts
 * @output RadioIndicator 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs RadioIndicator` 的输入
 *   （官方导出 `@astryxdesign/core/Indicator` 的 `RadioIndicator`）。
 *
 * 覆盖：两个 state × 两个 size、disabled × state 组合、children 替换标记分支、
 * 调用方 className。
 */

export const fixtures = [
  {name: 'default', props: {state: 'unchecked'}},
  {name: 'checked', props: {state: 'checked'}},
  {name: 'size-sm-unchecked', props: {state: 'unchecked', size: 'sm'}},
  {name: 'size-sm-checked', props: {state: 'checked', size: 'sm'}},
  {name: 'size-md-checked', props: {state: 'checked', size: 'md'}},
  {name: 'disabled-unchecked', props: {state: 'unchecked', isDisabled: true}},
  {name: 'disabled-checked', props: {state: 'checked', isDisabled: true}},
  {
    name: 'children-replaces-dot',
    props: {state: 'checked'},
    slots: {default: 'Busy'},
  },
  {
    name: 'class-name',
    props: {state: 'checked', className: 'consumer-mark'},
  },
] as const;
