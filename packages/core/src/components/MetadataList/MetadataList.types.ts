// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MetadataList/MetadataList.tsx（类型部分）

/**
 * @file MetadataList.types.ts
 * @output MetadataListColumns / MetadataListProps
 * @position MetadataList 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {Component, VNode} from 'vue';
import type {XStyle} from '../../utils';
import type {MetadataListLabelConfig} from './MetadataList.context';

export type MetadataListColumns = 'multi' | 'single' | number;

/**
 * 官方 `MetadataListProps` 的 Vue 映射。
 *
 * `children` → 默认插槽；`title` 官方是 ReactNode，Vue 版接受文本 / VNode /
 * 组件，另提供 `#title` 插槽（插槽优先）。`className` / `style` / `data-*` /
 * 其余原生属性按 ADR-5 走 attrs 透传到根元素（不在这里声明）。
 */
export interface MetadataListProps {
  'data-testid'?: string;
  /** Additional class on the metadata list container. */
  className?: string;

  /**
   * Column layout mode.
   * - 'single': Items in a single column
   * - 'multi': Auto-fill columns based on available width
   * - number: Fixed number of columns
   * @default 'single'
   */
  columns?: MetadataListColumns;

  /**
   * Label display configuration.
   * - position: 'start' places each label at the inline start of its value,
   *   'top' stacks labels above content
   * - width: Custom label width (number in px or CSS string)
   *
   * Defaults to `{ position: 'top' }` for multi-column layouts and
   * `{ position: 'start' }` for single-column layouts.
   */
  label?: MetadataListLabelConfig;

  /**
   * Maximum number of items to show before collapsing.
   * When set and items exceed this count, a "Show more" / "Show less"
   * toggle appears.
   */
  maxNumOfItems?: number;

  /**
   * Layout orientation for metadata items.
   * - 'vertical': Items stack vertically (default)
   * - 'horizontal': Items flow horizontally with flex-wrap
   *
   * In horizontal mode, items display with labels stacked above content
   * and wrap to new lines as needed. The following props are ignored:
   * `columns`, `label`, `maxNumOfItems`.
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal';

  /**
   * Optional title or heading rendered above the list.
   * 官方 ReactNode；Vue 版接受文本 / VNode / 组件（`#title` 插槽优先）。
   */
  title?: string | number | VNode | Component;

  /**
   * 根元素自定义样式。官方 StyleXStyles；Vue 版接受普通 CSS 属性对象或数组，
   * 合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
