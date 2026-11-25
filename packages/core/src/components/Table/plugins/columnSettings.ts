// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/plugins/columnSettings/{useTableColumnSettings,
// useTableColumnSettingsState}.tsx（128 + 266 行）

/**
 * @file plugins/columnSettings.ts
 * @input 全部列 / 激活列 key 顺序
 * @output useTableColumnSettingsState（状态 helpers）+ useTableColumnSettings（列过滤/重排插件）
 * @position Table 列设置插件；`useTableColumnSettingsState` 的返回值可直接喂给插件。
 */

import {toValue, type MaybeRefOrGetter} from 'vue';
import type {TableColumn, TablePlugin} from '../Table.types';

/** 列设置项（官方 `ColumnSettingsOption`）。 */
export interface ColumnSettingsOption<TColumnKey extends string = string> {
  /** Column key. */
  key: TColumnKey;
  /** Human-readable label shown in a settings UI. */
  label: string;
  /** Whether the column stays visible in the column picker. @default false */
  isAlwaysVisible?: boolean;
  /** Optional heading for the column in a grouped picker. */
  group?: string;
}

/** 列设置插件配置（官方 `UseTableColumnSettingsConfig`）。 */
export interface UseTableColumnSettingsStateConfig<
  TColumnKey extends string = string,
> {
  /** All available columns with metadata for the settings UI. */
  columns: ReadonlyArray<ColumnSettingsOption<TColumnKey>>;
  /** Currently active column keys, in display order. */
  activeColumnKeys: ReadonlyArray<TColumnKey>;
  /** Called when active columns change (toggle, reorder). */
  onChangeActiveColumnKeys: (keys: ReadonlyArray<TColumnKey>) => void;
  /** The default column set for "Reset to default" functionality. */
  defaultColumnKeys?: ReadonlyArray<TColumnKey>;
}

/** `useTableColumnSettings` 配置（官方同名类型 = state 配置）。 */
export type UseTableColumnSettingsConfig<TColumnKey extends string = string> =
  UseTableColumnSettingsStateConfig<TColumnKey>;

/** `useTableColumnSettingsState` 返回值（官方 `UseTableColumnSettingsStateReturn`）。 */
export interface UseTableColumnSettingsStateReturn<
  TColumnKey extends string = string,
> {
  /** Ready-to-use config for useTableColumnSettings. */
  columnSettingsConfig: UseTableColumnSettingsStateConfig<TColumnKey>;
  /** Currently active column keys. */
  activeColumnKeys: ReadonlyArray<TColumnKey>;
  /** Toggle a column's visibility. */
  toggleColumn: (key: TColumnKey) => void;
  /** Check whether a column is visible. */
  isColumnActive: (key: TColumnKey) => boolean;
  /** Check whether a column can be toggled in the picker. */
  isColumnToggleable: (key: TColumnKey) => boolean;
  /** Show every configured column in its declared order. */
  showAllColumns: () => void;
  /** Replace the visible keys, retaining all always-visible columns. */
  setActiveColumnKeys: (keys: string[]) => void;
  /** Reset to default (or all) columns. */
  resetToDefault: () => void;
}

/**
 * 列设置状态 helpers：可见性切换 / 重排 / 恢复默认。
 */
export function useTableColumnSettingsState<
  TColumnKey extends string = string,
>(
  input: MaybeRefOrGetter<UseTableColumnSettingsStateConfig<TColumnKey>>,
): UseTableColumnSettingsStateReturn<TColumnKey> {
  const config = () => toValue(input);
  const isColumnToggleable = (key: TColumnKey) =>
    !config().columns.some(column => column.key === key && column.isAlwaysVisible);
  return {
    get columnSettingsConfig() { return config(); },
    get activeColumnKeys() { return config().activeColumnKeys; },
    isColumnActive: key => config().activeColumnKeys.includes(key),
    isColumnToggleable,
    toggleColumn(key: TColumnKey) {
      const {columns, activeColumnKeys, onChangeActiveColumnKeys} = config();
      if (columns.some(column => column.key === key && column.isAlwaysVisible)) return;
      onChangeActiveColumnKeys(activeColumnKeys.includes(key)
        ? activeColumnKeys.filter(activeKey => activeKey !== key)
        : [...activeColumnKeys, key]);
    },
    showAllColumns() {
      const {columns, onChangeActiveColumnKeys} = config();
      onChangeActiveColumnKeys(columns.map(column => column.key));
    },
    setActiveColumnKeys(keys: string[]) {
      const {columns, onChangeActiveColumnKeys} = config();
      const selected = new Set(keys);
      for (const column of columns) {
        if (column.isAlwaysVisible) selected.add(column.key);
      }
      onChangeActiveColumnKeys([...selected] as TColumnKey[]);
    },
    resetToDefault() {
      const {columns, defaultColumnKeys, onChangeActiveColumnKeys} = config();
      onChangeActiveColumnKeys(defaultColumnKeys ? [...defaultColumnKeys] : columns.map(column => column.key));
    },
  };
}

/**
 * useTableColumnSettings — 按激活列 key 过滤并重排列定义。
 */
export function useTableColumnSettings<
  T extends Record<string, unknown> = Record<string, unknown>,
  TColumnKey extends string = string,
>(
  config: MaybeRefOrGetter<UseTableColumnSettingsConfig<TColumnKey>>,
): TablePlugin<T> {
  return {
    transformColumns(columns: TableColumn<T>[]): TableColumn<T>[] {
      const {activeColumnKeys} = toValue(config);
      const activeSet = new Set(activeColumnKeys);
      const orderMap = new Map(
        activeColumnKeys.map((key, index) => [key, index]),
      );
      return columns
        .filter(column => activeSet.has(column.key as TColumnKey))
        .sort(
          (a, b) =>
            (orderMap.get(a.key as TColumnKey) ?? Infinity) -
            (orderMap.get(b.key as TColumnKey) ?? Infinity),
        );
    },
  };
}
