// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/plugins/{rowIndex,rowStatus,groupedRows,
// infiniteScroll,rowExpansion,tree}/*（合计约 3500 行）

/**
 * @file plugins/misc.ts
 * @input 行索引 / 行状态 / 分组 / 无限滚动 / 行展开 / 树数据
 * @output useTableRowIndex、useTableRowStatus、useTableGroupedRows、useTableInfiniteScroll、
 *   useTableRowExpansion、useTableTreeData、useTableTreeState
 * @position Table 其余插件集合。
 *
 * 2026-11-27 源码复核：本文件不再是「最小实现」。行号/行状态/分组/无限滚动/
 * 行展开/树的 DOM、可访问名、主要样式与交互已按官方源码接线；仍不能由
 * jsdom 证明的仅限真实浏览器布局、Layer 焦点迁移与动画过程帧。
 */

import {computed, defineComponent, getCurrentInstance, h, nextTick, onActivated, onBeforeUnmount, onDeactivated, shallowRef, useId, watch, watchPostEffect, type ComputedRef, type VNode, type Ref, type VNodeChild} from 'vue';
import {createDevWarnings} from '../../../composables/devWarning';
import {moveFocusLeftBehind, noteFocusWithin} from '../../../utils/focusReturn';
import {Button} from '../../Button';
import {ComponentIcon, Icon} from '../../Icon';
import {Tooltip} from '../../Tooltip';
import {VisuallyHidden} from '../../VisuallyHidden';
import {hasInteractiveAncestor, hasTextSelection} from '../../../composables/useClickableContainer';
import {isElement} from '../../../composables/nodeType';
import {observeMutations} from '../../../composables/sharedMutationObserver';
import {rtlStyles} from '../../../utils/rtlStyles';
import {registerEnglishFallback} from '../../../i18n';
import groupedRowsEnglish from '../../../i18n/generated-english/Table/plugins/groupedRows/useTableGroupedRows.generated';
import infiniteScrollEnglish from '../../../i18n/generated-english/Table/plugins/infiniteScroll/useTableInfiniteScroll.generated';
import rowExpansionEnglish from '../../../i18n/generated-english/Table/plugins/rowExpansion/useTableRowExpansion.generated';
import rowStatusEnglish from '../../../i18n/generated-english/Table/plugins/rowStatus/useTableRowStatus.generated';
import treeEnglish from '../../../i18n/generated-english/Table/plugins/tree/useTableTreeData.generated';
import {defaultCellRenderer, pixel} from '../columnUtils';
import type {AnimatedLayout} from '../../../motion/animatedLayout';
import {resolveContextActions} from '../tableContextMenu';
import {TableExpansionPanelCell} from './TableExpansionPanelCell';
import {TableExpansionMotion} from './rowExpansionMotion';
import {registerFixedHeightColumn} from '../windowing/tableColumnAdmission';
import {usePluginTranslator} from './i18n';
import type {
  BodyCellRenderProps,
  BodyRowRenderProps,
  TableColumn,
  TablePlugin,
  TableRenderContext,
  TableRowStatus,
  TableSemanticRowStatus,
} from '../Table.types';

registerEnglishFallback(groupedRowsEnglish);
registerEnglishFallback(infiniteScrollEnglish);
registerEnglishFallback(rowExpansionEnglish);
registerEnglishFallback(rowStatusEnglish);
registerEnglishFallback(treeEnglish);

// =============================================================================
// useTableRowIndex
// =============================================================================

/** `useTableRowIndex` 配置（官方 `UseTableRowIndexConfig`）。 */
export interface UseTableRowIndexConfig<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Optional: the array whose order the numbers follow. */
  data?: T[];
  /** Optional key extractor returning a unique string per row. */
  getRowKey?: (item: T) => string;
  /** Header label for the index column. @default '#' */
  label?: unknown;
  /** First index value. @default 1 */
  startFrom?: number;
}

const INDEX_COLUMN_KEY = '__rowIndex';
const INDEX_COLUMN_WIDTH = pixel(48);

/** 行号列插件：`startFrom` 起的序号（有 data 时按 data 位置，否则按渲染位置）。 */
export function useTableRowIndex<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableRowIndexConfig<T> = {}): TablePlugin<T> {
  const startFrom = config.startFrom ?? 1;
  // 无 `data` 时按 Table 给出的逻辑位置编号：transformBodyCell 先记录、renderCell 后读，
  // 与官方 `positions` WeakMap 的写入/读取顺序一致。
  const positions = new WeakMap<object, number>();
  // 官方 `createRowIndexLookup`：第一次读取时构建一次 key/item → data 位置映射。
  let lookupMap: Map<unknown, number> | undefined;
  const lookup =
    config.data == null
      ? null
      : (item: T): number | undefined => {
          if (lookupMap == null) {
            lookupMap = new Map();
            const data = config.data as T[];
            for (let index = 0; index < data.length; index++) {
              lookupMap.set(config.getRowKey ? config.getRowKey(data[index] as T) : data[index], index);
            }
          }
          return lookupMap.get(config.getRowKey ? config.getRowKey(item) : item);
        };

  function renderPosition(position: number, offset: number) {
    return h('span', {class: 'astryx-table__row-index'}, String(position + offset));
  }

  const indexColumn: TableColumn<T> = {
    key: INDEX_COLUMN_KEY,
    header: (config.label ?? '#') as never,
    width: INDEX_COLUMN_WIDTH,
    align: 'end',
    resizable: false,
    renderCell: item => {
      const index = lookup == null ? positions.get(item) : lookup(item);
      return index == null ? null : renderPosition(index, startFrom);
    },
  };

  // 行号列由本插件按逻辑位置渲染，是固定高度的结构性列：
  // 允许行窗口化（官方 `registerFixedHeightColumn(indexColumn, startFrom === 1, …)`）。
  // 窗口化行忽略 data lookup，始终渲染 Table 逻辑位置 + 1（`startFrom !== 1` 时
  // 不准入窗口化，因此逻辑渲染器里不需要 startFrom）。
  registerFixedHeightColumn(indexColumn, startFrom === 1, logicalIndex =>
    renderPosition(logicalIndex, 1),
  );
  return {
    rowModel: 'flat',
    transformColumns(columns: TableColumn<T>[]) {
      return [indexColumn, ...columns];
    },
    transformBodyCell(
      props: BodyCellRenderProps,
      column: TableColumn<T>,
      item: T,
      _columnIndex?: number,
      _columns?: ReadonlyArray<TableColumn<T>>,
      context?: {logicalIndex: number},
    ) {
      if (lookup == null && column.key === INDEX_COLUMN_KEY && context) {
        positions.set(item, context.logicalIndex);
      }
      return props;
    },
  };
}

