// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/StatusDot/StatusDot.tsx（289 行）+ index.ts（类型部分）

/**
 * @file StatusDot.types.ts
 * @output StatusDotVariantMap / StatusDotVariant / StatusDotProps
 * @position StatusDot 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/**
 * 扩展点：主题包通过 module augmentation 增加自定义变体（与官方同名同义）。
 *
 * @example
 * ```ts
 * declare module '@syntrofic/core/StatusDot' {
 *   interface StatusDotVariantMap {
 *     critical: true;
 *   }
 * }
 * ```
 */
export interface StatusDotVariantMap {
  success: true;
  warning: true;
  error: true;
  accent: true;
  neutral: true;
}

/** 状态点语义颜色变体（由 `StatusDotVariantMap` 推导，可扩展）。 */
export type StatusDotVariant = keyof StatusDotVariantMap;

/**
 * 官方 `StatusDotProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLSpanElement>` 的 `className` / `style` / `aria-*` / `data-*` /
 * 原生事件走 Vue attrs 透传（ADR-5）。
 */
export interface StatusDotProps {
  className?: string;

  /** 语义颜色变体（必填）。 */
  variant: StatusDotVariant;

  /**
   * 描述状态的无障碍标签（必填）：它是状态点的 `aria-label`，
   * 让状态无需悬停即可到达屏幕阅读器。
   */
  label: string;

  /**
   * 是否用脉冲动画表示活动；尊重 `prefers-reduced-motion`。
   *
   * @default false
   */
  isPulsing?: boolean;

  /**
   * 悬停时解释状态含义的 tooltip 文本。省略时不渲染 tooltip。
   */
  tooltip?: string;

  /**
   * 可选图标，居中渲染在点内（通常为 SVG 图标），使用点的 `currentColor`。
   * 接受 VNode 或 `icon` 命名插槽。
   */
  icon?: VNodeChild;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
