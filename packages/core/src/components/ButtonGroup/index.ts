// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ButtonGroup/index.ts

/**
 * @file ButtonGroup 组件导出
 * @position 对应官方 `src/ButtonGroup/index.ts` 的导出集合：
 *   ButtonGroup / useButtonGroup / ButtonGroupOrientation / ButtonGroupContextValue。
 */

export {default as ButtonGroup} from './ButtonGroup.vue';
export type {ButtonGroupProps} from './ButtonGroup.types';

export {useButtonGroup} from './ButtonGroupContext';
export type {
  ButtonGroupOrientation,
  ButtonGroupContextValue,
} from './ButtonGroupContext';
