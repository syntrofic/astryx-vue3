// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/plugins/sortable/{useTableSortable,
// useTableSortableState}.tsx（470 + 332 行）

/**
 * @file plugins/sortable.ts
 * @input 排序状态 / 数据
 * @output useTableSortableState（本地排序 + 状态）+ useTableSortable（表头排序控件 + aria-sort）
 * @position Table 排序插件。
 *
 * 已实现：单击循环 ascending → descending → 未排序（`allowUnsortedState`）、
 * Shift+Click 多列排序（`isMultiSortEnabled`）、`aria-sort`、排序优先级序号、
 * 默认使用 locale 对齐的数字比较和文本排序。
 *
 */

import {computed, defineComponent, h, hasInjectionContext, isVNode, shallowRef, toValue, useId, type Component, type MaybeRefOrGetter, type PropType, type VNodeChild} from 'vue';
import {registerEnglishFallback, useCollator} from '../../../i18n';
import sortableEnglish from '../../../i18n/generated-english/Table/plugins/sortable/useTableSortable.generated';
import {ComponentIcon, Icon} from '../../Icon';
import {IconButton} from '../../IconButton';
import {hasInteractiveAncestor, hasTextSelection} from '../../../composables/useClickableContainer';
import {cutTextDirection} from '../../../utils/textDirection';
import {resolveContextActions} from '../tableContextMenu';
import {usePluginTranslator} from './i18n';
import type {
  HeaderCellRenderProps,
  TableColumn,
  TableContextAction,
  TablePlugin,
  TableSortableColumnConfig,
} from '../Table.types';

registerEnglishFallback(sortableEnglish);

/** 排序方向（官方 `TableSortDirection`）。 */
export type TableSortDirection = 'ascending' | 'descending';

/** 单条排序记录（官方 `TableSortEntry`）。 */
export interface TableSortEntry<TSortKey extends string = string> {
  sortKey: TSortKey;
  direction: TableSortDirection;
}

/** 排序状态：有序数组，第一项为主排序（官方 `TableSortState`）。 */
export type TableSortState<TSortKey extends string = string> =
  TableSortEntry<TSortKey>[];

/** 单排序键比较器（升序；降序由 hook 翻转）。 */
export type TableSortComparator<T> = (a: T, b: T) => number;

/** `useTableSortable` 配置（官方 `UseTableSortableConfig`）。 */
export interface UseTableSortableConfig<TSortKey extends string = string> {
  /** Current sort state that the headers show. */
  sort: TableSortState<TSortKey>;
  /** Called with the next sort state when the user clicks a sortable header. */
  onSortChange: (sort: TableSortState<TSortKey>) => void;
  /** Allow cycling back to unsorted. @default true */
  allowUnsortedState?: boolean;
  /** Enable multi-sort via Shift+click. @default false */
  isMultiSortEnabled?: boolean;
}

/** `useTableSortableState` 配置（官方 `UseTableSortableStateConfig`）。 */
export interface UseTableSortableStateConfig<
  T extends Record<string, unknown>,
  TSortKey extends string = string,
> {
  /** The data array to sort. */
  data: T[];
  /** Initial sort state for uncontrolled mode. @default [] */
  defaultSort?: TableSortState<TSortKey>;
  /** Controlled sort state. Pass a getter for reactive data. */
  sort?: TableSortState<TSortKey>;
  /** Called when the sort state changes. */
  onSortChange?: (sort: TableSortState<TSortKey>) => void;
  /** Custom comparators per sort key (ascending). */
  comparators?: Partial<Record<TSortKey, TableSortComparator<T>>>;
  /** Allow returning to unsorted state. @default true */
  allowUnsortedState?: boolean;
  /** Enable multi-sort via modifier key. @default false */
  isMultiSortEnabled?: boolean;
}

/** `useTableSortableState` 返回值（官方 `UseTableSortableStateResult`）。 */
export interface UseTableSortableStateResult<
  T extends Record<string, unknown>,
  TSortKey extends string = string,
