// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Astryx Lab 0.7.23 useTableServerPagination.

import {computed, h, onActivated, onBeforeUnmount, onDeactivated, onMounted, shallowRef, watch, type VNodeChild} from 'vue';
import type {TablePlugin, UseTablePaginationConfig} from '@syntrofic/core/Table';
import {useAnnounce} from '@syntrofic/core/composables';
import {useComponentTranslator} from '@syntrofic/core/i18n';
import {Pagination} from '@syntrofic/core/Pagination';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {Spinner} from '@syntrofic/core/Spinner';

/** One page that a server loader returns. */
export interface TableServerPage<T> {
  rows: T[];
  /**
   * The number of rows on all pages, the same value core Pagination calls
   * totalItems. A value that is not a finite number fails the request.
   */
  totalItems: number;
}

/** What the loader receives for each page request. */
export interface TableServerPageRequest {
  /** The requested page, from 1. */
  page: number;
  pageSize: number;
  /** Aborts when a newer request, a reset, or an unmount replaces this one. */
  signal: AbortSignal;
}

export interface UseTableServerPaginationConfig<T extends Record<string, unknown>> {
  loadPage: (request: TableServerPageRequest) => Promise<TableServerPage<T>>;
  /**
   * A change to this value returns to the first page, for example after a
   * sort or filter change. Values are compared with `Object.is`, so pass a
   * string or a stable object, not a new array on each render.
   */
  resetKey?: unknown;
  /**
   * Rows per page. A change returns to the first page.
   * @default 10
   */
  pageSize?: number;
  /** Display options for the pagination controls. */
  pagination?: Omit<
    UseTablePaginationConfig,
    'page' | 'onPageChange' | 'totalItems' | 'totalPages' | 'hasMore' | 'pageSize'
  >;
  /**
   * The words that screen readers hear, politely, when a page starts to load,
   * such as `page => \`Loading page ${page}\``.
   */
  formatLoadingLabel: (page: number) => string;
}

export interface UseTableServerPaginationResult<T extends Record<string, unknown>> {
  /** The rows of the shown page. They stay in place while another page loads. */
  data: T[];
  plugin: TablePlugin<T>;
  /** The shown page, from 1. */
  page: number;
  /** The row count that the shown page reported, or 0 before the first page loads. */
  totalItems: number;
  isLoading: boolean;
  /** Why the latest request failed, or null. */
  error: Error | null;
  /** Requests the latest requested page again. */
  retry: () => void;
}

