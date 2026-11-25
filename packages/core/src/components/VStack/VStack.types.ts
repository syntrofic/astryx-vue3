// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/VStack/VStack.tsx（类型部分）

/**
 * @file VStack.types.ts
 * @output VStackProps
 * @position VStack 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {StackCrossAlignment, StackMainAlignment, StackProps} from '../Stack';

/**
 * 官方 `VStackProps` 的 Vue 映射：`Omit<StackProps, 'direction' | 'hAlign' | 'vAlign'>`
 * 后按垂直轴语义收窄 `hAlign` / `vAlign`，并保留 `justify` / `align` 别名。
 */
export interface VStackProps extends Omit<StackProps, 'direction' | 'hAlign' | 'vAlign'> {
  /**
   * 水平方向对齐（垂直 Stack 的交叉轴）。
   * @default 'stretch'（CSS align-items 初始值，官方不额外输出样式）
   */
  hAlign?: StackCrossAlignment;

  /**
   * 垂直方向对齐（垂直 Stack 的主轴）。
   * - `start`：靠顶
   * - `center`：居中
   * - `end`：靠底
   * - `between` / `around` / `evenly`：空间分布
   */
  vAlign?: StackMainAlignment;

  /**
   * 主轴对齐别名，映射到 `vAlign`。
   * 对应 CSS `justify-content` / Tailwind `justify-*`。
   */
  justify?: StackMainAlignment;

  /**
   * 交叉轴对齐别名，映射到 `hAlign`。
   * 对应 CSS `align-items` / Tailwind `items-*`。
   */
  align?: StackCrossAlignment;
}
