// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableContext.ts
//           + src/Table/TableRowPlacementContext.ts

/**
 * @file table-context.ts
 * @input Vue provide/inject（ADR-5 / ADR-6：React Context → inject/provide）
 * @output TableContext / TableRowPlacementContext 注入键、默认值、辅助函数
 * @position Context 层；连接 Table（provider）与 TableRow/TableCell/TableHeaderCell（consumer）。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {computed, inject, type ComputedRef} from 'vue';
import type {
  TableContextValue,
  TableRowPlacement,
  TableRowParity,
} from './Table.types';

/**
 * Table 的外观上下文。官方 `createLayerScopedContext(..., null)`：
 * 没有 Table 祖先时子组件读到 `null` 并渲染「无样式裸元素」。
 */
export const TableContext = createLayerScopedContext<ComputedRef<TableContextValue | null> | null>(
  'TableContext',
  1,
  null,
);

/** 读取 TableContext 的响应式引用；无 Table 祖先时恒为 null（官方语义）。 */
export function useTableContextRef(): ComputedRef<TableContextValue | null> {
  const context = inject(TableContext, null);
  return context ?? computed(() => null);
}

/** 读取 TableContext 的当前值；无 Table 祖先时返回 null（官方语义）。 */
export function useTableContext(): TableContextValue | null {
  return useTableContextRef().value;
}

// =============================================================================
// TableRowPlacementContext
// =============================================================================

/** Outside any body: header rows, footer rows, and rows of nested tables. */
export const NOT_BODY_ROW: TableRowPlacement = {
  isBodyRow: false,
  parity: null,
};

/** A body row whose position Core cannot count for sure. */
export const BODY_ROW_UNCOUNTED: TableRowPlacement = {
  isBodyRow: true,
  parity: null,
};

export const ODD_BODY_ROW: TableRowPlacement = {
  isBodyRow: true,
  parity: 'odd',
};

export const EVEN_BODY_ROW: TableRowPlacement = {
  isBodyRow: true,
  parity: 'even',
};

/** The placement of the body row at a 0-based position. */
export function bodyRowPlacement(index: number): TableRowPlacement {
  return index % 2 === 0 ? ODD_BODY_ROW : EVEN_BODY_ROW;
}

/**
 * 行位置上下文。官方 `createLayerScopedContext('TableRowPlacementContext', 1, NOT_BODY_ROW)`；
 * Vue 的 `inject` 默认值即等价语义。
 */
export const TableRowPlacementContext = createLayerScopedContext<TableRowPlacement>(
  'TableRowPlacementContext',
  1,
  NOT_BODY_ROW,
);

/** 读取行位置（默认 NOT_BODY_ROW）。 */
export function useTableRowPlacement(): TableRowPlacement {
  return inject(TableRowPlacementContext, NOT_BODY_ROW);
}

export type {TableRowParity};
