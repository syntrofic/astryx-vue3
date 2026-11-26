// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/{tableIdentity.ts,internByIdentity.ts,
// useBaseTablePlugins.ts 的排序部分, tableRowContextUsage.ts 的精简}

/**
 * @file table-internals.ts
 * @input Table 数据 / 插件数组
 * @output 行身份解析、插件排序与 transform 管线、数组身份驻留
 * @position Table 内部工具（非公开导出）；Table.vue 与插件实现共用。
 */

import {devError} from '../../composables/devWarning';
import type {
  TablePlugin,
  TableRenderContext,
  TableRowContext,
} from './Table.types';

// =============================================================================
// Row identity（官方 tableIdentity.ts）
// =============================================================================

export interface RowIdentity {
  key: string | number | undefined;
  reactKey: string | number;
  identityStatus: TableRowContext['identityStatus'];
}

export function resolveTableIdentity<T extends Record<string, unknown>>(
  data: ReadonlyArray<T>,
  idKey: (keyof T & string) | ((item: T) => string | number) | undefined,
  usesCanonicalIdentity: boolean,
): RowIdentity[] {
  const counts = new Map<string | number, number>();
  const rows = data.map((item, index): RowIdentity => {
    if (!usesCanonicalIdentity) {
      const key =
        idKey == null
          ? index
          : typeof idKey === 'function'
            ? idKey(item)
            : String(item[idKey]);
      return {key, reactKey: key, identityStatus: 'valid'};
    }
    if (idKey == null) {
      return {
        key: undefined,
        reactKey: `invalid:${index}`,
        identityStatus: 'missing',
      };
    }
    let raw: unknown;
    try {
      raw = typeof idKey === 'function' ? idKey(item) : item[idKey];
    } catch {
      return {
        key: undefined,
        reactKey: `invalid:${index}`,
        identityStatus: 'invalid',
      };
    }
    if (
      typeof raw !== 'string' &&
      (typeof raw !== 'number' || !Number.isFinite(raw))
    ) {
      return {
        key: undefined,
        reactKey: `invalid:${index}`,
        identityStatus: 'invalid',
      };
    }
    const key = typeof idKey === 'function' ? raw : String(raw);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return {
      key,
      reactKey: `${typeof key === 'number' ? 'n' : 's'}:${key}`,
      identityStatus: 'valid',
    };
  });
  if (!usesCanonicalIdentity) {
    return rows;
  }
  return rows.map((row, index) =>
    row.key != null && (counts.get(row.key) ?? 0) > 1
      ? {...row, identityStatus: 'duplicate', reactKey: `duplicate:${index}`}
      : row,
  );
}

export function resolveTableAdmission<T extends Record<string, unknown>>(
  plugins: ReadonlyArray<TablePlugin<T>>,
): {rowModel: TableRenderContext['rowModel']} {
  const modifier = plugins.find(
    plugin =>
      plugin.rowModel !== 'flat' &&
      (plugin.rowModel != null ||
        plugin.transformBodyRow != null ||
        plugin.transformBodyCell != null),
  );
  const rowModel = modifier?.rowModel ?? (modifier ? 'custom' : 'flat');
  return {rowModel};
}

// =============================================================================
// internByIdentity（官方 internByIdentity.ts，逐行移植）
// =============================================================================

interface InternNode {
  readonly next: WeakMap<object, InternNode>;
  array?: ReadonlyArray<object>;
}

const internRoot: InternNode = {next: new WeakMap()};

/** Returns the first array seen that holds the same objects as `items`, in the same order. */
export function internByIdentity<T extends object>(items: T[]): T[] {
  let node = internRoot;
  for (const item of items) {
    let child = node.next.get(item);
    if (child === undefined) {
      child = {next: new WeakMap()};
      node.next.set(item, child);
    }
    node = child;
  }
  node.array ??= items.slice();
  return node.array as T[];
}

// =============================================================================
// 插件排序（官方 useBaseTablePlugins.ts 的核心）
// =============================================================================

/** Canonical ordering for first-party plugin names. */
export const PLUGIN_ORDER: ReadonlyArray<string> = [
  'columnSettings',
  'sort',
  'tree',
  'selection',
  'pagination',
];

const PLUGIN_ORDER_MAP = new Map(PLUGIN_ORDER.map((name, index) => [name, index]));

/** 命名插件 record → 官方顺序的数组（未知插件按 record 顺序排在已知插件之后）。 */
export function sortNamedPlugins<T extends Record<string, unknown>>(
  userPlugins: Record<string, TablePlugin<T>> | undefined,
): TablePlugin<T>[] {
  if (userPlugins == null) return [];
  const unknownBase = PLUGIN_ORDER.length;
  return Object.entries(userPlugins)
    .map(([name, plugin], index) => ({name, plugin, index}))
    .sort((a, b) => {
      const orderA = PLUGIN_ORDER_MAP.get(a.name) ?? unknownBase;
      const orderB = PLUGIN_ORDER_MAP.get(b.name) ?? unknownBase;
      if (orderA !== orderB) return orderA - orderB;
      return a.index - b.index;
    })
    .map(({plugin}) => plugin);
}

// =============================================================================
// Transform 管线（官方 BaseTable.tsx 的 applyPlugins / applyRowPlugins）
// =============================================================================

/**
 * Run a value through a pipeline of plugin transform functions.
 * 单个插件抛错时跳过该插件并上报（官方行为：devError 含插件序号，生产也输出）。
 */
export function applyPlugins<TPlugin, TProps, TArgs extends unknown[]>(
  plugins: TPlugin[],
  getter: (
    plugin: TPlugin,
  ) => ((props: TProps, ...args: TArgs) => TProps) | undefined,
  initial: TProps,
  ...args: TArgs
): TProps {
  return plugins.reduce<TProps>((acc, plugin, index) => {
    const transform = getter(plugin);
    if (!transform) return acc;
    try {
      return transform(acc, ...args);
    } catch (error) {
      devError('Table', `Plugin at index ${index} threw in transform:`, error);
      return acc;
    }
  }, initial);
}

/** Row-level transform：把行上下文追加到参数末尾（官方 applyRowPlugins）。 */
export function applyRowPlugins<
  T extends Record<string, unknown>,
  TProps,
  TArgs extends unknown[],
>(
  plugins: TablePlugin<T>[],
  getter: (
    plugin: TablePlugin<T>,
  ) =>
    | ((props: TProps, ...args: [...TArgs, TableRowContext?]) => TProps)
    | undefined,
  initial: TProps,
  context: TableRowContext,
  ...args: TArgs
): TProps {
  return applyPlugins(
    plugins,
    plugin => {
      const transform = getter(plugin);
      return transform == null
        ? undefined
        : (props: TProps, ...values: TArgs) => transform(props, ...values, context);
    },
    initial,
    ...args,
  );
}
