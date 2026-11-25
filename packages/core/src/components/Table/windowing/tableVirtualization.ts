// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17：
//   src/Table/plugins/virtualization/useTableRowsVirtualization.ts（81 行）
//   src/Table/plugins/virtualization/useTableColumnsVirtualization.ts（53 行）
//   src/Table/tableColumnWindowing.ts 的 capability 解析部分（type-only 适配）

/**
 * @file tableVirtualization.ts
 * @input 行高 / 视口种子几何
 * @output 不透明的 `TableVirtualizationCapability` + 私有读取函数 + 列表解析
 * @position Table 窗口化能力的共享定义层：`plugins/virtualization.ts` 的公开
 *   hooks 与 Table 的消费方都从这里读取，避免循环依赖。
 *
 * 与官方语义一致：
 * - 能力对象是**纯几何意图**（声明行高 / 首帧视口高度），不携带数据切片、
 *   渲染器、滚动句柄或插件；
 * - 通过登记的符号识别固定版行、列能力和 Vue 复制件；
 * - Table 校验几何与全部逻辑输入；非法组合退回全量渲染。
 */

import {sharedKey} from '../../../utils/sharedRealm';

/** 行窗口化配置（官方 `UseTableRowsVirtualizationConfig`）。 */
export interface UseTableRowsVirtualizationConfig {
  /**
   * Total body-row pitch, including padding and collapsed borders, in CSS
   * pixels. Rows never measure shorter. When every mounted row measures
   * taller, as with enlarged text, windowing uses the measured height.
   */
  rowHeight: number;
  /**
   * The viewport height in CSS pixels that the first window plans for, on
   * the server and before the viewport is measured. It does not size the
   * Table: the Table takes its height from its parent.
   */
  initialViewportHeight: number;
}

/** 列窗口化配置（官方 `UseTableColumnsVirtualizationConfig`）。 */
export interface UseTableColumnsVirtualizationConfig {
  /**
   * The inline viewport width in CSS pixels that the first window plans for,
   * on the server and before the viewport is measured. It does not size the
   * Table.
   */
  initialViewportWidth: number;
}

/** 列能力携带的值（官方 `TableColumnsCapabilityValue` 去掉 React Window 组件）。 */
export interface TableColumnsCapabilityValue {
  initialViewportWidth: number;
}

/**
 * Geometry intent, not a data slice, renderer, scroll handle or plugin.
 *
 * 类型品牌与固定版共享，运行时从登记的符号读取能力值。
 */
export interface TableVirtualizationCapability {
  /** 仅用于类型层：运行时不存在，防止普通对象被当作能力。 */
  readonly '@astryxdesign/core/table-virtualization/v1': never;
}

const ROWS_CAPABILITY = sharedKey('table/virtualization-capability', 1);
const LEGACY_ROWS_CAPABILITY = Symbol.for('syntrofic/table/rows-virtualization-capability/v1');
const ASTRYX_COLUMNS_CAPABILITY = sharedKey('table/columns-virtualization-capability', 1);
// Vue 列窗口由 Table 自己渲染。固定版列协议还要求其框架的渲染器。
const COLUMNS_CAPABILITY = Symbol.for(
  'syntrofic/table/columns-virtualization-capability/v1',
);

/** 行能力对象的值，或其它任意值的 `undefined`。 */
export function getTableRowsVirtualizationConfig(
  capability: unknown,
): Readonly<UseTableRowsVirtualizationConfig> | undefined {
  if (typeof capability !== 'object' || capability === null) {
    return undefined;
  }
  const values = capability as Record<symbol, unknown>;
  const value = values[ROWS_CAPABILITY] ?? values[LEGACY_ROWS_CAPABILITY];
  return typeof value === 'object' && value !== null
    ? (value as Readonly<UseTableRowsVirtualizationConfig>)
    : undefined;
}

/** 列能力对象的值，或其它任意值的 `undefined`。 */
export function getTableColumnsVirtualizationConfig(
  capability: unknown,
): Readonly<TableColumnsCapabilityValue> | undefined {
  if (typeof capability !== 'object' || capability === null) {
    return undefined;
  }
  const values = capability as Record<symbol, unknown>;
  const value = values[COLUMNS_CAPABILITY] ?? values[ASTRYX_COLUMNS_CAPABILITY];
  return typeof value === 'object' && value !== null
    ? (value as Readonly<TableColumnsCapabilityValue>)
    : undefined;
}

/** 由行配置构造能力对象（内部；公开入口是 `useTableRowsVirtualization`）。 */
export function createTableRowsVirtualizationCapability(
  config: UseTableRowsVirtualizationConfig,
): TableVirtualizationCapability {
  return Object.freeze({
    [ROWS_CAPABILITY]: Object.freeze({...config}),
  }) as unknown as TableVirtualizationCapability;
}

/** 由列配置构造能力对象（内部；公开入口是 `useTableColumnsVirtualization`）。 */
export function createTableColumnsVirtualizationCapability(
  config: UseTableColumnsVirtualizationConfig,
): TableVirtualizationCapability {
  return Object.freeze({
    [COLUMNS_CAPABILITY]: Object.freeze({...config}),
  }) as unknown as TableVirtualizationCapability;
}

export interface ResolvedTableVirtualization {
  rows?: TableVirtualizationCapability;
  columns?: Readonly<TableColumnsCapabilityValue>;
  /** Why the value cannot window at all. */
  invalidReason?: string;
}

/** One capability, or a list with at most one per axis. */
export function resolveTableVirtualization(
  value: unknown,
): ResolvedTableVirtualization {
  const resolved: ResolvedTableVirtualization = {};
  const items = Array.isArray(value) ? value : value == null ? [] : [value];
  for (const item of items) {
    const columns = getTableColumnsVirtualizationConfig(item);
    if (getTableRowsVirtualizationConfig(item) != null && resolved.rows == null) {
      resolved.rows = item as TableVirtualizationCapability;
    } else if (columns != null && resolved.columns == null) {
      resolved.columns = columns;
    } else {
      return {
        invalidReason:
          'virtualization is not a value from useTableRowsVirtualization or useTableColumnsVirtualization, or a virtualization list with at most one of each',
      };
    }
  }
  return resolved;
}

/**
 * 行几何是否可形成有限窗口（官方用 `calculateListWindow` 的 null 判定）。
 * 这里只做声明几何校验，不读 DOM。
 */
export function hasValidRowWindowGeometry(
  config: Readonly<UseTableRowsVirtualizationConfig>,
): boolean {
  return (
    Number.isFinite(config.rowHeight) &&
    config.rowHeight > 0 &&
    Number.isFinite(config.initialViewportHeight) &&
    config.initialViewportHeight > 0
  );
}