// =============================================================================
// useTableRowStatus
// =============================================================================

/** 行状态颜色（官方 `TableRowStatusColor`）。 */
export type TableRowStatusColor =
  | 'accent'
  | 'success'
  | 'error'
  | 'warning'
  | 'red'
  | 'orange'
  | 'green'
  | 'yellow'
  | 'blue'
  | 'gray';

/** 行状态（官方 `TableRowStatus`，index.ts 亦导出）。 */
export type RowStatusMarker = TableRowStatus;

/** 语义行状态（官方 `TableSemanticRowStatus`）。 */
export type SemanticRowStatus = TableSemanticRowStatus;

/** `useTableRowStatus` 配置（官方 `UseTableRowStatusConfig`）。 */
export interface UseTableRowStatusConfig<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Derive the status indicator for a row. Return `null` for no indicator. */
  getStatus: (item: T) => (RowStatusMarker & {status?: never}) | SemanticRowStatus | null;
}

const NAMED_COLORS: Record<string, string> = {
  accent: 'var(--color-icon-accent)',
  success: 'var(--color-icon-green)',
  error: 'var(--color-icon-red)',
  warning: 'var(--color-icon-orange)',
  red: 'var(--color-icon-red)',
  orange: 'var(--color-icon-orange)',
  green: 'var(--color-icon-green)',
  yellow: 'var(--color-icon-yellow)',
  blue: 'var(--color-icon-blue)',
  gray: 'var(--color-icon-gray)',
};

const STATUS_COLUMN_KEY = '__rowStatus';
const STATUS_COLUMN_WIDTH = pixel(28);

/** 官方命名色到 Icon 语义色的兼容映射。 */
const ICON_COLOR_BY_NAMED_COLOR: Record<string, string> = {
  accent: 'accent',
  success: 'success',
  error: 'error',
  warning: 'warning',
  red: 'red',
  orange: 'warning',
  green: 'green',
  yellow: 'warning',
  blue: 'blue',
  gray: 'gray',
};

type ResolvedRowStatus =
  | {variant: 'dot'; color: string}
  | {variant: 'icon'; icon: string; iconColor?: string; customColor?: string};

function resolveTableRowStatus(
  value: (RowStatusMarker & {status?: never}) | SemanticRowStatus,
): ResolvedRowStatus | null {
  const raw = value as {status?: unknown; color?: unknown; icon?: unknown};
  if (raw.status === 'success' || raw.status === 'warning' || raw.status === 'error') {
    // 语义状态优先；官方同时在 dev 下警告 color/icon 冲突（语义字段类型已排除）。
    return {variant: 'icon', icon: raw.status, iconColor: raw.status};
  }
  if (typeof raw.color !== 'string') return null;
  if (typeof raw.icon === 'string') {
    const iconColor = ICON_COLOR_BY_NAMED_COLOR[raw.color];
    return iconColor == null
      ? {variant: 'icon', icon: raw.icon, customColor: raw.color}
      : {variant: 'icon', icon: raw.icon, iconColor};
  }
  return {variant: 'dot', color: NAMED_COLORS[raw.color] ?? raw.color};
}

/** 行状态列插件：语义状态渲染主题 Icon，自定义颜色渲染圆点或上色 Icon。 */
export function useTableRowStatus<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableRowStatusConfig<T>): TablePlugin<T> {
  const t = usePluginTranslator();
  const statusColumn: TableColumn<T> = {
    key: STATUS_COLUMN_KEY,
    // 视觉空白但表头必须有可访问名（官方 axe 修复）。
    header: h(VisuallyHidden, null, {
      default: () => t('@astryx.table.rowStatus.columnHeader'),
    }),
    width: STATUS_COLUMN_WIDTH,
    resizable: false,
    renderCell: item => {
      const value = config.getStatus(item);
      if (value == null) return null;
      const resolved = resolveTableRowStatus(value);
      if (resolved == null) return null;
      const signifier = resolved.variant === 'dot'
        ? h('span', {
            class: 'astryx-table__row-status-dot',
            style: {backgroundColor: resolved.color},
          })
        : h(Icon, {
            icon: resolved.icon,
            size: 'xsm',
            color: resolved.iconColor ?? 'inherit',
            'aria-hidden': true,
          } as never);
      return h(Tooltip, {content: value.label}, {
        default: () => h('span', {
          class: 'astryx-table__row-status',
          role: 'img',
          'aria-label': value.label,
          ...('customColor' in resolved && resolved.customColor != null
            ? {style: {color: resolved.customColor}}
            : {}),
        }, [signifier]),
      });
    },
  };

  return {
    rowModel: 'flat',
    transformColumns(columns: TableColumn<T>[]) {
      return [statusColumn, ...columns];
    },
  };
}

