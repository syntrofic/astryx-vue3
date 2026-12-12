// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file useTableInfinityVirtualization.ts
 * @input Row and column providers indexed by position, with fixed or per-item sizes
 * @output useTableInfinityVirtualization and its TableInfinityOptions type:
 *   bounded data and an ordinary Table plugin with two logical scroll axes
 * @position Experimental Table windowing in Lab; stable Table stays unchanged
 */
import {
  computed,
  h,
  onScopeDispose,
  shallowRef,
  useId,
  watch,
  watchPostEffect,
  type FunctionalComponent,
  type VNodeChild,
} from 'vue';
import {pixel, type TableColumn, type TablePlugin, type TableProps} from '@syntrofic/core/Table';
import {toStyle, type XStyle} from '@syntrofic/core/utils';
import InfinityScrollbar from './InfinityScrollbar.vue';
import {
  endPosition,
  fitMinimums,
  itemDistance,
  itemSize,
  jumpToItem,
  logicalPosition,
  scrollFraction,
  stepPosition,
  typicalSize,
  type ScrollGeometry,
} from './scrollWindow';
import {useTableInfinityScroll} from './useTableInfinityScroll';
import type {TableInfinityMeasuredRows} from './useTableInfinityMeasuredRows';

const styles = {
  frame: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) var(--spacing-3)',
    gridTemplateRows: 'minmax(0, 1fr) auto',
    justifySelf: 'start',
  },
  height: (height: number) => ({blockSize: height + 'px'}),
  tableWidth: (width: number) => ({inlineSize: width + 'px'}),
  cell: {boxSizing: 'border-box', paddingBlock: 0},
  header: {position: 'relative', zIndex: 1, backgroundColor: 'var(--color-background-surface)'},
} as const;

const Viewport: FunctionalComponent<{
  children: VNodeChild;
  htmlProps?: Record<string, unknown>;
  xstyle?: XStyle[];
  beforeTable?: VNodeChild;
  afterTable?: VNodeChild;
}> = ({htmlProps = {}, xstyle = [], beforeTable, children, afterTable}) =>
  h('div', {...htmlProps, style: [{overflow: 'clip'}, toStyle(...xstyle), htmlProps.style]}, [
    beforeTable,
    children,
    afterTable,
  ]);
Viewport.inheritAttrs = false;

/** One size in CSS pixels for every item, or each item's size by its zero-based index. */
type ItemSize = number | ((index: number) => number);

/** Options of `useTableInfinityVirtualization`. */
export interface TableInfinityOptions<T extends Record<string, unknown>> {
  rowCount: number;
  columnCount: number;
  rowHeight: ItemSize;
  columnWidth: ItemSize;
  /**
   * The smallest height a `rowHeight` function gives a row. A very large
   * viewport can raise it so the mounted cells fit the cell budget.
   */
  minimumRowHeight?: number;
  /**
   * The smallest width a `columnWidth` function gives a column. A very large
   * viewport can raise it so the mounted cells fit the cell budget.
   */
  minimumColumnWidth?: number;
  /** Change it when the data behind the indices changes. */
  dataGeneration?: string | number;
  /** Change it when a size function gives other sizes for the same data. */
  sizeGeneration?: string | number;
  /**
   * Rows take the height of one column's cell: pass the value of
   * `useTableInfinityMeasuredRows`. `rowHeight` is the estimate until a row is
   * measured.
   */
  measuredRows?: TableInfinityMeasuredRows;
  viewportWidth: number;
  /** Body viewport only; the header stays above it. */
  viewportHeight: number;
  headerHeight: number;
  direction?: 'ltr' | 'rtl';
  viewportLabel: string;
  rowScrollbarLabel: string;
  columnScrollbarLabel: string;
  getRow: (index: number) => T;
  getColumn: (index: number) => TableColumn<T>;
}

const DEFAULT_MINIMUM_ROW_HEIGHT = 16;
const DEFAULT_MINIMUM_COLUMN_WIDTH = 24;

