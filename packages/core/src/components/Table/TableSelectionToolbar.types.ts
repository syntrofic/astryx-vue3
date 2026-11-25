// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableSelectionToolbar.tsx（类型部分）

/** @file TableSelectionToolbar.types.ts — 选择动作栏 props（官方 `TableSelectionToolbarProps`）。 */

import type {CSSProperties} from 'vue';
import type {SpacingStep, XStyle} from '../../utils';
import type {TableContent} from './Table.types';

/** 与官方 `Toolbar` 对齐的尺寸（`ElementSize`）。 */
export type TableSelectionToolbarSize = 'sm' | 'md' | 'lg';

/** 与官方 `Section` 对齐的变体。 */
export type TableSelectionToolbarVariant = 'section' | 'transparent' | 'muted';

/**
 * 官方 `TableSelectionToolbarProps extends Omit<ToolbarProps, 'endContent' | 'label'>`。
 *
 * Vue 映射：
 * - `endContent` 被组件自身占用（选中计数 + 清除命令），不对外暴露；
 * - `label` 对外暴露为可选 prop（默认 `t('@astryx.table.selection.bulkActionsLabel')` = `'Bulk actions'`）；
 * - `children`（官方 Toolbar 的 startContent/centerContent）→ Vue 用 `startContent` /
 *   `centerContent` props 或 `#start` / `#center` 插槽提供；
 * - `renderSelectionLabel(selectedCount)` 函数型 prop 保留（Vue 中可返回 VNode）。
 */
export interface TableSelectionToolbarProps {
  /** Shared state returned by useTableSelectionState. */
  selection: TableSelectionStateLike;
  /** Accessible name for the toolbar. @default t('@astryx.table.selection.bulkActionsLabel') = 'Bulk actions' */
  label?: string;
  /** Override the visible selected-count content. */
  renderSelectionLabel?: (selectedCount: number) => TableContent;
  /** Visible label for the command that clears the complete selection. @default t('@astryx.table.selection.clearAll') = 'Unselect All' */
  clearLabel?: string;
  /** Toolbar size. @default 'sm' */
  size?: TableSelectionToolbarSize;
  /** Visual variant passed through to Section. @default 'muted' */
  variant?: TableSelectionToolbarVariant;
  /** Gap between items within each slot (spacing step). @default 1 */
  gap?: SpacingStep;
  /** Orientation of the toolbar. @default 'horizontal' */
  orientation?: 'horizontal' | 'vertical';
  /** Which sides should have divider borders (passed through to Section). */
  dividers?: ('top' | 'bottom' | 'start' | 'end')[];
  /** 普通 CSS 属性对象/数组（官方 Toolbar xstyle → Section 外层的内联样式）。 */
  xstyle?: XStyle;
  /** 调用方 style（官方 Toolbar `style` → Section 外层）。 */
  style?: CSSProperties | string;
  /** start 槽内容（官方 Toolbar `startContent`）。 */
  startContent?: TableContent;
  /** center 槽内容（官方 Toolbar `centerContent`）。 */
  centerContent?: TableContent;
}

/** `useTableSelectionState()` 返回的共享状态形状（避免对插件文件的运行时依赖）。 */
export interface TableSelectionStateLike {
  readonly selectedKeys: ReadonlySet<string>;
  readonly selectedCount: number;
  readonly hasSelection: boolean;
  clearSelection: () => void;
}