> {
  /** Sorted copy of the input data. */
  sortedData: T[];
  /** Current sort state. */
  sort: TableSortState<TSortKey>;
  /** Ready-to-use config for useTableSortable. */
  sortConfig: UseTableSortableConfig<TSortKey>;
  /** Apply the current sort state to arbitrary data. */
  applySort: (data: T[]) => T[];
}

const COLLATOR_OPTIONS: Intl.CollatorOptions = {numeric: true};
const DEFAULT_COLLATOR =
  typeof Intl !== 'undefined' && typeof Intl.Collator === 'function'
    ? new Intl.Collator('en', COLLATOR_OPTIONS)
    : null;

function isMissingSortValue(value: unknown): boolean {
  return (
    value == null ||
    (typeof value === 'number' && Number.isNaN(value)) ||
    (value instanceof Date && Number.isNaN(value.getTime()))
  );
}

function toSortableString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return String(value);
  }
  return '';
}

function compareValues(a: unknown, b: unknown, collator: Intl.Collator | null): number {
  const aMissing = isMissingSortValue(a);
  const bMissing = isMissingSortValue(b);
  if (aMissing || bMissing) return aMissing === bMissing ? 0 : aMissing ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const aStr = toSortableString(a);
  const bStr = toSortableString(b);
  return collator ? collator.compare(aStr, bStr) : aStr < bStr ? -1 : aStr > bStr ? 1 : 0;
}

function applySortEntries<T extends Record<string, unknown>>(
  data: T[],
  entries: TableSortState,
  comparators: Partial<Record<string, TableSortComparator<T>>> | undefined,
  collator: Intl.Collator | null,
): T[] {
  if (entries.length === 0) return data;
  return [...data].sort((a, b) => {
    for (const entry of entries) {
      const comparator = comparators?.[entry.sortKey];
      const raw = comparator
        ? comparator(a, b)
        : compareValues(a[entry.sortKey], b[entry.sortKey], collator);
      if (raw !== 0) {
        return entry.direction === 'ascending' ? raw : -raw;
      }
    }
    return 0;
  });
}

/**
 * useTableSortableState — 管理排序状态并对 data 做本地排序。
 *
 * 受控调用方可通过配置 getter 提供实时状态。
 */
export function useTableSortableState<
  T extends Record<string, unknown>,
  TSortKey extends string = string,
>(
  source: MaybeRefOrGetter<UseTableSortableStateConfig<T, TSortKey>>,
): UseTableSortableStateResult<T, TSortKey> {
  const collator = hasInjectionContext() && DEFAULT_COLLATOR ? useCollator(COLLATOR_OPTIONS) : null;
  const internalSort = shallowRef<TableSortState<TSortKey>>(toValue(source).defaultSort ?? []);
  const currentSort = () => toValue(source).sort ?? internalSort.value;

  const onSortChange = (next: TableSortState<TSortKey>) => {
    const config = toValue(source);
    if (config.sort == null) internalSort.value = next;
    config.onSortChange?.(next);
  };

  const applySort = (data: T[]) =>
    applySortEntries(
      data,
      currentSort() as TableSortState,
      toValue(source).comparators as Partial<Record<string, TableSortComparator<T>>>,
      collator?.value ?? DEFAULT_COLLATOR,
    );
  const sortedData = computed(() => applySort(toValue(source).data));

  const sortConfig: UseTableSortableConfig<TSortKey> = {
    get sort() { return currentSort(); },
    onSortChange,
    get allowUnsortedState() { return toValue(source).allowUnsortedState; },
    get isMultiSortEnabled() { return toValue(source).isMultiSortEnabled; },
  };
  return {
    get sortedData() { return sortedData.value; },
    get sort() { return currentSort(); },
    sortConfig,
    applySort,
  };
}

// =============================================================================
// Plugin
// =============================================================================