function validateAxis({itemCount, itemHeight, viewportHeight}: ScrollGeometry) {
  if (
    !Number.isInteger(itemCount) ||
    itemCount < 1 ||
    itemCount > 1_000_000_000 ||
    !Number.isInteger(itemHeight) ||
    itemHeight <= 0 ||
    itemHeight > 65_536 ||
    !Number.isInteger(viewportHeight) ||
    viewportHeight <= 0 ||
    viewportHeight > 65_536
  ) {
    throw new RangeError('Table Infinity requires a positive count and fixed, whole-pixel geometry.');
  }
}

function buildAxis(
  itemCount: number,
  size: ItemSize,
  minimum: number,
  viewportHeight: number,
): ScrollGeometry {
  if (typeof size === 'number') {
    return {itemCount, itemHeight: size, viewportHeight};
  }
  return {
    itemCount,
    itemHeight: typicalSize(itemCount, size, minimum),
    viewportHeight,
    itemSizes: {getSize: size, minimum},
  };
}

// Inline sizing callbacks remain fixed until either generation changes.
function holdSize() {
  let held: {size: ItemSize; data: unknown; generation: unknown} | undefined;
  return (size: ItemSize, data: unknown, generation: unknown) => {
    if (
      !held ||
      typeof size !== 'function' ||
      typeof held.size !== 'function' ||
      !Object.is(held.data, data) ||
      !Object.is(held.generation, generation)
    ) {
      held = {size, data, generation};
    }
    return held.size;
  };
}

function thumbSize({itemCount, itemHeight, viewportHeight}: ScrollGeometry) {
  return Math.min(viewportHeight, Math.max(24, viewportHeight ** 2 / (itemCount * itemHeight)));
}

