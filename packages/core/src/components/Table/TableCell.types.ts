// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableCell.tsx（类型部分）

/** @file TableCell.types.ts — `<td>` 包装组件的 props（官方 `TableCellProps`）。 */

import type {XStyle} from '../../utils';
import type {TableContent, TableContextActions} from './Table.types';

/** Props for TableCell — thin `<td>` wrapper */
export interface TableCellProps {
  /** Additional classes on the native table element. */
  className?: string;
  /** Specifies which cells this cell relates to (used on `<td>` acting as a row header). */
  scope?: 'col' | 'row' | 'colgroup' | 'rowgroup';
  /** Space-separated list of header cell IDs this cell is described by. */
  headers?: string;
  /** Number of columns this cell spans. Standard HTML `<td>` attribute. */
  colSpan?: number;
  /** Number of rows this cell spans. Standard HTML `<td>` attribute. */
  rowSpan?: number;
  /** 单元格内容。 */
  children?: TableContent;
  /** 普通 CSS 属性对象/数组，合并进内联样式（ADR-5）。 */
  xstyle?: XStyle;
  /**
   * Right-click actions rendered as a context menu around the cell content.
   */
  contextMenuActions?: TableContextActions;
}