function resolveSortableConfig<T extends Record<string, unknown>>(
  column: TableColumn<T>,
): TableSortableColumnConfig | null {
  const sortable = column.sortable;
  if (!sortable) return null;
  if (typeof sortable === 'object') return sortable;
  return {};
}

const SORT_ICON = {
  none: 'arrowsUpDown',
  ascending: 'arrowUp',
  descending: 'arrowDown',
} as const;

const SortHeaderButton = defineComponent({
  name: 'TableSortHeaderButton',
  props: {
    align: String,
    labelId: {type: String, required: true},
    labelDir: String,
    allowUnsorted: Boolean,
    direction: {type: String as PropType<TableSortDirection>},
    rank: Number,
    total: {type: Number, required: true},
    onActivate: {type: Function as PropType<(event: MouseEvent) => void>, required: true},
  },
  setup(props, {slots}) {
    const t = usePluginTranslator();
    const actionId = useId();
    const priorityId = useId();
    return () => {
      const direction = props.direction ?? 'none';
      const action = direction === 'ascending' ? '@astryx.table.sort.descending'
        : direction === 'descending' && props.allowUnsorted ? '@astryx.table.sort.clear'
        : '@astryx.table.sort.ascending';
      return h('div', {class: 'astryx-table__sort-row', 'data-align': props.align}, [
        h('span', {id: actionId, hidden: true}, t(action)),
        props.rank == null ? null : h('span', {id: priorityId, hidden: true},
          t('@astryx.table.sort.priority', {rank: props.rank, total: props.total})),
        h('span', {id: props.labelId, dir: props.labelDir,
          class: ['astryx-table__sort-label', props.labelDir && 'astryx-text__page-align']}, slots.default?.()),
        h(IconButton, {
          label: '', variant: 'ghost', size: 'sm', 'aria-labelledby': props.labelId,
          'aria-describedby': props.rank == null ? actionId : actionId + ' ' + priorityId,
          class: ['astryx-table__sort-button', direction === 'none' && 'astryx-table__sort-button--unsorted'],
          icon: h(ComponentIcon, {
            slot: 'table-sort-indicator', state: {direction},
            fallback: {icon: SORT_ICON[direction]}, color: direction === 'none' ? 'secondary' : 'accent',
          }),
          onClick: props.onActivate,
        }),
        props.rank == null ? null : h('span', {class: 'astryx-table__sort-rank', 'aria-hidden': 'true'}, props.rank),
      ]);
    };
  },
});

function inPadding(element: HTMLElement, x: number, y: number): boolean {
  const box = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const edge = (side: 'Top' | 'Right' | 'Bottom' | 'Left') =>
    (parseFloat(style[`padding${side}`]) || 0) + (parseFloat(style[`border${side}Width`]) || 0);
  return x < box.left + edge('Left') || x > box.right - edge('Right') ||
    y < box.top + edge('Top') || y > box.bottom - edge('Bottom');
}

let sortPrefixSequence = 0;

function sortLabel(value: unknown): VNodeChild {
  if (typeof value === 'function' ||
      value && typeof value === 'object' && !isVNode(value) && ('render' in value || 'setup' in value)) {
    return h(value as Component);
  }
  return value as VNodeChild;
}

export function useTableSortable<
  T extends Record<string, unknown>,
  TSortKey extends string = string,
