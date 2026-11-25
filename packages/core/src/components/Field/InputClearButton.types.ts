// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/InputClearButton.tsx（类型面）

/**
 * @file InputClearButton.types.ts
 * @input 无（纯类型）
 * @output InputClearButtonProps
 * @position 共享输入清除按钮的类型唯一来源（官方 `InputClearButtonProps`）。
 */

import type {CSSProperties} from 'vue';
import type {XStyle} from '../../utils';

export interface InputClearButtonProps {
  /**
   * Contextual accessible name for the button, such as "Clear Search".
   * The visible tooltip is always the localized generic "Clear".
   */
  label: string;
  /** 点击清除（官方必填 `onClick`）。 */
  onClick: (event: MouseEvent) => void;
  /** 调用方样式（官方 `xstyle`；官方把 `height/flex-shrink` 加在这里）。 */
  xstyle?: XStyle;
  /** 附加到清除图标上的类名（官方 `iconClassName`）。 */
  iconClassName?: string;
  /** 调用方内联样式（Vue 等价物）。 */
  style?: CSSProperties;
}
