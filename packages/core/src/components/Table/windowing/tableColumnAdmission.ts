// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17：
//   src/Table/tablePinnedColumnRuns.ts（54 行，第一方插件声明固定列段）
//   src/Table/tableColumnAdmission.ts（70 行，固定高度列准入）

/**
 * @file tableColumnAdmission.ts
 * @input 会固定列的第一方插件 + 解析后的列
 * @output 最宽的固定起始/结束列段；列是否有「固定高度」准入
 * @position 固定列插件与列窗口化共享；Table 本身不读取。
 *
 * 语义与官方一致：
 * - 插件通过 `registerPinnedColumnRuns` 声明自己的固定段，Table 不用读插件配置；
 * - 列窗口化保持固定段挂载；
 * - 只有 `renderCell == null`（默认渲染器）的列才有固定高度准入，自定义
 *   渲染器可能换行/变高，因此不做窗口化。
 *
 * 与官方差异：官方用 `sharedRealm` 的共享 WeakMap；Vue 版是模块级 WeakMap
 * （登记于 docs/parity/Table.md）。
 */

import type {TableColumn} from '../Table.types';

/** Column counts in the pinned start and end runs. */
export interface PinnedColumnRuns {
  startCount: number;
  endCount: number;
}

type PinnedRunResolver = (
  columns: ReadonlyArray<TableColumn<Record<string, unknown>>>,
) => PinnedColumnRuns;

const pinnedRunResolvers = new WeakMap<object, PinnedRunResolver>();

/**
 * Lets a first-party plugin that pins columns tell Table its pinned runs, so
 * column windowing keeps them mounted without reading the plugin's config.
 */
export function registerPinnedColumnRuns(
  plugin: object,
  resolve: PinnedRunResolver,
): void {
  pinnedRunResolvers.set(plugin, resolve);
}

/** The widest pinned start and end runs that the plugins declare. */
export function resolvePinnedColumnRuns<T extends Record<string, unknown>>(
  plugins: ReadonlyArray<object>,
  columns: ReadonlyArray<TableColumn<T>>,
): PinnedColumnRuns {
  let startCount = 0;
  let endCount = 0;
  for (const plugin of plugins) {
    const runs = pinnedRunResolvers.get(plugin)?.(
      columns as ReadonlyArray<TableColumn<Record<string, unknown>>>,
    );
    if (runs != null) {
      startCount = Math.max(startCount, runs.startCount);
      endCount = Math.max(endCount, runs.endCount);
    }
  }
  return {startCount, endCount};
}

/**
 * Fixed-height columns an extension has admitted: the default renderer, or a
 * first-party structural renderer registered through
 * `registerFixedHeightColumn` (官方 `tableColumnAdmission.ts`)。
 */
const heightSafe = new WeakMap<object, boolean>();
const logicalRenderers = new WeakMap<
  object,
  (logicalIndex: number) => unknown
>();

/** Admits a first-party column to fixed-height windowing. */
export function registerFixedHeightColumn<T extends Record<string, unknown>>(
  column: TableColumn<T>,
  isCompatible = true,
  renderLogicalPosition?: (logicalIndex: number) => unknown,
): void {
  heightSafe.set(column, isCompatible);
  if (renderLogicalPosition != null) {
    logicalRenderers.set(column, renderLogicalPosition);
  }
}

/**
 * Whether a column admits fixed-height windowing: a default renderer, or one
 * an extension registered as height-safe.
 */
export function isFixedHeightColumn<T extends Record<string, unknown>>(
  column: TableColumn<T>,
): boolean {
  return column.renderCell == null || heightSafe.get(column) === true;
}

/** 该列按逻辑行位置渲染内容的函数（官方 `getLogicalPositionRenderer`）。 */
export function getLogicalPositionRenderer<T extends Record<string, unknown>>(
  column: TableColumn<T>,
): ((logicalIndex: number) => unknown) | undefined {
  return logicalRenderers.get(column);
}

/** 固定列 key 段 → 固定列数（start 取含最大索引 +1，end 取最前索引到末列）。 */
export function resolvePinnedKeysRuns(
  columns: ReadonlyArray<{key: string}>,
  startKeys: ReadonlyArray<string>,
  endKeys: ReadonlyArray<string>,
): PinnedColumnRuns {
  let startCount = 0;
  let lastStartIndex = -1;
  let firstEndIndex = -1;
  columns.forEach((column, index) => {
    if (startKeys.includes(column.key)) {
      lastStartIndex = Math.max(lastStartIndex, index);
    }
    if (firstEndIndex === -1 && endKeys.includes(column.key)) {
      firstEndIndex = index;
    }
  });
  if (lastStartIndex >= 0) {
    startCount = lastStartIndex + 1;
  }
  // 与官方 countPinnedRuns 一致：同列/重叠区间归 start，end 段只能从
  // start 段之后开始计数；否则 start+end 会重复覆盖同一批列。
  const endCount =
    firstEndIndex >= 0
      ? Math.max(0, columns.length - Math.max(firstEndIndex, startCount))
      : 0;
  return {startCount, endCount};
}
