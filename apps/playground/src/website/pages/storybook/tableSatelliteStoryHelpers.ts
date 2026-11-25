// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type Component, type VNode, type VNodeChild} from 'vue';
import {Table, useTableColumnResize, useTableSelection, useTableSelectionState, useTableSortable, useTableSortableState,
  type TableColumn, type TablePlugin, type TableSortState,
} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';

export function story(name: string, setup: (attrs: Record<string, unknown>) => () => VNode, options: Partial<Fixture> = {}): Fixture {
  return {name, ...options, view: defineComponent({
    name, inheritAttrs: false, setup(_props, {attrs}) { return setup(attrs); },
  })};
}

export function table<T extends Record<string, unknown>>(data: T[], columns: TableColumn<T>[], plugins: Record<string, TablePlugin<T>>, props: Record<string, unknown> = {}) {
  // The SFC has one runtime constructor for all row types. The helper checks the
  // agreement of rows, columns and plugins before passing them to that constructor.
  return h(Table as Component, {data, columns, idKey: 'id', plugins, ...props});
}

export function frame(children: VNodeChild[], maxWidth = 600) {
  return h('div', {style: {maxWidth: maxWidth + 'px'}}, children);
}

export function note(text: string) {
  return h('p', {style: {marginBottom: '8px', fontSize: '14px', color: 'var(--color-text-secondary)'}}, text);
}

export function select<T extends Record<string, unknown>>(data: () => T[], idKey: keyof T & string = 'id') {
  const selected = ref<ReadonlySet<string>>(new Set());
  const {selectionConfig, selectionState} = useTableSelectionState<T>({
    get data() { return data(); },
    idKey,
    get selectedKeys() { return selected.value; },
    setSelectedKeys(next) { selected.value = typeof next === 'function' ? next(selected.value) : next; },
  });
  return {selected, selectionState, plugin: useTableSelection(selectionConfig)};
}

export function sort<T extends Record<string, unknown>>(data: () => T[], initial: TableSortState = []) {
  const state = useTableSortableState<T>({get data() { return data(); }, defaultSort: initial});
  const plugin = useTableSortable<T>({
    get sort() { return state.sort; },
    onSortChange(next) { state.sortConfig.onSortChange(next); },
  });
  return {state, plugin};
}

export function resize<T extends Record<string, unknown>>(columns: TableColumn<T>[], limits: {minWidth?: number; maxWidth?: number} = {}) {
  const widths = ref<Record<string, number>>({});
  const plugin = useTableColumnResize<T>({
    columns: columns as unknown as TableColumn<Record<string, unknown>>[],
    get columnWidths() { return widths.value; },
    onColumnResizeEnd(updates) { widths.value = {...widths.value, ...updates}; },
    ...limits,
  });
  return {widths, plugin};
}
