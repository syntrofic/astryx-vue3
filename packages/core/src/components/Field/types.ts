// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/types.ts（40 行）

/**
 * @file types.ts
 * @output InputStatus / InputStatusType / InputSize —— 输入控件族共享类型
 * @position Field 家族共享类型；由 `Field/index.ts` 重新导出（官方行为）。
 */

/**
 * Status type for input validation states.
 */
export type InputStatusType = 'warning' | 'error' | 'success';

/**
 * Status indicator for input components.
 * Used by TextInput, TextArea, DatePicker, TimePicker, etc.
 */
export interface InputStatus {
  /**
   * The type of status to display.
   * - 'error': Invalid input, prevents form submission
   * - 'warning': Caution, but allows submission
   * - 'success': Valid input confirmation
   */
  type: InputStatusType;

  /**
   * Optional message to display below the input.
   * When provided, shows a colored message box.
   */
  message?: string;
}

/**
 * Standard size options for input components.
 */
export type InputSize = 'sm' | 'md' | 'lg';
