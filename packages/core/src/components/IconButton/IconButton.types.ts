// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/IconButton/IconButton.tsx（类型部分）

/**
 * @file IconButton.types.ts
 * @output IconButtonProps
 * @position IconButton 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {ButtonContent, ButtonProps} from '../Button';

/**
 * Props for IconButton.
 *
 * Omits `isIconOnly` (always true), `children` and `endContent` (not applicable
 * for icon-only buttons). `icon` is required.
 *
 * Vue 版：`icon` 既可作为 prop 传（迁移/parity 兼容），也可用 `icon` 插槽
 * （插槽优先；见 README 映射表）。
 */
export interface IconButtonProps extends Omit<ButtonProps, 'isIconOnly' | 'endContent'> {
  /** Icon element rendered inside the button (required). */
  icon: ButtonContent;
}
