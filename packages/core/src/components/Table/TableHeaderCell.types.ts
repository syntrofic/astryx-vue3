// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableHeaderCell.tsx（类型部分）

/** @file TableHeaderCell.types.ts — `<th>` 包装组件的 props（官方 `TableHeaderCellProps`）。 */

import type {XStyle} from '../../utils';
import type {TableContent, TableContextActions} from './Table.types';

/** Props for TableHeaderCell — `<th>` wrapper with context-aware styling */
export interface TableHeaderCellProps {
  /** Additional classes on the native table element. */
  className?: string;
  /** Specifies which cells this header relates to. */
  scope?: 'col' | 'row' | 'colgroup' | 'rowgroup';
  /** 表头内容。 */
  children?: TableContent;
  /** 普通 CSS 属性对象/数组，合并进内联样式（ADR-5）。 */
  xstyle?: XStyle;
  /**
   * Right-click actions rendered as a context menu around the header content.
   */
  contextMenuActions?: TableContextActions;
}