// =============================================================================
// useTableGroupedRows
// =============================================================================

/** `useTableGroupedRows` 配置（官方 `UseTableGroupedRowsConfig`）。 */
export interface UseTableGroupedRowsConfig<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** The flat data to group. */
  data: T[];
  /** Derive the group key for a row. */
  groupBy: (item: T) => string;
  /** Set of currently-collapsed group keys. */
  collapsedGroups: Set<string>;
  /** Called with a group key when its header is toggled. */
  onToggleGroup: (groupKey: string) => void;
  /** Custom renderer for a group header's content. */
  renderGroupHeader?: (groupKey: string, count: number, collapsed: boolean) => unknown;
  /** Stable key for a real row. */
  getRowKey?: (item: T) => string;
  /** Explicit group ordering. */
  groupOrder?: string[];
}

/** 合成分组表头行上携带的标记。 */
export const GROUP_HEADER_MARKER = '__astryx_group_header__';
const GROUP_HEADER = Symbol('tableGroupHeader');
const groupHeaderFields: ProxyHandler<Record<string | symbol, unknown>> = {
  get: (row, key) => key in row ? row[key] : '',
};

function getGroupKey(item: Record<string, unknown>): string | undefined {
  const row = item as Record<string | symbol, unknown>;
  return row[GROUP_HEADER] === true ? row.groupKey as string : undefined;
}


/** `useTableGroupedRows` 返回值（官方 `UseTableGroupedRowsResult`）。 */
export interface UseTableGroupedRowsResult<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Ready-to-use plugin for `<Table plugins>`. */
  plugin: TablePlugin<T>;
  /** Flattened rows: `[header, ...visibleRows, header, ...visibleRows]`. */
  data: T[];
  /** Row-key resolver. */
  idKey: (item: T) => string;
}

/** 把扁平数据按 `groupBy` 分组成 `[header, ...rows]` 的扁平数组 + 插件。 */
export function useTableGroupedRows<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableGroupedRowsConfig<T>): UseTableGroupedRowsResult<T> {
  const grouped = computed(() => {
    const buckets = new Map<string, T[]>();
    for (const item of config.data) {
      const key = config.groupBy(item);
      const bucket = buckets.get(key);
      if (bucket) bucket.push(item);
      else buckets.set(key, [item]);
    }
    const order = config.groupOrder ?? [];
    const keys = [
      ...order.filter(key => buckets.has(key)),
      ...[...buckets.keys()].filter(key => !order.includes(key)),
    ];
    const rows: T[] = [];
    for (const groupKey of keys) {
      const children = buckets.get(groupKey) ?? [];
      rows.push(new Proxy({
        [GROUP_HEADER]: true,
        [GROUP_HEADER_MARKER]: groupKey,
        groupKey,
        count: children.length,
        __groupCount: children.length,
      }, groupHeaderFields) as unknown as T);
      if (!config.collapsedGroups.has(groupKey)) rows.push(...children);
    }
    const positions = config.getRowKey == null
      ? new Map(rows.map((item, index) => [item, index]))
      : undefined;
    return {rows, positions};
  });

  const t = usePluginTranslator();
  const plugin: TablePlugin<T> = {
    rowModel: 'grouped',
    transformBodyCell(props, _column, item) {
      return getGroupKey(item) !== undefined
        ? {...props, isContentSuppressed: true}
        : props;
    },
    transformBodyRow(props, item) {
      const groupKey = getGroupKey(item);
      if (groupKey === undefined) return props;
      const count = Number(item.count);
      const collapsed = config.collapsedGroups.has(groupKey);
      const render = config.renderGroupHeader;
      const toggle = () => config.onToggleGroup(groupKey);
      const content = render
        ? render(groupKey, count, collapsed) as VNodeChild
        : h('span', {class: 'astryx-table__group-label'}, [
          groupKey, ' ', h('span', {class: 'astryx-table__group-count'}, `(${count})`),
        ]);
      return {
        ...props,
        htmlProps: {
          ...props.htmlProps,
          class: [props.htmlProps.class, 'astryx-table__group-row'],
          'data-astryx-group-header': groupKey,
          onClick: toggle,
        },
        children: h('td', {colspan: 999, class: 'astryx-table__group-cell'}, [
          h('span', {
            class: ['astryx-table__group-inner', !render && 'astryx-table__group-inner--pinned'],
          }, [
            h('button', {
              type: 'button',
              class: ['astryx-table__group-header-button', render && 'astryx-table__group-header-button--pinned'],
              'aria-label': t(collapsed ? '@astryx.tableGroupedRows.expandGroup' : '@astryx.tableGroupedRows.collapseGroup', {groupKey}),
              'aria-expanded': !collapsed,
              onClick: (event: MouseEvent) => {
                event.stopPropagation();
                toggle();
              },
            }, [h(Icon, {
              icon: 'chevronRight', size: 'sm', color: 'inherit',
              class: 'astryx-table__group-chevron', 'aria-hidden': true,
            })]),
            content,
          ]),
        ]),
      };
    },
  };

  const idKey = (item: T): string => {
    const groupKey = getGroupKey(item);
    if (groupKey !== undefined) return `__group_${groupKey}`;
    return config.getRowKey?.(item) ?? String(grouped.value.positions?.get(item) ?? -1);
  };

  return {plugin, get data() { return grouped.value.rows; }, idKey};
}

