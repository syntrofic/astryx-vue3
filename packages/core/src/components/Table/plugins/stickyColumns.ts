// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/plugins/stickyColumns/useTableStickyColumns.tsx（813 行）

/**
 * @file plugins/stickyColumns.ts
 * @input 固定列 key（start / end 连续段）
 * @output useTableStickyColumns（表头/单元格 position: sticky + 累计偏移）
 * @position Table 固定列插件，处理偏移、叠放和滚动边缘。
 */

import {mergeRefs, type VueRef} from '../../../composables/useMergedRefs';
import {observeResize} from '../../../utils/sharedResizeObserver';
import type {
  HeaderCellRenderProps,
  BodyCellRenderProps,
  TableColumn,
  TablePlugin,
} from '../Table.types';
import {resolveColumnFloorWidths} from '../columnUtils';
import {collapsedBottom} from '../rowDivider';
import {getLogicalPositionExtraVar} from '../windowing/logicalPositionWidths';
import {
  getLogicalPositionRenderer,
  registerPinnedColumnRuns,
  resolvePinnedKeysRuns,
} from '../windowing/tableColumnAdmission';

/** `useTableStickyColumns` 配置（官方 `UseTableStickyColumnsConfig`）。 */
export interface UseTableStickyColumnsConfig {
  /** Column keys pinned to the START edge（首列到该 key 的连续段）。 */
  startKeys?: string[];
  /** Column keys pinned to the END edge（该 key 到末列的连续段）。 */
  endKeys?: string[];
}

const STICKY_BACKGROUND = 'var(--table-sticky-background, var(--color-background-card))';

const PINNED_ATTRIBUTE = 'data-astryx-table-pinned';
const CARRY = 'carry';
const CARRY_WIDTH = 'width';
const PINNED_DIVIDER_WIDTH = '--_table-row-divider-app-width';
const PINNED_DIVIDER_STYLE = '--_table-row-divider-app-style';
const PINNED_DIVIDER_COLOR = '--_table-row-divider-app-color';

function syncPinnedDividers(
  root: HTMLElement,
  rows?: ReadonlySet<Element>,
): void {
  const changes: [HTMLTableCellElement, string, string[] | null][] = [];
  const cells =
    rows == null
      ? root.querySelectorAll<HTMLTableCellElement>(`[${PINNED_ATTRIBUTE}]`)
      : [...rows].flatMap(row => [
          ...row.querySelectorAll<HTMLTableCellElement>(
            `:scope > [${PINNED_ATTRIBUTE}]`,
          ),
        ]);
  for (const cell of cells) {
    // A row a glide is moving carries its own divider for the glide (its
    // cells' borders are transparent until it ends): leave it be.
    if (cell.parentElement?.hasAttribute('data-astryx-row-gliding') === true) {
      continue;
    }
    const edge = collapsedBottom(cell);
    const dividerWidth =
      parseFloat(
        getComputedStyle(cell).getPropertyValue('--_table-row-divider-width'),
      ) || 0;
    const carried = cell.getAttribute(PINNED_ATTRIBUTE);
    if (edge.isOwn && edge.width === dividerWidth) {
      if (carried !== '') {
        changes.push([cell, '', null]);
      }
      continue;
    }
    // The cell's own border at another width: carry the width alone, so a
    // restyle of its colour or style reaches the pinned divider in CSS.
    if (edge.isOwn) {
      const width = `${edge.width}px`;
      if (
        carried !== CARRY_WIDTH ||
        cell.style.getPropertyValue(PINNED_DIVIDER_WIDTH) !== width
      ) {
        changes.push([cell, CARRY_WIDTH, [width]]);
      }
      continue;
    }
    // A row's border (or a row group's) is painted by the table along the
    // whole row, under the pinned cell too, and follows a restyle in CSS
    // alone: the pinned cell draws nothing over it. Only a cell's border is
    // copied as values.
    const value = edge.isRow
      ? ['0px', 'none', 'transparent']
      : [`${edge.width}px`, edge.style, edge.color];
    const isSame =
      carried === CARRY &&
      cell.style.getPropertyValue(PINNED_DIVIDER_WIDTH) === value[0] &&
      cell.style.getPropertyValue(PINNED_DIVIDER_STYLE) === value[1] &&
      cell.style.getPropertyValue(PINNED_DIVIDER_COLOR) === value[2];
    if (!isSame) {
      changes.push([cell, CARRY, value]);
    }
  }
  for (const [cell, mode, value] of changes) {
    cell.setAttribute(PINNED_ATTRIBUTE, mode);
    const [width, style, color] = value ?? [];
    for (const [name, next] of [
      [PINNED_DIVIDER_WIDTH, width],
      [PINNED_DIVIDER_STYLE, style],
      [PINNED_DIVIDER_COLOR, color],
    ] as const) {
      if (next == null) {
        cell.style.removeProperty(name);
      } else {
        cell.style.setProperty(name, next);
      }
    }
  }
}

