// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableHeader.tsx（类型部分）

/** @file TableHeader.types.ts — `<thead>` 包装组件的 props（官方 `TableHeaderProps`）。 */

import type {XStyle} from '../../utils';
import type {TableContent} from './Table.types';

/** 官方 `TableHeaderProps extends BaseProps<HTMLTableSectionElement>`。 */
export interface TableHeaderProps {
  /** Additional classes on the native table element. */
  className?: string;
  /** 行内容（官方 `children: ReactNode`）。 */
  children?: TableContent;
  /** 普通 CSS 属性对象/数组，合并进内联样式（ADR-5）。 */
  xstyle?: XStyle;
}
