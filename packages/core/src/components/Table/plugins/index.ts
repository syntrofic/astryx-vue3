// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Table/index.ts 的插件导出集合。

/**
 * @file plugins/index.ts
 * @input 各插件模块
 * @output Table 插件公开导出（与官方 index.ts 的插件段一致）
 * @position 内部聚合入口；`../index.ts` 从这里 re-export。
 */

export {
  useTableColumnResize,
  type UseTableColumnResizeConfig,
} from './columnResize';
export {
  useTableColumnSettings,
  useTableColumnSettingsState,
  type UseTableColumnSettingsConfig,
  type UseTableColumnSettingsStateConfig,
  type UseTableColumnSettingsStateReturn,
  type ColumnSettingsOption,
} from './columnSettings';
export {
  useTableFiltering,
  useTableFilterState,
  toSearchFilters,
  type UseTableFilteringConfig,
  type UseTableFilterStateResult,
  type PowerSearchConfigLike,
  type PowerSearchFilterLike,
} from './filtering';
export {
  useTableGroupedRows,
  type UseTableGroupedRowsConfig,
  type UseTableGroupedRowsResult,
} from './misc';
export {
  useTableInfiniteScroll,
  type UseTableInfiniteScrollConfig,
  useTableRowExpansion,
  type UseTableRowExpansionConfig,
  useTableRowIndex,
  type UseTableRowIndexConfig,
  useTableRowStatus,
  type UseTableRowStatusConfig,
  type TableRowStatusColor,
  useTableTreeData,
  useTableTreeState,
  type TableTreeRowMeta,
  type UseTableTreeDataConfig,
  type UseTableTreeStateConfig,
  type UseTableTreeStateResult,
} from './misc';
export {
  useTablePagination,
  paginateData,
  type UseTablePaginationConfig,
} from './pagination';
export {
  useTableSelection,
  useTableSelectionState,
  type UseTableSelectionConfig,
  type UseTableSelectionStateConfig,
  type UseTableSelectionStateResult,
  type TableSelectionState,
} from './selection';
export {
  useTableSortable,
  useTableSortableState,
  type TableSortComparator,
  type TableSortDirection,
  type TableSortEntry,
  type TableSortState,
  type UseTableSortableConfig,
  type UseTableSortableStateConfig,
  type UseTableSortableStateResult,
} from './sortable';
export {
  useTableStickyColumns,
  type UseTableStickyColumnsConfig,
} from './stickyColumns';
export {
  useTableColumnsVirtualization,
  useTableRowsVirtualization,
  type UseTableColumnsVirtualizationConfig,
  type UseTableRowsVirtualizationConfig,
  type TableVirtualizationCapability,
} from './virtualization';
