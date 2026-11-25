// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Badge/Badge.tsx + src/Badge/index.ts（类型部分）

/**
 * @file Badge.types.ts
 * @output BadgeVariantMap / BadgeVariant / BadgeProps
 * @position Badge 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {Component, VNodeChild} from 'vue';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

/**
 * 扩展点：主题包通过 module augmentation 增加自定义变体（与官方同名同义）。
 *
 * @example
 * ```ts
 * declare module '@syntrofic/core/Badge' {
 *   interface BadgeVariantMap {
 *     premium: true;
 *   }
 * }
 * ```
 */
export interface BadgeVariantMap {
  neutral: true;
  info: true;
  success: true;
  warning: true;
  error: true;
  blue: true;
  cyan: true;
  green: true;
  orange: true;
  pink: true;
  purple: true;
  red: true;
  teal: true;
  yellow: true;
}

/**
 * Badge 的视觉变体（由 `BadgeVariantMap` 推导，可通过 module augmentation 扩展）。
 *
 * 语义变体（neutral / info / success / warning / error）用实色背景；
 * 非语义颜色变体用浅色背景 + 彩色文字。
 */
export type BadgeVariant = keyof BadgeVariantMap;

/**
 * 官方 `BadgeProps` 的 Vue 映射（`children` 不在此列：`label` 是官方 prop，
 * 富内容可用默认插槽）。
 *
 * 官方 `BaseProps<HTMLSpanElement>` 的 `style` / `id` / `aria-*` /
 * `data-*` / 原生事件在 Vue 里走 attrs 透传（ADR-5），这里不重复声明。
 */
export type BadgeContent = VNodeChild | Component;

export interface BadgeProps {
  className?: string;
  /** Receives the native badge span. */
  elementRef?: VueRef<HTMLSpanElement>;
  /**
   * 视觉样式变体。语义变体使用实色背景，非语义颜色变体使用浅色背景配彩色文字。
   *
   * @default 'neutral'
   */
  variant?: BadgeVariant;

  /**
   * 徽章文本内容（字符串 / 数字）。富内容用默认插槽；两者都提供时插槽优先。
   *
   * 字符串或数字标签会同时写入根元素的 `title`，让被省略号截断的全文可在悬停时读到。
   * 无强右向字符的标签会得到 `dir="ltr"`（与官方 `textDirectionProps` 一致）。
   */
  label?: BadgeContent;

  /**
   * 可选的前置图标。富内容（如 `<Icon>` 组件）用 `icon` 命名插槽；
   * 两者都提供时插槽优先。
   */
  icon?: BadgeContent;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
