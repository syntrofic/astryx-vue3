// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableRow.tsx（类型部分）

/** @file TableRow.types.ts — `<tr>` 包装组件的 props（官方 `TableRowProps`）。 */

import type {XStyle} from '../../utils';
import type {VueRef} from '../../composables/useMergedRefs';
import type {TableContent} from './Table.types';

/** Props for TableRow — thin `<tr>` wrapper */
export interface TableRowProps {
  /** Additional classes on the native table element. */
  className?: string;
  /** 单元格内容（官方 `children: ReactNode`）。 */
  children?: TableContent;
  /** Receives the native row element. */
  elementRef?: VueRef<HTMLTableRowElement>;
  /** 普通 CSS 属性对象/数组，合并进内联样式（ADR-5）。 */
  xstyle?: XStyle;
  /**
   * Whether this row is the header row. Header rows skip the striped/hover
   * row styling (which is only meant for body rows).
   * @default false
   */
  isHeaderRow?: boolean;
}