function stickyOffset(floor: number, extras: number[]): string {
  if (extras.length === 0) return `${floor}px`;
  const variables = extras.map(index => `var(${getLogicalPositionExtraVar(index)}, 0px)`);
  return `calc(${floor}px + ${variables.join(' + ')})`;
}

function computeStartOffsets(
  columns: ReadonlyArray<TableColumn<Record<string, unknown>>> | undefined,
  startKeys: string[],
): Map<string, string> | null {
  if (!columns || columns.length === 0 || startKeys.length === 0) return null;
  let lastStickyIndex = -1;
  columns.forEach((column, index) => {
    if (startKeys.includes(column.key)) lastStickyIndex = index;
  });
  if (lastStickyIndex === -1) return null;
  const widths = resolveColumnFloorWidths(columns);
  const offsets = new Map<string, string>();
  let cumulative = 0;
  const extras: number[] = [];
  for (let index = 0; index <= lastStickyIndex; index++) {
    const column = columns[index] as TableColumn<Record<string, unknown>>;
    offsets.set(column.key, stickyOffset(cumulative, extras));
    cumulative += widths.get(column.key) ?? 0;
    if (getLogicalPositionRenderer(column)) extras.push(index);
  }
  return offsets;
}

function computeEndOffsets(
  columns: ReadonlyArray<TableColumn<Record<string, unknown>>> | undefined,
  endKeys: string[],
): Map<string, string> | null {
  if (!columns || columns.length === 0 || endKeys.length === 0) return null;
  let firstStickyIndex = -1;
  columns.forEach((column, index) => {
    if (firstStickyIndex === -1 && endKeys.includes(column.key)) {
      firstStickyIndex = index;
    }
  });
  if (firstStickyIndex === -1) return null;
  const widths = resolveColumnFloorWidths(columns);
  const offsets = new Map<string, string>();
  let cumulative = 0;
  const extras: number[] = [];
  for (let index = columns.length - 1; index >= firstStickyIndex; index--) {
    const column = columns[index] as TableColumn<Record<string, unknown>>;
    offsets.set(column.key, stickyOffset(cumulative, extras));
    cumulative += widths.get(column.key) ?? 0;
    if (getLogicalPositionRenderer(column)) extras.push(index);
  }
  return offsets;
}

function stickyStyle(
  offset: string,
  isHeader: boolean,
  edge: 'start' | 'end',
): Record<string, unknown> {
  return edge === 'start'
    ? {
        position: 'sticky',
        insetInlineStart: offset,
        zIndex: isHeader ? 3 : 1,
        overflow: 'visible',
        backgroundColor: STICKY_BACKGROUND,
        backgroundClip: 'padding-box',
      }
    : {
        position: 'sticky',
        insetInlineEnd: offset,
        zIndex: isHeader ? 3 : 1,
        overflow: 'visible',
        backgroundColor: STICKY_BACKGROUND,
        backgroundClip: 'padding-box',
      };
}

/**
 * useTableStickyColumns — 固定列插件。
 */
