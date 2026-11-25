// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/EmptyState/EmptyState.tsx（类型部分）

/**
 * @file EmptyState.types.ts
 * @output EmptyStateProps / EmptyStateHeadingLevel
 * @position EmptyState 的公共类型，与官方 `.d.ts` 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 标题的语义标题层级（只影响渲染的 h1–h6 标签，不影响视觉字号）。 */
export type EmptyStateHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * 官方 `EmptyStateProps` 的 Vue 映射。
 *
 * `icon` 与 `actions` 可用 VNode props 或对应具名插槽。
 * 其余 BaseProps 走 attrs 透传（ADR-5）。
 */
export interface EmptyStateProps {
  className?: string;
  icon?: VNodeChild;
  actions?: VNodeChild;

  /** 空状态的主要信息（渲染为 `headingLevel` 指定的标题标签）。 */
  title: string;

  /** 可选的补充说明文本，显示在标题下方。 */
  description?: string;

  /**
   * 标题的语义标题层级：只控制渲染的 HTML 标签（h1–h6）以适配文档大纲。
   * 这是无障碍语义变更，**不改变**标题的视觉字号（始终固定）。
   * @default 3
   */
  headingLevel?: EmptyStateHeadingLevel;

  /**
   * 紧凑变体：更小的间距，用于受限空间。
   * @default false
   */
  isCompact?: boolean;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方为 StyleXStyles；
   * Vue 版接受普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
