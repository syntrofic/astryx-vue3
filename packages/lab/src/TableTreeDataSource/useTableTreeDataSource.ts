// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Astryx Lab 0.7.23 useTableTreeDataSource.

import {computed, h, nextTick, onActivated, onDeactivated, onScopeDispose, shallowRef, useId, watch} from 'vue';
import {
  TableCell,
  TableRow,
  useTableTreeState,
  type TablePlugin,
  type UseTableTreeDataConfig,
  type UseTableTreeStateConfig,
} from '@syntrofic/core/Table';
import {mergeRefs} from '@syntrofic/core/utils';
import {createKeyedLoads} from '../TableRowExpansionDataSource/keyedLoads';
import {LoadStatus} from '../TableRowExpansionDataSource/loadStatus';

export interface UseTableTreeDataSourceConfig<T extends Record<string, unknown>>
  extends Pick<
    UseTableTreeStateConfig<T>,
    'idKey' | 'childrenKey' | 'sortSiblings' | 'indent' | 'treeColumnKey'
  > {
  /** The root rows. A row can carry its children already, under `childrenKey`. */
  data: T[];
  /**
   * Whether a row without loaded children shows an expander. Define it
   * outside the component, or memoize it, so the tree is not flattened again
   * on each render.
   */
  isItemExpandable: (item: T) => boolean;
  /**
   * Fetches the children of one row when it expands. The signal aborts when
   * the row collapses, when resetKey changes, or when the component that
   * calls the hook unmounts.
   */
  loadChildren: (item: T, options: {signal: AbortSignal}) => Promise<T[]>;
  /**
   * A change to this value forgets the loaded children and collapses every row.
   * Values are compared with `Object.is`, so pass a string or a stable
   * object, not a new array on each render.
   */
  resetKey?: unknown;
  /** Visible in the loading row, and announced each time a visible row starts to load. */
  loadingLabel: string;
  /** Visible in the error row, and announced each time the load of a visible row fails. */
  errorLabel: string;
  /** The name of the action that loads the children again after a failure. */
  retryLabel: string;
}

export interface UseTableTreeDataSourceResult<T extends Record<string, unknown>> {
  /** The rows to show. Pass them to Table data. */
  visibleData: T[];
  /** Pass it to useTableTreeData. */
  treeConfig: UseTableTreeDataConfig<T>;
  /** Pass it to Table after the tree plugin. It shows the loading and error rows. */
  plugin: TablePlugin<T>;
}

const TREE_EXPANDER = 'button[aria-expanded]:not([aria-haspopup]):not([data-expansion-toggle])';