// =============================================================================
// useTableInfiniteScroll
// =============================================================================

/** `useTableInfiniteScroll` 配置（官方 `UseTableInfiniteScrollConfig`）。 */
export interface UseTableInfiniteScrollConfig {
  /** Whether another batch can be loaded. */
  hasMore: boolean;
  /** Caller-controlled loading. */
  isLoading: boolean;
  /** Complete the batch work before fulfilling. */
  onLoadMore: () => Promise<void>;
}

/** Loads batches from a manual command or an observed sentinel in the owned viewport. */
export function useTableInfiniteScroll<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableInfiniteScrollConfig): TablePlugin<T> {
  const t = usePluginTranslator();
  const warn = createDevWarnings();
  const diagnose = (message: string) => warn('useTableInfiniteScroll', message);
  const pending = shallowRef(false);
  const autoPaused = shallowRef(false);
  const initial = Object.freeze({isLoading: config.hasMore && config.isLoading, hasMore: config.hasMore});
  const snapshot = computed(() => Object.freeze({
    hasMore: config.hasMore,
    isLoading: config.hasMore && (config.isLoading || pending.value),
  }));
  const getSnapshot = () => snapshot.value;

  const Surface = defineComponent({
    name: 'TableInfiniteScrollSurface',
    props: {context: {type: Object, required: true}},
    setup(props) {
      const surface = shallowRef<HTMLDivElement | null>(null);
      const sentinel = shallowRef<HTMLDivElement | null>(null);
      const readContext = () => props.context as TableRenderContext;
      const readViewport = () => (readContext().viewport as Ref<HTMLElement | null> | undefined)?.value;
      let wasVisible = false;
      let observedNode: HTMLDivElement | null = null;
      let observedRoot: HTMLElement | null = null;

      let observer: IntersectionObserver | null = null;
      let task: ReturnType<typeof setTimeout> | undefined;
      let generation = 0;
      const active = shallowRef(true);

      function cancelTask() {
        if (task !== undefined) clearTimeout(task);
        task = undefined;
      }
      function disconnect() {
        observer?.disconnect();
        observer = null;
        cancelTask();
      }
      function detach() {
        active.value = false;
        generation++;
        pending.value = false;
        wasVisible = false;
        disconnect();
      }
      onBeforeUnmount(detach);
      onDeactivated(detach);
      onActivated(() => { active.value = true; });

      watch(() => config.hasMore, hasMore => {
        if (hasMore) return;
        const note = noteFocusWithin(surface.value);
        const previousViewport = readViewport();
        void nextTick(() => {
          moveFocusLeftBehind(note, readViewport() ?? previousViewport, null, {preventScroll: true});
        });
      });

      async function load(isAutomatic: boolean) {
        if (!active.value || !config.hasMore || config.isLoading || pending.value ||
            (isAutomatic && autoPaused.value)) return;
        const request = ++generation;
        pending.value = true;
        // Stop observing before invoking user code, including synchronous
        // reentry and loaders that resolve without rendering a busy state.
        disconnect();
        try {
          const result = config.onLoadMore();
          if (result == null || typeof result.then !== 'function') {
            autoPaused.value = true;
            diagnose('onLoadMore must return a Promise<void>; automatic loading is paused.');
            return;
          }
          await result;
          if (generation === request) autoPaused.value = false;
        } catch {
          if (generation === request) autoPaused.value = true;
        } finally {
          await nextTick();
          if (generation === request) pending.value = false;
        }
      }

      watchPostEffect(onCleanup => {
        const node = sentinel.value;
        const context = readContext();
        const root = context.hasBlockViewport ? readViewport() ?? null : null;
        if (node !== observedNode || root !== observedRoot) wasVisible = false;
        observedNode = node;
        observedRoot = root;
        if (!active.value || !node || (context.hasBlockViewport && !root) ||
            !config.hasMore || config.isLoading || pending.value || autoPaused.value) return;
        if (typeof IntersectionObserver === 'undefined') {
          diagnose('IntersectionObserver is unavailable; use the manual Load more command.');
          return;
        }
        // A completed batch may have moved the sentinel out of view. Ask
        // the browser again and allow a leave notification to cancel rearm.
        const rearming = wasVisible;
        const current = new IntersectionObserver(entries => {
          for (const entry of entries) {
            if (observer !== current || entry.target !== node || !active.value) continue;
            wasVisible = entry.isIntersecting;
            if (!wasVisible) {
              cancelTask();
            } else if (!rearming) {
              void load(true);
            } else if (task === undefined) {
              task = setTimeout(() => {
                task = undefined;
                if (observer === current && wasVisible) void load(true);
              }, 0);
            }
          }
        }, {root, rootMargin: '0px', threshold: 0});
        observer = current;
        current.observe(node);
        onCleanup(disconnect);
      });

      return () => {
        const state = getSnapshot();
        if (!state.hasMore) return null;
        return h('div', {ref: surface, class: 'astryx-table__infinite-scroll'}, [
          h('div', {ref: sentinel, class: 'astryx-table__infinite-sentinel', 'aria-hidden': 'true'}),
          h(Button, {
            class: 'astryx-table__infinite-command',
            label: t('@astryx.table.loadMore'),
            isLoading: state.isLoading,
            onClick: () => { void load(false); },
          }),
        ]);
      };
    },
  });

  return {
    renderState: {
      subscribe(onChange) {
        return watch([() => config.hasMore, () => config.isLoading, pending], onChange);
      },
      getSnapshot,
      getServerSnapshot: () => initial,
    },
    transformScrollWrapper(renderProps, context) {
      if (!context || context.mode !== 'data' || context.rowModel !== 'flat') {
        diagnose(!context
          ? 'Loading requires an explicit Table render context; no loading surface is added.'
          : context.mode !== 'data'
            ? 'Loading requires a data-driven Table; children mode remains unchanged.'
            : "Loading requires admitted flat product rows; body modifiers must declare rowModel: 'flat'.");
        return renderProps;
      }
      if (context.isLoadingAdmitted === false) {
        diagnose("Loading requires the Table's own scroll wrapper; a caller scrollWrapper gets no loading surface.");
        return renderProps;
      }
      return {
        ...renderProps,
        htmlProps: {
          ...renderProps.htmlProps,
          class: [renderProps.htmlProps.class, 'astryx-table__infinite-viewport'],
        },
        afterTable: [renderProps.afterTable, h(Surface, {context})],
      };
    },
  };
}