export function useTableServerPagination<T extends Record<string, unknown>>(
  config: UseTableServerPaginationConfig<T>,
): UseTableServerPaginationResult<T> {
  const pageSize = computed(() => {
    const size = config.pageSize ?? 10;
    return Number.isFinite(size) ? Math.max(1, Math.floor(size)) : 10;
  });
  const shown = shallowRef<TableServerPage<T> & {page: number}>({page: 1, totalItems: 0, rows: []});
  const loading = shallowRef(true);
  const error = shallowRef<Error | null>(null);
  const latest = shallowRef(1);
  const announce = useAnnounce();
  const t = useComponentTranslator();
  let current: AbortController | undefined;

  async function request(page: number) {
    current?.abort();
    current = new AbortController();
    const {signal} = current;
    latest.value = page;
    error.value = null;
    loading.value = true;
    const size = pageSize.value;
    try {
      // Deleting rows may shrink the result beyond the requested page.
      // A redirect always decreases the target, so this terminates.
      while (!signal.aborted) {
        const result = await config.loadPage({page, pageSize: size, signal});
        if (signal.aborted) return;
        if (!Number.isFinite(result.totalItems) || result.totalItems < 0) {
          throw new Error('loadPage returned no row count in totalItems.');
        }
        const last = Math.max(1, Math.ceil(result.totalItems / size));
        if (page <= last) {
          shown.value = {...result, page};
          return;
        }
        page = last;
      }
    } catch (reason) {
      if (!signal.aborted)
        error.value = reason instanceof Error ? reason : new Error('The request failed.', {cause: reason});
    } finally {
      if (!signal.aborted) loading.value = false;
    }
  }
  let stop: (() => void) | undefined;
  function connect() {
    if (stop) return;
    const stopRequests = watch(
      [() => config.resetKey, pageSize],
      () => { void request(1); },
      {immediate: true},
    );
    const stopAnnouncing = watch(
      () => (loading.value ? config.formatLoadingLabel(latest.value) : null),
      (label) => {
        if (label) announce(label, 'polite');
      },
      {immediate: true},
    );
    stop = () => {
      stopRequests();
      stopAnnouncing();
      current?.abort();
    };
  }
  function disconnect() {
    stop?.();
    stop = undefined;
  }
  onMounted(connect);
  onActivated(connect);
  onDeactivated(disconnect);
  onBeforeUnmount(disconnect);

  const snapshot = computed(() => Object.freeze({isLoading: loading.value}));
  const listeners = new Set<() => void>();
  watch(loading, () => listeners.forEach((listener) => listener()), {flush: 'sync'});
  let changingSize = false;
  function controls(side: 'above' | 'below', totalPages: number) {
    const {
      variant = 'pages',
      size = 'md',
      align = 'center',
      position,
      pageSizeOptions,
      onPageSizeChange,
      label = t('@astryx.table.pagination.label'),
    } = config.pagination ?? {};
    const name =
      position === 'both'
        ? t(
            side === 'above' ? '@astryx.table.pagination.labelAbove' : '@astryx.table.pagination.labelBelow',
            {label},
          )
        : label;
    const spinner = (before: boolean) =>
      h(
        'span',
        {
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            [before ? 'marginInlineEnd' : 'marginInlineStart']: 'var(--spacing-2)',
            visibility: !loading.value || (before && align !== 'end') ? 'hidden' : undefined,
          },
        },
        [h(Spinner, {size: 'sm', 'aria-hidden': 'true'})],
      );
    return h(
      'div',
      {
        key: side,
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: align === 'center' ? align : 'flex-' + align,
          [side === 'above' ? 'marginBottom' : 'marginTop']: 'var(--spacing-2)',
        },
      },
      [
        h('div', {style: {display: 'inline-flex', alignItems: 'center'}}, [
          align !== 'start' && spinner(true),
          h(Pagination, {
            page: shown.value.page,
            totalItems: shown.value.totalItems,
            totalPages,
            pageSize: pageSize.value,
            pageSizeOptions,
            label: name,
            variant,
            size,
            isDisabled: loading.value,
            onChange(next: number) {
              if (!changingSize) void request(next);
            },
            onPageSizeChange:
              onPageSizeChange &&
              ((next: number) => {
                changingSize = true;
                queueMicrotask(() => {
                  changingSize = false;
                });
                onPageSizeChange(next);
              }),
          }),
          align !== 'end' && spinner(false),
        ]),
      ],
    );
  }
  const plugin: TablePlugin<T> = {
    rowModel: 'flat',
    renderState: {
      getSnapshot: () => snapshot.value,
      getServerSnapshot: () => snapshot.value,
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    },
    transformTable: (props) =>
      !loading.value
        ? props
        : {
            ...props,
            htmlProps: {...props.htmlProps, 'aria-busy': true},
          },
    transformBodyRow: (props) =>
      !loading.value
        ? props
        : {
            ...props,
            htmlProps: {...props.htmlProps, inert: true},
            xstyle: [...props.xstyle, {opacity: 0.5}],
          },
    transformScrollWrapper(props, context) {
      if (
        !loading.value ||
        shown.value.rows.length ||
        context?.mode !== 'data' ||
        context.rowModel !== 'flat'
      )
        return props;
      const rows = Array.from({length: Math.min(pageSize.value, 5)}, (_, index) =>
        h('div', {key: index, style: {padding: 'var(--spacing-3)'}}, [h(Skeleton, {height: 16, index})]),
      );
      return {...props, afterTable: [props.afterTable, h('div', {'aria-hidden': 'true'}, rows)]};
    },
    transformTableContext(children: VNodeChild) {
      const total = Math.ceil(shown.value.totalItems / pageSize.value);
      const position = config.pagination?.position ?? 'below';
      if (total === 1 || position === 'none') return children;
      return [
        (position === 'above' || position === 'both') && controls('above', total),
        children,
        (position === 'below' || position === 'both') && controls('below', total),
      ];
    },
  };
  return {
    get data() {
      return shown.value.rows;
    },
    get page() {
      return shown.value.page;
    },
    get totalItems() {
      return shown.value.totalItems;
    },
    get isLoading() {
      return loading.value;
    },
    get error() {
      return error.value;
    },
    retry: () => {
      void request(latest.value);
    },
    plugin,
  };
}
