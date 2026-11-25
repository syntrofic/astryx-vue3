// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ToggleButtonGroup.fixtures.ts
 * @output 组容器的样例 props（parity-dom 未自动发现本文件：官方 ToggleButtonGroup
 *   源码位于 `src/ToggleButton/` 目录，Vue 版按「一个官方目录 = 一个模块目录」
 *   把它放在同一目录；组 DOM 的官方对照见 docs/parity/ToggleButtonGroup.md）
 * @position 覆盖 orientation / size / isDisabled / single / multiple。
 *
 * 说明：官方 React 组的 children 必须是 ToggleButton 实例，无法 JSON 序列化；
 * harness 只能传文本节点，因此组结构的自动 parity 未覆盖（见 parity 文档）。
 */

export interface ToggleButtonGroupFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly ToggleButtonGroupFixture[] = [
  {
    name: 'single-default',
    props: {label: 'View', type: 'single', value: 'grid'},
    slots: {default: 'Toggle content'},
  },
  {
    name: 'single-none-selected',
    props: {label: 'View', type: 'single', value: null},
    slots: {default: 'Toggle content'},
  },
  {
    name: 'multiple',
    props: {label: 'View', type: 'multiple', value: ['grid', 'list']},
    slots: {default: 'Toggle content'},
  },
  {
    name: 'vertical-size-sm',
    props: {label: 'View', orientation: 'vertical', size: 'sm', type: 'single', value: null},
    slots: {default: 'Toggle content'},
  },
  {
    name: 'disabled',
    props: {label: 'View', type: 'single', value: 'grid', isDisabled: true},
    slots: {default: 'Toggle content'},
  },
];