// =============================================================================
// useTableRowExpansion
// =============================================================================

/** `useTableRowExpansion` 配置（官方 `UseTableRowExpansionConfig`）。 */
export interface UseTableRowExpansionConfig<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Set of currently-expanded row keys. */
  expandedKeys: Set<string>;
  /** Called with a row key when its expansion is toggled. */
  onToggle: (key: string) => void;
  /** Derive a stable unique key from a row item. */
  getRowKey: (item: T) => string;
  /** Render the detail content shown in a panel below the expanded row. */
  renderExpanded: (item: T) => unknown;
  /** Derive a human-readable row identity. */
  getRowLabel?: (item: T) => string;
  /** Control which rows are expandable. @default all rows expandable */
  getIsItemExpandable?: (item: T) => boolean;
  /** Background behind the detail panel. @default 'transparent' */
  panelVariant?: 'muted' | 'transparent';
  /** Toggle a row by clicking anywhere on it. @default false */
  hasRowClickExpansion?: boolean;
  /** Optional layout handle for expansion and collapse motion. */
  animatedLayout?: AnimatedLayout;
}

function withRowExpansionClick(
  props: BodyRowRenderProps,
  toggle: () => void,
  callPrevious = true,
): BodyRowRenderProps {
  const previous = props.htmlProps.onClick as ((event: MouseEvent) => void) | undefined;
  return {
    ...props,
    htmlProps: {
      ...props.htmlProps,
      class: [props.htmlProps.class, 'astryx-table__expandable-row'],
      onClick(event: MouseEvent) {
        const row = event.currentTarget as HTMLElement;
        const target = event.target;
        if (!isElement(target) || hasTextSelection(row) ||
          (target !== row && (hasInteractiveAncestor(target, row) ||
            target.closest('[contenteditable]:not([contenteditable="false"])')))) return;
        // 官方 rowExpansion 先调用既有行处理器再切换；tree 的整行点击直接覆盖。
        // 两者都不读取 defaultPrevented。
        if (callPrevious) previous?.(event);
        toggle();
      },
    },
  };
}

const EXPANSION_COLUMN_KEY = '__expansion';
const EXPANSION_COLUMN_WIDTH = pixel(40);

