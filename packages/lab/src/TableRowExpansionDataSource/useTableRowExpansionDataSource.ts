// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Astryx Lab 0.7.23 useTableRowExpansionDataSource.

import {computed, defineComponent, h, ref, shallowRef, watch, onMounted, onActivated, onDeactivated, onBeforeUnmount, type VNodeChild} from 'vue';
import {createKeyedLoads} from './keyedLoads';
import {LoadStatus} from './loadStatus';

export interface UseTableRowExpansionDataSourceConfig<
  T extends Record<string, unknown>,
  D,
> {
  /** The key that useTableRowExpansion uses for the row. */
  getRowKey: (item: T) => string;
  /**
   * Fetches the row's detail content. The signal aborts when the row
   * collapses, when resetKey changes, or when the table unmounts. The hook
   * reads the latest function, so it can change on each render.
   */
  loadContent: (item: T, options: {signal: AbortSignal}) => Promise<D>;
  /** Renders the loaded content in the detail panel. */
  renderContent: (content: D, item: T) => VNodeChild;
  /**
   * A change to this value forgets the loaded content, so open rows load again.
   * Values are compared with `Object.is`, so pass a string or a stable
   * object, not a new array on each render.
   */
  resetKey?: unknown;
  /** Visible and announced while the content loads. */
  loadingLabel: string;
  /** Visible and announced when the load fails. */
  errorLabel: string;
  /** The name of the action that loads the content again after a failure. */
  retryLabel: string;
}

export interface UseTableRowExpansionDataSourceResult<
  T extends Record<string, unknown>,
> {
  /**
   * Pass it to useTableRowExpansion as renderExpanded. It keeps its identity
   * while getRowKey, renderContent, the labels and resetKey keep theirs, so
   * a toggle renders no other row again.
   */
  renderExpanded: (item: T) => VNodeChild;
}

export function useTableRowExpansionDataSource<T extends Record<string, unknown>, D>(
  config: UseTableRowExpansionDataSourceConfig<T, D>,
): UseTableRowExpansionDataSourceResult<T> {
  const store = computed(() => {
    // A new scope abandons cached answers for the previous dataset.
    void config.resetKey;
    return createKeyedLoads<D>();
  });
  const DetailPanel = defineComponent({
    name: 'TableRowDetailPanel',
    props: ['item', 'rowKey'],
    setup(props) {
      const panel = ref<HTMLDivElement | null>(null);
      const state = shallowRef(store.value.get(props.rowKey));
      if (state.value?.status === 'failed') state.value = undefined;
      const load = () => store.value.load(props.rowKey, signal => config.loadContent(props.item, {signal}));
      let stop: (() => void) | undefined;
      function connect() {
        if (stop) return;
        stop = watch([store, () => props.rowKey], ([loads, key], _, onCleanup) => {
          const refresh = () => { state.value = loads.get(key); };
          const unsubscribe = loads.subscribe(refresh);
          onCleanup(() => { unsubscribe(); loads.release(key); });
          load();
          refresh();
        }, {immediate: true, flush: 'sync'});
      }
      function disconnect() {
        stop?.();
        stop = undefined;
      }
      onMounted(connect);
      onActivated(connect);
      onDeactivated(disconnect);
      onBeforeUnmount(disconnect);
      return () => {
        const entry = state.value;
        return h('div', {ref: panel, tabindex: -1, 'aria-busy': !entry || entry.status === 'loading' || undefined}, [
          entry?.status === 'loaded' ? config.renderContent(entry.value, props.item) : h(LoadStatus, {
            failed: entry?.status === 'failed', loadingLabel: config.loadingLabel,
            errorLabel: config.errorLabel, retryLabel: config.retryLabel,
            onRetry() { panel.value?.focus(); load(); },
          }),
        ]);
      };
    },
  });
  return {
    renderExpanded(item) {
      const key = config.getRowKey(item);
      return h(DetailPanel, {key, item, rowKey: key});
    },
  };
}