export function useTableStickyColumns<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableStickyColumnsConfig): TablePlugin<T> {
  /** 每次 transform 用最终列列表计算偏移（列可能被其它插件注入/重排）。 */
  const offsetsFor = (
    columns: ReadonlyArray<TableColumn<T>> | undefined,
  ) => {
    const columnsAsRecord = columns as
      | ReadonlyArray<TableColumn<Record<string, unknown>>>
      | undefined;
    return {
      start: computeStartOffsets(columnsAsRecord, config.startKeys ?? []),
      end: computeEndOffsets(columnsAsRecord, config.endKeys ?? []),
    };
  };

  const withStickyStyle = (
    htmlProps: Record<string, unknown>,
    key: string,
    isHeader: boolean,
    columns: ReadonlyArray<TableColumn<T>> | undefined,
  ): Record<string, unknown> => {
    const offsets = offsetsFor(columns);
    const startOffset = offsets.start?.get(key);
    const endOffset = offsets.end?.get(key);
    const sticky =
      startOffset != null
        ? {offset: startOffset, edge: 'start' as const}
        : endOffset != null
          ? {offset: endOffset, edge: 'end' as const}
          : null;
    if (sticky == null) return htmlProps;
    const run = offsets[sticky.edge];
    const edgeKey = run && Array.from(run.keys()).reverse().find(candidate =>
      sticky.edge === 'start' || !offsets.start?.has(candidate));
    const isBoundary = key === edgeKey;
    return {
      ...htmlProps,
      style: {
        ...((htmlProps.style as Record<string, unknown>) ?? {}),
        ...stickyStyle(sticky.offset, isHeader, sticky.edge),
      },
      'data-astryx-sticky-column': sticky.edge,
      [PINNED_ATTRIBUTE]: '',
      'data-astryx-sticky-edge': isBoundary ? sticky.edge : undefined,
    };
  };

  const startVar = '--table-sticky-shadow-start';
  const endVar = '--table-sticky-shadow-end';
  let wrapper: HTMLElement | null = null;
  let detach: (() => void) | undefined;
  const setWrapper = (node: HTMLElement | null) => {
    if (node === wrapper) return;
    detach?.();
    wrapper = node;
    if (node == null) return;
    const update = () => {
      const maxScroll = node.scrollWidth - node.clientWidth;
      const distance = Math.abs(node.scrollLeft);
      node.style.setProperty(startVar, maxScroll > 1 && distance > 1 ? '1' : '0');
      node.style.setProperty(endVar, maxScroll > 1 && distance < maxScroll - 1 ? '1' : '0');
    };
    const view = node.ownerDocument.defaultView;
    let frame: number | undefined;
    const refresh = () => {
      if (!view || frame !== undefined) return;
      frame = view.requestAnimationFrame(() => {
        frame = undefined;
        update();
        syncPinnedDividers(node);
      });
    };
    const dividerEvents = ['pointerover', 'pointerout', 'focusin', 'focusout'];
    for (const event of dividerEvents) node.addEventListener(event, refresh, {passive: true});
    const contentObserver = typeof MutationObserver === 'undefined' ? null : new MutationObserver(refresh);
    contentObserver?.observe(node, {subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-selected', 'data-status']});
    node.addEventListener('scroll', update, {passive: true});
    const stopViewportResize = observeResize(node, refresh);
    const table = node.querySelector('table');
    const stopTableResize = table ? observeResize(table, refresh) : undefined;
    update();
    refresh();
    detach = () => {
      stopViewportResize();
      stopTableResize?.();
      node.removeEventListener('scroll', update);
      for (const event of dividerEvents) node.removeEventListener(event, refresh);
      contentObserver?.disconnect();
      if (frame !== undefined) view?.cancelAnimationFrame(frame);
      node.style.removeProperty(startVar);
      node.style.removeProperty(endVar);
    };
  };
  let innerRef: VueRef<HTMLElement>;
  let wrapperRef = mergeRefs<HTMLElement>(setWrapper);
  const plugin: TablePlugin<T> = {
    rowModel: 'flat',
    transformScrollWrapper(props) {
      const hasStart = (config.startKeys?.length ?? 0) > 0;
      const hasEnd = (config.endKeys?.length ?? 0) > 0;
      if (!hasStart && !hasEnd) return props;
      const existingRef = props.htmlProps.ref as VueRef<HTMLElement>;
      if (existingRef !== innerRef) {
        innerRef = existingRef;
        wrapperRef = mergeRefs<HTMLElement>(setWrapper, innerRef);
      }
      return {
        ...props,
        htmlProps: {
          ...props.htmlProps,
          ref: wrapperRef,
          'data-astryx-sticky-start': hasStart ? '' : undefined,
          'data-astryx-sticky-end': hasEnd ? '' : undefined,
        },
        xstyle: [...props.xstyle, {
          ...(hasStart ? {'--_scroll-fade-start-0': '0px', '--_scroll-fade-start-1': '0px'} : {}),
          ...(hasEnd ? {'--_scroll-fade-end-0': '0px', '--_scroll-fade-end-1': '0px'} : {}),
        }],
      };
    },
    transformHeaderCell(
      props: HeaderCellRenderProps,
      column: TableColumn<T>,
      _columnIndex: number,
      columns: ReadonlyArray<TableColumn<T>>,
    ): HeaderCellRenderProps {
      return {
        ...props,
        htmlProps: withStickyStyle(props.htmlProps, column.key, true, columns),
      };
    },
    transformBodyCell(
      props: BodyCellRenderProps,
      column: TableColumn<T>,
      _item: T,
      _columnIndex: number,
      columns: ReadonlyArray<TableColumn<T>>,
    ): BodyCellRenderProps {
      return {
        ...props,
        htmlProps: withStickyStyle(props.htmlProps, column.key, false, columns),
      };
    },
  };
  // 告诉 Table / 列窗口化本插件的固定列段（官方 `registerPinnedColumnRuns`）：
  // 固定列始终挂载，不被列窗口化卸载。
  registerPinnedColumnRuns(plugin, columns =>
    resolvePinnedKeysRuns(
      columns,
      config.startKeys ?? [],
      config.endKeys ?? [],
    ),
  );
  return plugin;
}