/** 行展开插件（最小实现）：展开器列 + `aria-expanded` + 面板行（afterRow）。 */
export function useTableRowExpansion<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableRowExpansionConfig<T>): TablePlugin<T> {
  const t = usePluginTranslator();
  const isExpandable = (item: T) => config.getIsItemExpandable?.(item) ?? true;
  const snapshots = new WeakMap<T, ComputedRef<boolean>>();
  const isExpanded = (item: T) => {
    let snapshot = snapshots.get(item);
    if (!snapshot) {
      snapshot = computed(() => config.expandedKeys.has(config.getRowKey(item)));
      snapshots.set(item, snapshot);
    }
    return snapshot.value;
  };
  /** 官方 expand/collapse 行按钮的可访问名（有 rowLabel 时用 named 变体）。 */
  const expanderLabel = (item: T, expanded: boolean): string => {
    const rowLabel = config.getRowLabel?.(item)?.trim();
    if (!rowLabel) {
      return expanded
        ? t('@astryx.tableRowExpansion.collapseRow')
        : t('@astryx.tableRowExpansion.expandRow');
    }
    return expanded
      ? t('@astryx.tableRowExpansion.collapseRowNamed', {label: rowLabel})
      : t('@astryx.tableRowExpansion.expandRowNamed', {label: rowLabel});
  };

  let columnCount = 1;
  const expansionColumn: TableColumn<T> = {
    key: EXPANSION_COLUMN_KEY,
    header: h(VisuallyHidden, null, {default: () => t('@astryx.tableRowExpansion.columnHeader')}),
    width: EXPANSION_COLUMN_WIDTH,
    resizable: false,
    renderCell(item) {
      if (!isExpandable(item)) return null;
      const expanded = isExpanded(item);
      return h('button', {
        type: 'button', 'data-expansion-toggle': '', class: 'astryx-table__detail-toggle',
        'aria-expanded': expanded, 'aria-label': expanderLabel(item, expanded),
        onClick(event: MouseEvent) {
          event.stopPropagation();
          config.onToggle(config.getRowKey(item));
        },
      }, [h('span', {class: 'astryx-table__disclosure-chevron'}, [
        h('span', {class: 'astryx-table__detail-glyph'}, [
          h(ComponentIcon, {
            slot: 'table-row-expand', state: {expanded}, fallback: {icon: 'chevronRight', size: 'xsm'},
          }),
        ]),
      ])]);
    },
  };

  return {
    rowModel: 'detail',
    transformColumns(columns) {
      columnCount = columns.length + 1;
      return [expansionColumn, ...columns];
    },
    transformHeaderCell(props, column) {
      if (column.key !== EXPANSION_COLUMN_KEY) return props;
      return {...props, htmlProps: {...props.htmlProps, class: [props.htmlProps.class, 'astryx-table__expansion-header']}};
    },
    transformScrollWrapper(props) {
      if (!config.animatedLayout) return props;
      return {
        ...props,
        beforeTable: [
          props.beforeTable,
          h(TableExpansionMotion, {
            expanded: config.expandedKeys,
            handle: config.animatedLayout,
          }),
        ],
      };
    },
    transformBodyCell(props, column, item) {
      if (!isExpandable(item)) return props;
      const key = config.getRowKey(item);
      const expanded = isExpanded(item);
      return {
        ...props,
        htmlProps: column.key === EXPANSION_COLUMN_KEY
          ? {...props.htmlProps, class: [props.htmlProps.class, 'astryx-table__expansion-control']}
          : props.htmlProps,
        contextMenuActions: () => [
          ...resolveContextActions(props.contextMenuActions),
          {
            id: 'row-expansion-toggle',
            group: 'row-expansion',
            label: expanded ? t('@astryx.tableRowExpansion.collapseRow') : t('@astryx.tableRowExpansion.expandRow'),
            icon: h(Icon, {icon: expanded ? 'chevronDown' : 'chevronRight', size: 'xsm',
              class: expanded ? undefined : rtlStyles.mirror, 'aria-hidden': true}),
            onSelect: () => config.onToggle(key),
          },
        ],
      };
    },
    transformBodyRow(props, item) {
      if (!isExpandable(item)) return props;
      const key = config.getRowKey(item);
      const keyed = {...props, htmlProps: {...props.htmlProps, 'data-expansion-key': key,
        ...(isExpanded(item) ? {
          style: {...(props.htmlProps.style as object), '--_table-open-row-divider-width': '0px'},
        } : {})}};
      const row = config.hasRowClickExpansion
        ? withRowExpansionClick(keyed, () => config.onToggle(key))
        : keyed;
      if (!isExpanded(item)) return row;
      const panel = h('tr', {
        key: `${key}-expanded`, class: 'astryx-table__expansion-panel', 'data-expansion-panel': '',
      }, [h(TableExpansionPanelCell, {
        colSpan: columnCount,
        muted: config.panelVariant === 'muted',
      }, {default: () => config.renderExpanded(item) as VNodeChild})]);
      return {...row, afterRow: row.afterRow == null ? panel : [row.afterRow, panel]};
    },
  };
}

// =============================================================================
// useTableTreeData / useTableTreeState
// =============================================================================

/** 树行元信息（官方 `TableTreeRowMeta`）。 */
export interface TableTreeRowMeta {
  /** The row's id (from `idKey`). */
  id: string;
  /** 0-based depth: roots are level 0. */
  level: number;
  /** Whether the row shows an expander. */
  hasChildren: boolean;
  /** Whether the row is currently expanded. */
  isExpanded: boolean;
}

/** `useTableTreeData` 配置（官方 `UseTableTreeDataConfig`）。 */
export interface UseTableTreeDataConfig<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Structural meta for a visible row. */
  getRowMeta: (item: T) => TableTreeRowMeta | undefined;
  /** Toggle a row's expansion. */
  onToggleItem: (item: T) => void;
  /** Derive a human-readable row identity. */
  getRowLabel?: (item: T) => string;
  /** Whether any row in the dataset is expandable. */
  hasExpandableRows: boolean;
  /** Aggregate expansion state across every expandable row. */
  isAllExpanded?: boolean | 'indeterminate';
  /** Expand every expandable row. */
  onExpandAll?: () => void;
  /** Collapse every row. */
  onCollapseAll?: () => void;
  /** Show the expand-all/collapse-all toggle in the tree column header. */
  hasExpandAllControl?: boolean;
  /** Indent step per level, as spacing tokens. @default 'md' */
  indent?: 'sm' | 'md' | 'lg';
  /** Column that carries the indent + expander. @default the first column */
  treeColumnKey?: string;
  /** Toggle by clicking an expandable row. @default false */
  hasRowClickExpansion?: boolean;
}

export type {TableTreeRowMeta as TableTreeRowMetaType};

const TREE_INDENT: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'var(--spacing-3)',
  md: 'var(--spacing-4)',
  lg: 'var(--spacing-6)',
};

function syncTreeControls(button: HTMLButtonElement): void {
  if (!button.isConnected) return;
  const row = button.closest('tr');
  const depth = Number(row?.dataset.astryxTreeDepth);
  const ids: string[] = [];
  if (button.getAttribute('aria-expanded') === 'true') {
    for (let child = row?.nextElementSibling; child; child = child.nextElementSibling) {
      const level = Number(child.getAttribute('data-astryx-tree-depth') ?? Number.NaN);
      if (!Number.isFinite(level) || level <= depth) break;
      if (level === depth + 1 && child.id) ids.push(child.id);
    }
  }
  if (ids.length) button.setAttribute('aria-controls', ids.join(' '));
  else button.removeAttribute('aria-controls');
}

