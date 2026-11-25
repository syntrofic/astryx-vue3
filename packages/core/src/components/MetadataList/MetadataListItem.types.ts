// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MetadataList/MetadataListItem.tsx（类型部分）

/**
 * @file MetadataListItem.types.ts
 * @output MetadataListItemProps
 * @position MetadataListItem 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {Component, VNode} from 'vue';
import type {XStyle} from '../../utils';

/**
 * 官方 `MetadataListItemProps` 的 Vue 映射。
 *
 * `children` → 默认插槽；`icon` 官方是 ReactNode，Vue 版接受组件 / VNode /
 * 文本，另提供 `#icon` 插槽（插槽优先）。`className` / `style` / `data-testid`
 * / 其余原生属性按 ADR-5 走 attrs（`data-testid` 的落点与官方一致：
 * side-by-side 布局落在 `<dt>`（后缀 `-label`）与 `<dd>`（后缀 `-value`），
 * stacked 布局落在包裹 `<div>`）。
 */
export interface MetadataListItemProps {
  'data-testid'?: string;
  /** Additional class on the inline label or stacked wrapper. */
  className?: string;

  /**
   * Label text for this metadata item.
   */
  label: string;

  /**
   * Icon rendered before the label text.
   */
  icon?: string | number | VNode | Component;

  /**
   * 标签/包裹元素自定义样式。官方 StyleXStyles；Vue 版接受普通 CSS 属性对象或
   * 数组，合并进元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