export function useTableTreeDataSource<T extends Record<string, unknown>>(
  config: UseTableTreeDataSourceConfig<T>,
): UseTableTreeDataSourceResult<T> {
  const prefix = useId();
  const expanded = shallowRef<ReadonlySet<string>>(new Set());
  const parentRows = new Map<string, HTMLTableRowElement>();
  const emptyResults = new Map<string, {row: HTMLTableRowElement; index: number}>();
  const revision = shallowRef(0);
  const scope = computed(() => {
    void config.resetKey;
    return createKeyedLoads<T[]>();
  });
  const stop = watch(
    scope,
    (loads, _, onCleanup) => {
      expanded.value = new Set();
      revision.value++;
      const unsubscribe = loads.subscribe(() => {
        revision.value++;
        emptyResults.forEach(({row, index}, id) => {
          if (loads.get(id)?.status !== 'loaded') return;
          emptyResults.delete(id);
          void nextTick(() => {
            // A leaf loses its expander. Keep keyboard focus in that cell.
            const cell = row.isConnected ? row.cells.item(index) : null;
            if (!cell || row.contains(row.ownerDocument.activeElement)) return;
            if (!cell.hasAttribute('tabindex')) cell.tabIndex = -1;
            cell.focus();
          });
        });
      });
      onCleanup(() => {
        unsubscribe();
        expanded.value.forEach((id) => loads.release(id));
        emptyResults.clear();
        parentRows.clear();
      });
    },
    {immediate: true, flush: 'sync'},
  );
  onScopeDispose(stop);

  const getId = (item: T) =>
    String(typeof config.idKey === 'function' ? config.idKey(item) : item[config.idKey]);
  const childrenOf = (item: T) => {
    const children = item[config.childrenKey ?? 'children'];
    return Array.isArray(children) ? (children as T[]) : null;
  };
  const load = (id: string, item: T) => {
    scope.value.load(id, async (signal) => {
      const children = await config.loadChildren(item, {signal});
      if (!signal.aborted && children.length === 0) {
        const row = parentRows.get(id);
        const cell = row?.ownerDocument.activeElement?.closest('td');
        if (row && cell?.parentElement === row) emptyResults.set(id, {row, index: cell.cellIndex});
      }
      return children;
    });
  };

  const tree = computed(() => {
    void revision.value;
    const byId = new Map<string, T>();
    const path = new Set<string>();
    function attach(items: T[]): T[] {
      return items.map((item) => {
        const id = getId(item);
        if (path.has(id)) return item;
        const state = scope.value.get(id);
        const children = state?.status === 'loaded' ? state.value : childrenOf(item);
        let row = item;
        if (children != null) {
          path.add(id);
          row = {...item, [config.childrenKey ?? 'children']: attach(children)};
          path.delete(id);
        }
        byId.set(id, row);
        return row;
      });
    }
    return {rows: attach(config.data), byId};
  });

  // KeepAlive retains the expansion state even while the table is detached.
  // Cancel pending work then restart only the loads that were interrupted.
  onDeactivated(() => {
    expanded.value.forEach(id => scope.value.release(id));
    emptyResults.clear();
  });
  onActivated(() => {
    const {byId} = tree.value;
    expanded.value.forEach(id => {
      const item = byId.get(id);
      if (item && childrenOf(item) == null && !scope.value.get(id)) load(id, item);
    });
  });

  const state = useTableTreeState<T>({
    get idKey() {
      return config.idKey;
    },
    get childrenKey() {
      return config.childrenKey;
    },
    get treeColumnKey() {
      return config.treeColumnKey;
    },
    get indent() {
      return config.indent;
    },
    get sortSiblings() {
      return config.sortSiblings;
    },
    get data() {
      return tree.value.rows;
    },
    get expandedIds() {
      return expanded.value;
    },
    isItemExpandable(item) {
      const children = childrenOf(item);
      return children == null ? config.isItemExpandable(item) : children.length > 0;
    },
    onExpandedIdsChange(next) {
      const {byId} = tree.value;
      next.forEach((id) => {
        const item = byId.get(id);
        if (!expanded.value.has(id) && item && childrenOf(item) == null) load(id, item);
      });
      expanded.value.forEach((id) => {
        if (!next.has(id)) scope.value.release(id);
      });
      expanded.value = next;
    },
  });
  const entry = (id: string) => {
    void revision.value;
    return expanded.value.has(id) ? scope.value.get(id) : undefined;
  };
  const plugin: TablePlugin<T> = {
    rowModel: 'tree',
    transformBodyCell(props, column, item, _index, columns) {
      const id = getId(item);
      if (entry(id)?.status !== 'failed') return props;
      const key =
        columns.find((col) => col.key === config.treeColumnKey)?.key ??
        columns.find((col) => !col.key.startsWith('__'))?.key ??
        columns[0]?.key;
      return column.key === key ? {...props, htmlProps: {...props.htmlProps, id: prefix + '-' + id}} : props;
    },
    transformBodyRow(props, item) {
      const id = getId(item);
      const current = entry(id);
      if (current == null || current.status === 'loaded') return props;
      const isLoading = current.status === 'loading';
      const track = (row: HTMLTableRowElement | null) => {
        if (!row) return;
        parentRows.set(id, row);
        return () => {
          if (parentRows.get(id) === row) parentRows.delete(id);
        };
      };
      return {
        ...props,
        ref: mergeRefs(props.ref, track),
        htmlProps: isLoading ? {...props.htmlProps, 'aria-busy': true} : props.htmlProps,
        afterRow: [
          props.afterRow,
          h(TableRow, {}, () =>
            h(TableCell, {colSpan: 999, 'aria-busy': isLoading || undefined}, () =>
              h(LoadStatus, {
                failed: !isLoading,
                loadingLabel: config.loadingLabel,
                errorLabel: config.errorLabel,
                retryLabel: config.retryLabel,
                onRetry(event: MouseEvent) {
                  const doc = (event.currentTarget as HTMLElement).ownerDocument;
                  const expander =
                    doc.getElementById(prefix + '-' + id)?.querySelector<HTMLElement>(TREE_EXPANDER) ??
                    parentRows.get(id)?.querySelector<HTMLElement>(TREE_EXPANDER);
                  expander?.focus();
                  load(id, item);
                },
              }),
            ),
          ),
        ],
      };
    },
  };
  return {
    get visibleData() {
      return state.visibleData;
    },
    treeConfig: state.treeConfig,
    plugin,
  };
}
