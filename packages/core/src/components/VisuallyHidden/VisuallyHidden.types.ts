// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/VisuallyHidden/VisuallyHidden.tsx（类型部分）

/**
 * @file VisuallyHidden.types.ts
 * @output VisuallyHiddenProps
 * @position VisuallyHidden 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {Component} from 'vue';
import type {XStyle} from '../../utils';

/**
 * 官方 `BaseProps<HTMLElement>` 去掉了 `className` / `style`：VisuallyHidden 是
 * 「刻意无样式」组件，固定 clip 块不可被调用方样式位移；无障碍透传
 * （`aria-*`、`role`、`id`、`data-*`、事件）保留。
 *
 * Vue 版：`class` / `style` 走 attrs，但运行时会与官方一样被丢弃。
 */
export interface VisuallyHiddenProps {
  /**
   * 渲染的 HTML 标签。默认 `'span'`（行内，适合图标标签场景）；包块级内容或
   * 承载 `aria-live` 区域时传 `'div'` 等块级元素。这是结构性选择，不是视觉选择。
   * @default 'span'
   */
  as?: string | Component;

  /**
   * **忽略**：VisuallyHidden 没有样式面。仅为兼容 0.7.2 起的类型而接受，
   * 不会应用到元素（计划中的 minor 版本移除该 prop，迁移方式是删除它）。
   */
  xstyle?: XStyle;
}