const treeControlSubscriptions = new WeakMap<HTMLButtonElement, () => void>();
function observeTreeControls(button: HTMLButtonElement): void {
  treeControlSubscriptions.get(button)?.();
  treeControlSubscriptions.delete(button);
  void nextTick(() => syncTreeControls(button));
  const body = button.closest('tbody');
  if (!body || button.getAttribute('aria-expanded') !== 'true') return;
  treeControlSubscriptions.set(button, observeMutations(body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['id', 'data-astryx-tree-depth'],
  }, records => {
    if (records.some(record => record.target === body ||
      (isElement(record.target) && record.target.localName === 'tr'))) syncTreeControls(button);
  }));
}

// The plugin computes cells outside the render function. VNode hooks attach
// the observer when Vue mounts the expander and clean it up on removal.
const treeControls = {
  onVnodeMounted(node: VNode) { observeTreeControls(node.el as HTMLButtonElement); },
  onVnodeUpdated(node: VNode) { observeTreeControls(node.el as HTMLButtonElement); },
  onVnodeBeforeUnmount(node: VNode) {
    const button = node.el as HTMLButtonElement;
    treeControlSubscriptions.get(button)?.();
    treeControlSubscriptions.delete(button);
  },
};
let treePrefixSequence = 0;

export function useTableTreeData<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableTreeDataConfig<T>): TablePlugin<T> {
  const t = usePluginTranslator();
  const prefix = getCurrentInstance() == null ? `tree-${++treePrefixSequence}` : useId();
  let treeKey: string | undefined;
  function resolveTreeKey(columns: ReadonlyArray<{key: string}> | undefined): string | undefined {
    if (!columns) return treeKey;
    const configured = config.treeColumnKey;
    if (configured && columns.some(column => column.key === configured)) return configured;
    return columns.find(column => !column.key.startsWith('__'))?.key ?? columns[0]?.key;
  }
  const expander = (label: string, expanded: boolean, toggle: () => void, hasChildren = false) => {
    const button = h('button', {
      type: 'button', class: 'astryx-table__tree-toggle',
      ...(hasChildren && treeControls),
      'aria-label': label, 'aria-expanded': expanded,
      onClick(event: MouseEvent) {
        event.stopPropagation();
        toggle();
      },
    }, [h(Icon, {icon: 'chevronRight', size: 'xsm', color: 'inherit', class: 'astryx-table__disclosure-chevron', 'aria-hidden': true})]);
    return button;
  };

  return {
    // 官方插件对象恒为 tree 行模型；flat 数据只让各 transform 变成 no-op，
    // 不因暂时无 expandable row 而放行行窗口化。
    rowModel: 'tree',
    transformColumns(columns) {
      treeKey = resolveTreeKey(columns);
      return columns;
    },
    transformHeaderCell(props, column) {
      const {hasExpandableRows, hasExpandAllControl, isAllExpanded, onExpandAll, onCollapseAll} = config;
      if (!hasExpandableRows || !hasExpandAllControl || column.key !== resolveTreeKey(props.columns) ||
        isAllExpanded === undefined || !onExpandAll || !onCollapseAll) return props;
      const expanded = isAllExpanded === true;
      return {...props, content: h('span', {class: 'astryx-table__tree-header'}, [
        expander(t(expanded ? '@astryx.tableTree.collapseAllRows' : '@astryx.tableTree.expandAllRows'),
          expanded, expanded ? onCollapseAll : onExpandAll),
        props.content as VNodeChild,
      ])};
    },
    transformBodyRow(props, item) {
      const meta = config.hasExpandableRows ? config.getRowMeta(item) : undefined;
      if (!meta) return props;
      const id = meta.id.replace(/[^A-Za-z0-9-]/gu, character => `_${character.codePointAt(0)?.toString(16)}_`);
      const row = {...props, htmlProps: {...props.htmlProps,
        id: props.htmlProps.id || `${prefix}-${id}`,
        'data-astryx-tree-depth': meta.level,
      }};
      return config.hasRowClickExpansion && meta.hasChildren
        ? withRowExpansionClick(row, () => config.onToggleItem(item), false)
        : row;
    },
    transformBodyCell(props, column, item, _index, columns) {
      const meta = config.hasExpandableRows ? config.getRowMeta(item) : undefined;
      if (!meta || column.key !== resolveTreeKey(columns)) return props;
      const label = config.getRowLabel?.(item)?.trim();
      const toggleLabel = meta.isExpanded
        ? label ? t('@astryx.tableTree.collapseRowNamed', {label}) : t('@astryx.tableTree.collapseRow')
        : label ? t('@astryx.tableTree.expandRowNamed', {label}) : t('@astryx.tableTree.expandRow');
      const indent = TREE_INDENT[config.indent ?? 'md'];
      const {content} = props as BodyCellRenderProps & {content?: VNodeChild};
      return {...props, content: h('div', {
        class: 'astryx-table__tree-cell',
        style: meta.level > 0 ? {paddingInlineStart: `calc(${indent} * ${meta.level})`} : undefined,
      }, [
        meta.hasChildren ? expander(toggleLabel, meta.isExpanded, () => config.onToggleItem(item), true)
          : h('span', {class: 'astryx-table__tree-leaf-spacer'}),
        (content !== undefined ? content : props.isContentSuppressed ? null :
          column.renderCell ? column.renderCell(item) : defaultCellRenderer(item, column.key)) as VNodeChild,
      ])};
    },
  };
}

