// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Button/index.ts

/**
 * @file Button 组件导出
 * @position 对应官方 `src/Button/index.ts` 的导出集合：
 *   Button（Vue 默认导出）、ButtonProps、ButtonVariant、ButtonSize，以及
 *   官方同文件公开的 ButtonVariantMap（module augmentation 用）。
 */

export {default as Button} from './Button.vue';
export type {
  ButtonProps,
  ButtonVariant,
  ButtonSize,
  ButtonVariantMap,
  ButtonContent,
  ButtonSemanticType,
} from './Button.types';
