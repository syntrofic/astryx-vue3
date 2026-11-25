// Copyright (c) Meta Platforms, Inc. and affiliates.
// Indicator 统一 seam parity fixtures（每个 type / state 组合至少一例）。

/**
 * @file Indicator.fixtures.ts
 * @output 统一入口 `Indicator.vue` 的 fixtures
 * @position `node scripts/parity/parity-dom.mjs Indicator` 的输入。
 *
 * 注意：官方 `@astryxdesign/core` 没有名为 `Indicator` 的组件导出（官方把默认
 * visual 拆成 CheckboxIndicator / CheckIndicator / RadioIndicator 三个组件），
 * 因此 parity-dom 对本 fixture 集按 n/a 跳过 —— 逐节点对齐由同目录三个官方形状
 * 的 fixtures 承担（CheckboxIndicator / CheckIndicator / RadioIndicator）。
 * 本文件仍保留，用于固定统一 seam 在自己的测试与文档里的输入形状。
 *
 * 覆盖：5 个 type、state 与 size 的关键组合、disabled、slot 替换、className。
 */

export const fixtures = [
  {name: 'default-check-unchecked', props: {}},
  {name: 'check-checked', props: {type: 'check', state: 'checked'}},
  {
    name: 'checkbox-unchecked',
    props: {type: 'checkbox', state: 'unchecked'},
  },
  {name: 'checkbox-checked', props: {type: 'checkbox', state: 'checked'}},
  {
    name: 'checkbox-indeterminate',
    props: {type: 'checkbox', state: 'indeterminate'},
  },
  {name: 'dash', props: {type: 'dash'}},
  {name: 'radio-unchecked', props: {type: 'radio', state: 'unchecked'}},
  {name: 'radio-checked-size-sm', props: {type: 'radio', state: 'checked', size: 'sm'}},
  {name: 'arrow-collapsed', props: {type: 'arrow', state: 'collapsed'}},
  {name: 'arrow-expanded', props: {type: 'arrow', state: 'expanded'}},
  {
    name: 'checkbox-disabled',
    props: {type: 'checkbox', state: 'checked', isDisabled: true},
  },
  {
    name: 'checkbox-children',
    props: {type: 'checkbox', state: 'unchecked'},
    slots: {default: 'Busy'},
  },
  {
    name: 'class-name',
    props: {type: 'radio', state: 'checked', className: 'consumer-mark'},
  },
] as const;
