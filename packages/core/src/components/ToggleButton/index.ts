// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ToggleButton/index.ts

/**
 * @file ToggleButton 家族导出
 * @position 对应官方 `src/ToggleButton/index.ts` 的导出集合：
 *   ToggleButton / ToggleButtonGroup + 三个 props 类型。
 *   注意：官方 ToggleButtonGroup 源码与入口都位于 `src/ToggleButton/` 目录，
 *   Vue 版保持同样的「一个官方目录 = 一个 Vue 模块目录」布局（ADR 契约 §1）。
 */

export {default as ToggleButton} from './ToggleButton.vue';
export type {ToggleButtonProps} from './ToggleButton.types';

export {default as ToggleButtonGroup} from './ToggleButtonGroup.vue';
export type {
  ToggleButtonGroupProps,
  ToggleButtonGroupSingleProps,
  ToggleButtonGroupMultipleProps,
} from './ToggleButtonGroup.types';
