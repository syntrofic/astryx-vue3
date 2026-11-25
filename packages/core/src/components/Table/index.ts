// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Table/index.ts 的导出集合。

/**
 * @file index.ts
 * @input Table 组件 + 8 个子组件 + 插件 hooks + 列工具
 * @output Table 全家桶公开导出（与官方 `src/Table/index.ts` 逐项对齐）
 * @position `@syntrofic/core/Table` 子路径入口。
 *
 * 样式：`table-selection-toolbar.css` 承载官方 Toolbar/Section 的布局声明（不在
 * `docs/specs/css/Table.json` 的声明面内，放 .vue 会被 parity:css 判为多余属性，
 * 与 ScrollableArea/Card/Section 的既有做法一致）。
 *
 * Vue 用法：
 * - 组件：`<Table :data :columns />` 或 children 模式（`<Table><TableHeader>…`）；
 * - 插件 hooks（选择/排序/分页等）返回 `TablePlugin`，传给 `<Table :plugins="{...}" />`；
 * - 原生属性（class/style/id/aria 与 data 属性/事件）经 attrs 透传到 `<table>`（官方同级语义）；
 * - `xstyle` 接受普通 CSS 属性对象/数组（ADR-5）。
 *
 * TEMP-PENDING 清单见 README §5 与 docs/parity/Table.md。
 */

import './table-selection-toolbar.css';

import Table from './Table.vue';
import TableRow from './TableRow.vue';
import TableCell from './TableCell.vue';
import TableHeaderCell from './TableHeaderCell.vue';
import TableHeader from './TableHeader.vue';
import TableBody from './TableBody.vue';
import TableFooter from './TableFooter.vue';
import TableSelectionToolbar from './TableSelectionToolbar.vue';

export {Table, TableRow, TableCell, TableHeaderCell, TableHeader, TableBody, TableFooter, TableSelectionToolbar};
export {TableContext, useTableContext} from './table-context';

// ---- 插件 hooks ----
export {
  useTableSelection,
  useTableSelectionState,
  useTableSortable,
  useTableSortableState,
  useTablePagination,
  paginateData,
  useTableColumnSettings,
  useTableColumnSettingsState,
  useTableColumnResize,
  useTableStickyColumns,
  useTableGroupedRows,
  useTableRowIndex,
  useTableInfiniteScroll,
  useTableRowStatus,
  useTableRowExpansion,
  useTableTreeData,
  useTableTreeState,
  useTableFiltering,
  useTableFilterState,
  toSearchFilters,
  useTableColumnsVirtualization,
  useTableRowsVirtualization,
} from './plugins';
export {useBaseTablePlugins} from './useBaseTablePlugins';
export {resolveContextActions} from './tableContextMenu';

// ---- 列工具 ----
export {
  proportional,
  pixel,
  generateColumns,
  resolveColumnWidths,
  DEFAULT_MIN_COLUMN_WIDTH,
} from './columnUtils';

// ---- 公共类型（对应官方 index.ts 的 type 导出段）----
export type {TableRowStatus, TableSemanticRowStatus} from './Table.types';
export type {
  TableColumn,
  TableColumnAlign,
  TableVerticalAlign,
  ColumnWidth,
  ProportionalWidth,
  PixelWidth,
  TablePlugin,
  TableContextAction,
  TableContextActions,
  TableRenderProps,
  HeaderRowRenderProps,
  HeaderCellRenderProps,
  BodyRowRenderProps,
  BodyCellRenderProps,
  ScrollWrapperRenderProps,
  BaseTableProps,
  TableRenderContext,
  TableRowContext,
  TablePluginRenderState,
  TableProps,
  TableDensity,
  TableDividers,
  TableTextOverflow,
  TableContextValue,
  TableSortableColumnConfig,
  TableRowPlacement,
  TableRowParity,
} from './Table.types';
export type {TableRowProps} from './TableRow.types';
export type {TableCellProps} from './TableCell.types';
export type {TableHeaderCellProps} from './TableHeaderCell.types';
export type {TableHeaderProps} from './TableHeader.types';
export type {TableBodyProps} from './TableBody.types';
export type {TableFooterProps} from './TableFooter.types';
export type {TableSelectionToolbarProps} from './TableSelectionToolbar.types';

// ---- 插件类型 ----
export type {
  UseTableSelectionConfig,
  UseTableSelectionStateConfig,
  UseTableSelectionStateResult,
  TableSelectionState,
} from './plugins/selection';
export type {
  UseTableSortableConfig,
  UseTableSortableStateConfig,
  UseTableSortableStateResult,
  TableSortComparator,
  TableSortDirection,
  TableSortEntry,
  TableSortState,
} from './plugins/sortable';
export type {UseTablePaginationConfig} from './plugins/pagination';
export type {
  UseTableColumnSettingsConfig,
  UseTableColumnSettingsStateConfig,
  UseTableColumnSettingsStateReturn,
  ColumnSettingsOption,
} from './plugins/columnSettings';
export type {UseTableColumnResizeConfig} from './plugins/columnResize';
export type {UseTableStickyColumnsConfig} from './plugins/stickyColumns';
export type {UseTableGroupedRowsConfig, UseTableGroupedRowsResult} from './plugins/misc';
export type {UseTableRowIndexConfig} from './plugins/misc';
export type {UseTableInfiniteScrollConfig} from './plugins/misc';
export type {UseTableRowStatusConfig, TableRowStatusColor} from './plugins/misc';
export type {UseTableRowExpansionConfig} from './plugins/misc';
export type {
  TableTreeRowMeta,
  UseTableTreeDataConfig,
  UseTableTreeStateConfig,
  UseTableTreeStateResult,
} from './plugins/misc';
export type {
  UseTableFilteringConfig,
  UseTableFilterStateResult,
  TableFilterState,
  TableFilterVariant,
  TableFilterValue,
  TableFilterFieldRef,
} from './plugins/filtering';
export type {
  UseTableColumnsVirtualizationConfig,
  UseTableRowsVirtualizationConfig,
  TableVirtualizationCapability,
} from './plugins/virtualization';
