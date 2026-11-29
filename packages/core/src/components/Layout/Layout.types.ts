// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layout/Layout.tsx（类型部分）

/**
 * @file Layout.types.ts
 * @output LayoutHeight / LayoutProps
 * @position Layout 的公共类型，与官方 `.d.ts` 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {SizeValue, SpacingStep, XStyle} from '../../utils';

export type {SizeValue};

/**
 * Layout 的高度行为：
 * - `fill`：填满容器高度，content 内部滚动（默认）
 * - `auto`：随内容增长，由容器/页面滚动
 */
export type LayoutHeight = 'fill' | 'auto';

/**
 * 官方 `LayoutProps` 的 Vue 映射。
 *
 * 官方插槽 props（`header` / `start` / `content` / `end` / `footer`）在 Vue 中
 * 优先用**同名命名插槽**；同时保留同名 props 作为回退，支持字符串节点
 * （parity fixtures 只能传 JSON 可序列化 props，无法传 React/Vue 元素）。
 * `children` → 默认插槽；`content` prop 优先于默认插槽（与官方一致）。
 */
export interface LayoutProps {
  /** Additional class on the outer layout. */
  className?: string;

  /** 主内容区（居中）。默认插槽的显式别名，同时提供时 `content` 优先。 */
  content?: VNodeChild;
  /** 头部槽位。Vue 推荐 `<template #header>`。 */
  header?: VNodeChild;
  /** 起始侧面板槽位（LTR 左侧）。Vue 推荐 `<template #start>`。 */
  start?: VNodeChild;
  /** 结束侧面板槽位（LTR 右侧）。Vue 推荐 `<template #end>`。 */
  end?: VNodeChild;
  /** 底部槽位。Vue 推荐 `<template #footer>`。 */
  footer?: VNodeChild;
  /** 各槽位对齐内容的最大宽度；数字按 px，字符串原样。 */
  contentWidth?: SizeValue;
  /** 高度行为，默认 `fill`。 */
  height?: LayoutHeight;
  /** Layout 自身区域的内边距（spacing step）。 */
  padding?: SpacingStep;
  /** LayoutHeader / LayoutFooter 未显式传 `hasDivider` 时的默认值。 */
  defaultHasDividers?: boolean;
  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;
}
