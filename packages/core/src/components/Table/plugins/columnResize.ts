// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of @astryxdesign/core Table/plugins/columnResize/useTableColumnResize.

import {h, type CSSProperties} from 'vue';
import {mergeRefs, type MergedRefValue, type VueRef} from '../../../composables/useMergedRefs';
import {observeResize} from '../../../utils/sharedResizeObserver';
import {cx, type ClassInput} from '../../../utils';
import {
  DEFAULT_FLEXIBLE_COLUMN_MIN_WIDTH,
  DEFAULT_MIN_COLUMN_WIDTH,
} from '../columnUtils';
import type {ColumnWidth, TableColumn, TablePlugin} from '../Table.types';
import TableColumnResizeHandle from './TableColumnResizeHandle.vue';

export interface UseTableColumnResizeConfig {
  columnWidths?: Record<string, number>;
  onColumnResizeEnd?: (updates: Record<string, number>) => void;
  minWidth?: number;
  maxWidth?: number;
  columns?: ReadonlyArray<TableColumn<Record<string, unknown>>>;
}

export function resolveColumnMinWidth(width: ColumnWidth | undefined, override?: number): number {
  if (override != null) return override;
  if (!width) return DEFAULT_FLEXIBLE_COLUMN_MIN_WIDTH;
  return width.type === 'pixel' ? width.value : (width.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH);
}

function isProportional(width: ColumnWidth | undefined): boolean {
  return width == null || width.type === 'proportional';
}

export interface ColumnResizeRuntime {
  readConfig: () => UseTableColumnResizeConfig;
  activeDrag: (() => void) | null;
}

export function useTableColumnResize<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableColumnResizeConfig): TablePlugin<T> {
  const runtime: ColumnResizeRuntime = {
    readConfig: () => config,
    activeDrag: null,
  };
  let measureHost: Element | null = null;
  let stopMeasure: (() => void) | undefined;
  let stopScrollGate: (() => void) | undefined;
  let innerViewportRef: VueRef<HTMLElement>;
  let mergedViewportRef: ReturnType<typeof mergeRefs<HTMLElement>> | undefined;

  function attachTable(host: MergedRefValue<Element>) {
    // The ref target is a plain `<div>`, so the value is its element or null;
    // the wider union only exists because Vue's VNodeRef also allows a
    // component instance.
    const element = host instanceof Element ? host : null;
    if (element === measureHost) return;
    measureHost = element;
    stopMeasure?.();
    stopMeasure = undefined;
    const table = element?.querySelector('table');
    if (!table) return;
    stopMeasure = observeResize(table, () => {
      const bounds = table.getBoundingClientRect();
      let offset = 0;
      for (const handle of table.querySelectorAll('[data-resize-handle]')) {
        offset = Math.max(offset, handle.getBoundingClientRect().top - bounds.top);
      }
      table.style.setProperty('--table-resize-height', `${bounds.height}px`);
      table.style.setProperty('--table-resize-offset', `${offset}px`);
    });
  }

  function attachScrollGate(viewport: HTMLElement | null) {
    stopScrollGate?.();
    stopScrollGate = undefined;
    if (!viewport) return;

    const hasScrollEnd = 'onscrollend' in viewport;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clear = () => viewport.style.removeProperty('--resize-hint-gate');
    const scroll = () => {
      viewport.style.setProperty('--resize-hint-gate', 'transparent');
      if (!hasScrollEnd) {
        clearTimeout(timer);
        timer = setTimeout(clear, 120);
      }
    };
    viewport.addEventListener('scroll', scroll, {passive: true});
    if (hasScrollEnd) viewport.addEventListener('scrollend', clear, {passive: true});
    stopScrollGate = () => {
      viewport.removeEventListener('scroll', scroll);
      if (hasScrollEnd) viewport.removeEventListener('scrollend', clear);
      clearTimeout(timer);
      clear();
    };
  }

  return {
    transformTableContext(children) {
      return h('div', {ref: attachTable, style: {display: 'contents'}}, children as never);
    },
    transformHeaderRow(props) {
      return {
        ...props,
        htmlProps: {
          ...props.htmlProps,
          class: cx(props.htmlProps.class as ClassInput, 'astryx-table__resize-row'),
        },
      };
    },
    transformScrollWrapper(props) {
      const ref = props.htmlProps.ref as VueRef<HTMLElement>;
      if (!mergedViewportRef || ref !== innerViewportRef) {
        innerViewportRef = ref;
        mergedViewportRef = mergeRefs(attachScrollGate, ref);
      }
      return {...props, htmlProps: {...props.htmlProps, ref: mergedViewportRef}};
    },
    transformHeaderCell(props, column) {
      if (column.resizable === false) return props;

      const resizableColumns = config.columns?.filter(candidate => candidate.resizable !== false);
      const index = resizableColumns?.findIndex(candidate => candidate.key === column.key) ?? -1;
      const proportional = isProportional(column.width);
      if (resizableColumns && index >= 0 && index === resizableColumns.length - 1 && proportional) {
        return props;
      }
      const neighborKey = proportional && index >= 0 ? resizableColumns?.[index + 1]?.key : undefined;
      const width = config.columnWidths?.[column.key];
      const px = width != null && Number.isFinite(width) ? `${width}px` : undefined;
      const style = props.htmlProps.style as CSSProperties | undefined;

      return {
        ...props,
        htmlProps: {
          ...props.htmlProps,
          style: px ? {...style, width: px, minWidth: px, maxWidth: px} : style,
        },
        overlay: [props.overlay, h(TableColumnResizeHandle, {
          key: `resize-${column.key}`,
          columnKey: column.key,
          columnHeader: column.header ?? column.key,
          currentWidth: width,
          minWidth: resolveColumnMinWidth(column.width, config.minWidth),
          maxWidth: config.maxWidth ?? Infinity,
          neighborKey,
          runtime,
        })],
        xstyle: [...props.xstyle, {position: 'relative', overflow: 'visible'}],
      };
    },
  };
}