/** Lab prototype for a read-only Table with fixed or per-item row and column sizes. */
export function useTableInfinityVirtualization<T extends Record<string, unknown>>(
  options: TableInfinityOptions<T>,
) {
  const rowSizing = holdSize();
  const columnSizing = holdSize();
  const axes = computed(() => {
    const {
      rowCount,
      columnCount,
      rowHeight,
      columnWidth,
      viewportWidth,
      viewportHeight,
      headerHeight,
      minimumRowHeight = DEFAULT_MINIMUM_ROW_HEIGHT,
      minimumColumnWidth = DEFAULT_MINIMUM_COLUMN_WIDTH,
      dataGeneration,
      sizeGeneration,
      measuredRows,
    } = options;
    const heldRowSize = rowSizing(rowHeight, dataGeneration, sizeGeneration);
    const rowSize = measuredRows?.rowSize(heldRowSize, dataGeneration) ?? heldRowSize;
    const columnSize = columnSizing(columnWidth, dataGeneration, sizeGeneration);
    if (!Number.isInteger(headerHeight) || headerHeight <= 0 || headerHeight > 65_536) {
      throw new RangeError('Table Infinity requires a positive whole-pixel header height.');
    }
    // A size function has no fixed size to check here; its minimum is checked below.
    validateAxis({
      itemCount: rowCount,
      itemHeight: typeof heldRowSize === 'number' ? heldRowSize : 1,
      viewportHeight,
    });
    validateAxis({
      itemCount: columnCount,
      itemHeight: typeof columnSize === 'number' ? columnSize : 1,
      viewportHeight: viewportWidth,
    });
    const [rowMinimum, columnMinimum] = fitMinimums(
      {
        count: rowCount,
        viewport: viewportHeight,
        minimum: typeof rowSize === 'number' ? rowSize : minimumRowHeight,
        isVariable: typeof rowSize !== 'number',
      },
      {
        count: columnCount,
        viewport: viewportWidth,
        minimum: typeof columnSize === 'number' ? columnSize : minimumColumnWidth,
        isVariable: typeof columnSize !== 'number',
      },
      // A measured column's copy is one more cell in each row.
      measuredRows ? 1 : 0,
    );
    return {
      row: buildAxis(rowCount, rowSize, rowMinimum, viewportHeight),
      column: buildAxis(columnCount, columnSize, columnMinimum, viewportWidth),
    };
  });

  const id = useId();
  const table = shallowRef<HTMLTableElement | null>(null);
  const resolveTable = (instance: unknown) => {
    table.value = (instance as {el?: HTMLTableElement} | null)?.el ?? null;
  };
  type Scrollbar = InstanceType<typeof InfinityScrollbar>;
  const rowThumb = shallowRef<Scrollbar | null>(null);
  const columnThumb = shallowRef<Scrollbar | null>(null);
  const revision = shallowRef(0);
  const thumbs = computed(() => {
    void revision.value;
    const {row, column} = axes.value;
    return {row: thumbSize(options.measuredRows?.thumbAxis(row) ?? row), column: thumbSize(column)};
  });
  const paint: Parameters<typeof useTableInfinityScroll>[2] = (position, range, sign) => {
    const node = table.value;
    const body = node?.tBodies[0];
    if (!node || !body) {
      return;
    }
    options.measuredRows?.paint(range);
    const dx =
      itemDistance(axes.value.column, range.column.start, position.column.index) + position.column.offset;
    const dy = itemDistance(axes.value.row, range.row.start, position.row.index) + position.row.offset;
    node.style.translate = `${-sign * dx}px 0px`;
    body.style.translate = `0px ${-dy}px`;
    for (const [axis, thumb, size] of [
      ['row', rowThumb.value?.thumb, thumbs.value.row],
      ['column', columnThumb.value?.thumb, thumbs.value.column],
    ] as const) {
      if (thumb) {
        const geometry = axes.value[axis];
        const offset = scrollFraction(geometry, position[axis]) * (geometry.viewportHeight - size);
        thumb.style.setProperty('--infinity-thumb-offset', `${axis === 'column' ? sign * offset : offset}px`);
        const value = String(logicalPosition(geometry, position[axis]));
        if (thumb.getAttribute('aria-valuenow') !== value) {
          thumb.setAttribute('aria-valuenow', value);
        }
        // Measured rows move the end without a render.
        const maximum = String(logicalPosition(geometry, endPosition(geometry)));
        if (thumb.getAttribute('aria-valuemax') !== maximum) {
          thumb.setAttribute('aria-valuemax', maximum);
        }
      }
    }
  };
  const {
    range,
    attach,
    navigate,
    navigateAxis,
    moveAxis,
    readPosition,
    readInlineSign,
    isRowAtEnd,
    refreshRows,
    startDrag,
    dragAxis,
    endDrag,
  } = useTableInfinityScroll(axes, () => options.direction, paint);
  watch(
    () => options.measuredRows,
    (_, previous) => previous?.detach(),
    {flush: 'sync'},
  );
  onScopeDispose(() => options.measuredRows?.detach());
  watchPostEffect(() => {
    const mounted = range.value;
    if (!table.value) return;
    options.measuredRows?.update({
      table,
      rowAxis: axes.value.row,
      generation: options.dataGeneration,
      isRowAtEnd,
      refreshRows,
      refreshScrollbars: () => {
        revision.value++;
      },
    });
    paint({row: readPosition('row'), column: readPosition('column')}, mounted, readInlineSign());
  });

  const rows = computed(() => range.value.row);
  const cols = computed(() => range.value.column);
  const data = computed(() => {
    void options.dataGeneration;
    const {start, end} = rows.value;
    return Array.from({length: end - start}, (_, i) => options.getRow(start + i));
  });
  const columns = computed(() => {
    const {start, end} = cols.value;
    const window = Array.from({length: end - start}, (_, i) => ({
      ...options.getColumn(start + i),
      width: pixel(itemSize(axes.value.column, start + i)),
    }));
    return options.measuredRows?.withCopy(window, options.getColumn, axes.value.column) ?? window;
  });

  const plugin = computed<TablePlugin<T>>(() => {
    const {
      headerHeight,
      columnCount,
      viewportLabel,
      viewportHeight,
      viewportWidth,
      direction,
      rowScrollbarLabel,
      columnScrollbarLabel,
      measuredRows,
    } = options;
    const geometry = axes.value;
    const mounted = range.value;
    const base: TablePlugin<T> = {
      rowModel: 'flat',
      transformTable: (render) => ({
        ...render,
        htmlProps: {...render.htmlProps, 'aria-colcount': columnCount},
        xstyle: [
          ...render.xstyle,
          styles.tableWidth(itemDistance(geometry.column, mounted.column.start, mounted.column.end)),
        ],
      }),
      transformHeaderRow: (render) => ({
        ...render,
        htmlProps: {...render.htmlProps, 'aria-rowindex': 1},
        xstyle: [...render.xstyle, styles.header, styles.height(headerHeight)],
      }),
      transformHeaderCell: (render, _column, index) => ({
        ...render,
        htmlProps: {
          ...render.htmlProps,
          'aria-colindex': mounted.column.start + index + 1,
        },
        xstyle: [...render.xstyle, styles.cell],
      }),
      transformBodyCell: (render, _column, _row, index) => ({
        ...render,
        htmlProps: {
          ...render.htmlProps,
          'aria-colindex': mounted.column.start + index + 1,
        },
        xstyle: [...render.xstyle, styles.cell],
      }),
      transformBodyRow: (render, _row, index) => ({
        ...render,
        xstyle: [...render.xstyle, styles.height(itemSize(geometry.row, mounted.row.start + index))],
      }),
      transformScrollWrapper: (render) => ({
        ...render,
        htmlProps: {
          ...render.htmlProps,
          id,
          role: 'group',
          'aria-label': viewportLabel,
        },
        xstyle: [...render.xstyle, styles.height(viewportHeight + headerHeight)],
      }),
      transformTableContext: (content) =>
        h(
          'div',
          {
            dir: direction,
            ref: attach,
            style: {...styles.frame, inlineSize: 'calc(' + viewportWidth + 'px + var(--spacing-3))'},
          },
          [
            content,
            ...(['row', 'column'] as const).map((axis) => {
              void revision.value;
              const end = endPosition(geometry[axis]);
              if (end.index === 0 && end.offset === 0) return h('div', {key: axis, 'aria-hidden': 'true'});
              const vertical = axis === 'row';
              return h(InfinityScrollbar, {
                key: axis,
                ref: vertical ? rowThumb : columnThumb,
                orientation: vertical ? 'vertical' : 'horizontal',
                readInlineSign,
                geometry: geometry[axis],
                controls: id,
                label: vertical ? rowScrollbarLabel : columnScrollbarLabel,
                thumbHeight: thumbs.value[axis],
                navigate: (next) => navigateAxis(axis, next),
                move: (delta) => moveAxis(axis, delta),
                onDragStart: () => startDrag(axis),
                onDrag: (next) => dragAxis(axis, next),
                onDragEnd: () => endDrag(axis),
                step: (dir) => navigateAxis(axis, stepPosition(geometry[axis], readPosition(axis), dir)),
                readFraction: () => scrollFraction(geometry[axis], readPosition(axis)),
              });
            }),
          ],
        ),
    };
    return measuredRows?.extend(base, mounted.column.start, mounted.row.start, geometry.column) ?? base;
  });

  const tableProps = computed(
    () =>
      ({
        ref: resolveTable,
        data: data.value,
        columns: columns.value,
        rowCount: options.rowCount + 1,
        rowIndexStart: rows.value.start + 2,
        plugins: {infinity: plugin.value},
        scrollWrapper: Viewport,
        textOverflow: options.measuredRows ? 'wrap' : 'truncate',
        dividers: 'none',
      } satisfies Partial<TableProps<T>> & {ref: typeof resolveTable}),
  );
  return {
    get tableProps() {
      return tableProps.value;
    },
    scrollToCell(rowIndex: number, columnIndex: number) {
      if (Number.isSafeInteger(rowIndex) && Number.isSafeInteger(columnIndex)) {
        navigate({
          row: jumpToItem(axes.value.row, rowIndex),
          column: jumpToItem(axes.value.column, columnIndex),
        });
      }
    },
  };
}
