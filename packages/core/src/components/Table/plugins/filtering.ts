// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of @astryxdesign/core Table/plugins/filtering.

import {h, shallowRef} from 'vue';
import type {
  FilterValue,
  OperatorValue,
  PowerSearchConfig,
  PowerSearchField,
  PowerSearchFilter,
} from '../../PowerSearch/PowerSearch.types';
import {proportional} from '../columnUtils';
import type {
  TableFilterFieldRef,
  TableFilterState,
  TableFilterValue,
  TableFilterVariant,
  TablePlugin,
} from '../Table.types';
import TableFilterSlot from './TableFilterSlot.vue';

export type {
  TableFilterFieldRef,
  TableFilterState,
  TableFilterValue,
  TableFilterVariant,
};

/** Existing Vue aliases for the PowerSearch filter contract. */
export type PowerSearchConfigLike = Pick<PowerSearchConfig, 'fields'>;
export type PowerSearchFilterLike = PowerSearchFilter;

export interface UseTableFilterStateResult {
  filters: TableFilterState;
  onFilterChange: (key: string, value: TableFilterValue | null) => void;
  clearAll: () => void;
}

export function useTableFilterState(
  initialState?: TableFilterState,
): UseTableFilterStateResult {
  const filters = shallowRef<TableFilterState>(initialState ?? {});
  return {
    get filters() {
      return filters.value;
    },
    onFilterChange: (key, value) => {
      const next = {...filters.value};
      if (value == null) delete next[key];
      else next[key] = value;
      filters.value = next;
    },
    clearAll: () => {
      filters.value = {};
    },
  };
}

export interface UseTableFilteringConfig {
  /** Current filter state — map from column key to filter value. */
  filters: TableFilterState;
  /** Called when the user changes a filter value. `null` clears the filter. */
  onFilterChange: (key: string, value: TableFilterValue | null) => void;
  /**
   * PowerSearch configuration that defines the available filter fields.
   * Columns reference fields by key; the plugin resolves the operator's
   * value type and renders the matching control.
   */
  searchConfig: PowerSearchConfig;
  /** Display variant for the filter UI. @default 'popover' */
  variant?: TableFilterVariant;
}

function resolveOperator(field: PowerSearchField, key?: string) {
  const operatorKey = key || field.defaultOperator;
  return operatorKey
    ? field.operators.find(operator => operator.key === operatorKey)
    : field.operators[0];
}

function resolveColumnFilter(
  filter: TableFilterFieldRef | string | undefined,
  searchConfig: PowerSearchConfigLike | undefined,
) {
  if (!filter || !searchConfig) return undefined;
  const fieldKey = typeof filter === 'string' ? filter : filter.field;
  const field = searchConfig.fields.find(candidate => candidate.key === fieldKey);
  if (!field) return undefined;
  const operator = resolveOperator(field, typeof filter === 'string' ? undefined : filter.operator);
  if (operator) return {field, operator};
  return undefined;
}

export function useTableFiltering<
  T extends Record<string, unknown>,
>(config: UseTableFilteringConfig): TablePlugin<T> {
  return {
    transformColumns: config.variant === 'inline' || config.variant === 'inline-compact'
      ? columns => columns.map(column =>
          column.filter != null && column.width == null
            ? {...column, width: proportional(1)}
            : column,
        )
      : undefined,
    transformHeaderCell(props, column) {
      const variant = config.variant ?? 'popover';
      const resolved = resolveColumnFilter(column.filter, config.searchConfig);
      if (!resolved && variant === 'popover') return props;

      const filter = h(TableFilterSlot, {
        key: `filter-${column.key}`,
        variant,
        operatorValue: resolved?.operator.value,
        readValue: () => config.filters[column.key] ?? null,
        onCommit: (value: TableFilterValue | null) => config.onFilterChange(column.key, value),
        header: typeof column.header === 'string' ? column.header : column.key,
      });
      if (variant === 'popover') {
        // The label truncates independently. Keep the IconButton touch target
        // reachable where it extends beyond a narrow column's header.
        return {...props, xstyle: [...props.xstyle, {overflow: 'visible'}], after: [props.after, filter]};
      }
      return {...props, below: [props.below, filter]};
    },
  };
}

/** Converts the table's scalar values into the same filter models used by PowerSearch. */
export function toSearchFilters<_T extends Record<string, unknown>>(
  filters: TableFilterState,
  columns: ReadonlyArray<{key: string; filter?: TableFilterFieldRef | string}>,
  searchConfig: PowerSearchConfig,
): PowerSearchFilter[] {
  const result: PowerSearchFilter[] = [];
  for (const column of columns) {
    const value = filters[column.key];
    if (value == null) continue;
    const resolved = resolveColumnFilter(column.filter, searchConfig);
    if (!resolved) continue;
    const {field, operator} = resolved;
    const filterValue = tableValueToFilterValue(value, operator.value);
    if (filterValue) result.push({field: field.key, operator: operator.key, value: filterValue});
  }
  return result;
}

function tableValueToFilterValue(
  value: TableFilterValue,
  operator: OperatorValue,
): FilterValue | undefined {
  const {type} = operator;
  switch (type) {
    case 'string':
    case 'enum':
    case 'time':
      return typeof value === 'string' ? {type, value} : undefined;
    case 'integer':
    case 'float':
      return typeof value === 'number' ? {type, value} : undefined;
    case 'enum_list':
    case 'string_list':
      return Array.isArray(value) ? {type, value} : undefined;
    case 'date_absolute':
      return typeof value === 'string'
        ? {type, unixSeconds: Math.floor(new Date(value).getTime() / 1000)}
        : undefined;
    case 'entity_list':
      return Array.isArray(value)
        ? {type, value: value.map(id => ({id, label: id}))}
        : undefined;
    case 'nested':
    case 'empty':
    case 'date_relative':
    case 'date_range':
    case 'custom':
      return undefined;
  }
}