/** `useTableTreeState` 配置（官方 `UseTableTreeStateConfig`）。 */
export interface UseTableTreeStateConfig<T extends Record<string, unknown>> {
  /** The nested root rows and their children. */
  data: T[];
  /** Key extractor — a property name or a function. */
  idKey: (keyof T & string) | ((item: T) => string | number);
  /** Key holding the children array. @default 'children' */
  childrenKey?: string;
  /** Initially expanded row ids. */
  defaultExpandedIds?: Iterable<string>;
  /** Controlled expanded ids. */
  expandedIds?: ReadonlySet<string>;
  /** Called when expanded ids change. */
  onExpandedIdsChange?: (ids: ReadonlySet<string>) => void;
  /** Override expandability for a row. */
  isItemExpandable?: (item: T) => boolean;
  /** Sort siblings before flattening. */
  sortSiblings?: (siblings: T[]) => T[];
  /** Indent step per level. */
  indent?: 'sm' | 'md' | 'lg';
  /** Column that carries the tree affordance. */
  treeColumnKey?: string;
}

/** `useTableTreeState` 返回值（官方 `UseTableTreeStateResult`）。 */
export interface UseTableTreeStateResult<T extends Record<string, unknown>> {
  /** The flattened, currently-visible rows. */
  visibleData: T[];
  /** Ready-to-use config for useTableTreeData. */
  treeConfig: UseTableTreeDataConfig<T>;
  /** The current expanded row ids. */
  expandedIds: ReadonlySet<string>;
  /** Aggregate expansion state. */
  isAllExpanded: boolean | 'indeterminate';
  /** Expand every expandable row. */
  expandAll: () => void;
  /** Collapse every row. */
  collapseAll: () => void;
}

/**
 * 树状态 helpers：把嵌套数据扁平化为可见行，维护 expandedIds。
 *
 * Vue 语义差异：官方用受控/非受控双模式 + useCallback 稳定引用；Vue 版以
 * `shallowRef` 内部状态 + 调用方传入的 `onExpandedIdsChange` 同步。
 */
export function useTableTreeState<T extends Record<string, unknown>>(
  config: UseTableTreeStateConfig<T>,
): UseTableTreeStateResult<T> {
  const getId = (item: T): string => String(
    typeof config.idKey === 'function' ? config.idKey(item) : item[config.idKey],
  );
  const getChildren = (item: T): T[] => {
    const children = item[config.childrenKey ?? 'children'];
    return Array.isArray(children) ? children as T[] : [];
  };
  const isExpandable = (item: T) =>
    config.isItemExpandable?.(item) ?? getChildren(item).length > 0;
  const internalExpanded = shallowRef<ReadonlySet<string>>(new Set(config.defaultExpandedIds));
  const currentExpanded = () => config.expandedIds ?? internalExpanded.value;
  let pending: {base: ReadonlySet<string>; next: ReadonlySet<string>} | null = null;

  function setExpanded(next: ReadonlySet<string>): void {
    const controlled = config.expandedIds;
    if (controlled === undefined) {
      internalExpanded.value = next;
    } else {
      const update = {base: controlled, next};
      pending = update;
      queueMicrotask(() => {
        if (pending === update) pending = null;
      });
    }
    config.onExpandedIdsChange?.(next);
  }

  function toggleItem(item: T): void {
    const current = currentExpanded();
    const next = new Set(pending && pending.base === current ? pending.next : current);
    const id = getId(item);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  }

  const flattened = computed(() => {
    const rows: T[] = [];
    const meta = new Map<string, TableTreeRowMeta>();
    const path = new Set<string>();
    const expandedIds = currentExpanded();
    function walk(siblings: T[], level: number): void {
      const ordered = config.sortSiblings ? config.sortSiblings([...siblings]) : siblings;
      for (const item of ordered) {
        const id = getId(item);
        if (path.has(id)) continue;
        const hasChildren = isExpandable(item);
        const isExpanded = hasChildren && expandedIds.has(id);
        rows.push(item);
        meta.set(id, {id, level, hasChildren, isExpanded});
        if (isExpanded) {
          path.add(id);
          walk(getChildren(item), level + 1);
          path.delete(id);
        }
      }
    }
    walk(config.data, 0);
    return {rows, meta};
  });

  const expandableIds = computed(() => {
    const ids = new Set<string>();
    const path = new Set<string>();
    function walk(siblings: T[]): void {
      for (const item of siblings) {
        const id = getId(item);
        if (path.has(id)) continue;
        if (isExpandable(item)) ids.add(id);
        path.add(id);
        walk(getChildren(item));
        path.delete(id);
      }
    }
    walk(config.data);
    return ids;
  });

  const allExpanded = computed<boolean | 'indeterminate'>(() => {
    const expandedIds = currentExpanded();
    let count = 0;
    for (const id of expandableIds.value) {
      if (expandedIds.has(id)) count += 1;
    }
    if (count === 0) return false;
    return count === expandableIds.value.size ? true : 'indeterminate';
  });

  const expandAll = () => setExpanded(new Set(expandableIds.value));
  const collapseAll = () => setExpanded(new Set<string>());
  const treeConfig: UseTableTreeDataConfig<T> = {
    getRowMeta: item => flattened.value.meta.get(getId(item)),
    onToggleItem: toggleItem,
    get hasExpandableRows() { return expandableIds.value.size > 0; },
    get isAllExpanded() { return allExpanded.value; },
    onExpandAll: expandAll,
    onCollapseAll: collapseAll,
    get indent() { return config.indent; },
    get treeColumnKey() { return config.treeColumnKey; },
  };
  return {
    get visibleData() { return flattened.value.rows; },
    treeConfig,
    get expandedIds() { return currentExpanded(); },
    get isAllExpanded() { return allExpanded.value; },
    expandAll,
    collapseAll,
  };
}