>(source: MaybeRefOrGetter<UseTableSortableConfig<TSortKey>>): TablePlugin<T> {
  const t = usePluginTranslator();
  const idBase = hasInjectionContext() ? useId() : 'table-sort-' + ++sortPrefixSequence;
  const labels = new Map<string, string>();
  let press: {ignored: boolean; touch: boolean} | undefined;
  const nextSort = (sortKey: TSortKey, event: MouseEvent): TableSortState<TSortKey> => {
    const config = toValue(source);
    const current = config.sort;
    const index = current.findIndex(entry => entry.sortKey === sortKey);
    const previous = current[index]?.direction;
    const direction = previous === 'ascending' ? 'descending'
      : previous === 'descending' && config.allowUnsortedState !== false ? null : 'ascending';
    const next = config.isMultiSortEnabled && event.shiftKey ? [...current] : [];
    if (config.isMultiSortEnabled && event.shiftKey && index >= 0) {
      if (direction) next[index] = {sortKey, direction};
      else next.splice(index, 1);
    } else if (direction) next.push({sortKey, direction});
    return next;
  };

  return {
    transformHeaderCell(props, column) {
      const sortable = resolveSortableConfig(column);
      if (sortable == null) return props;
      const config = toValue(source);
      const sortKey = (sortable.sortKey ?? column.key) as TSortKey;
      const index = config.sort.findIndex(entry => entry.sortKey === sortKey);
      const direction = config.sort[index]?.direction;
      const rank = config.isMultiSortEnabled && config.sort.length > 1 && index >= 0 ? index + 1 : undefined;
      const labelId = labels.get(column.key) ?? idBase + '-label-' + labels.size;
      labels.set(column.key, labelId);
      const {htmlProps} = props;
      const activate = (event: MouseEvent) => toValue(source).onSortChange(nextSort(sortKey, event));
      return {
        ...props,
        htmlProps: {
          ...htmlProps,
          ...(direction && {'aria-sort': direction}),
          ...(htmlProps['aria-label'] == null && htmlProps['aria-labelledby'] == null && {'aria-labelledby': labelId}),
          onPointerdownCapture(event: PointerEvent) {
            if (typeof htmlProps.onPointerdownCapture === 'function') htmlProps.onPointerdownCapture(event);
            press = {ignored: event.target instanceof Element && !!event.target.closest('[data-resize-handle]'),
              touch: event.pointerType === 'touch'};
          },
          onClick(event: MouseEvent) {
            if (typeof htmlProps.onClick === 'function') htmlProps.onClick(event);
            const origin = press;
            press = undefined;
            const cell = event.currentTarget as HTMLTableCellElement;
            if (event.defaultPrevented || origin?.ignored || !(event.target instanceof Element)) return;
            if (event.target === cell && !origin?.touch && inPadding(cell, event.clientX, event.clientY)) return;
            if (hasTextSelection(cell) || hasInteractiveAncestor(event.target, cell)) return;
            activate(event);
          },
        },
        xstyle: [...props.xstyle, {overflow: 'visible'}],
        content: h(SortHeaderButton, {
          align: column.align, direction, rank, total: config.sort.length,
          labelId, labelDir: cutTextDirection(props.content), allowUnsorted: config.allowUnsortedState !== false,
          onActivate: activate,
        }, {default: () => sortLabel(props.content)}),
        contextMenuActions: () => {
          const config = toValue(source);
          const activeDirection = config.sort.find(entry => entry.sortKey === sortKey)?.direction;
          const actions: TableContextAction[] = (['ascending', 'descending'] as const).map(order => ({
            id: order === 'ascending' ? 'sort-asc' : 'sort-desc',
            group: 'sort', label: t(order === 'ascending' ? '@astryx.table.sort.ascending' : '@astryx.table.sort.descending'),
            icon: h(Icon, {icon: SORT_ICON[order], size: 'xsm', 'aria-hidden': true}),
            checked: activeDirection === order,
            onSelect: () => config.onSortChange([{sortKey, direction: order}]),
          }));
          if (activeDirection) actions.push({
            id: 'sort-clear', group: 'sort-clear', label: t('@astryx.table.sort.clear'),
            icon: h(Icon, {icon: 'close', size: 'xsm', 'aria-hidden': true}),
            onSelect: () => config.onSortChange(config.sort.filter(entry => entry.sortKey !== sortKey)),
          });
          return [...resolveContextActions(props.contextMenuActions), ...actions];
        },
      };
    },
  };
}
