// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17：
//   src/Table/plugins/virtualization/useTableColumnWindow.ts（284 行）
//   src/Table/plugins/virtualization/TableColumnWindow.tsx（160 行）
//   src/virtualization/useInlineListWindow.ts（285 行，inline 窗口部分）
//   src/Table/tableColumnWindowing.ts（列 segment / layout 部分）

/**
 * @file useTableColumnWindow.ts
 * @input 准入后的列 pitch、固定列段、列 key、共享几何快照
 * @output full-table 列位置上的 columns / gap segment、spacer 尺寸、聚焦列保留
 * @position Table 的**列**窗口适配层：固定列段始终挂载，中间未固定段按 inline
 *   视口窗口化，spacer cell 保持列对齐。
 *
 * 与官方语义一致：
 * - 列 pitch 取「最小宽度下的列宽」（`resolveColumnFloorWidths`，与固定列偏移同源）；
 * - 固定列段（stickyColumns 插件声明）始终挂载，覆盖视口两缘；
 * - 未挂载列渲染 `aria-hidden` 的 spacer `<td>`：`width/min-width/max-width`
 *   等于该段宽度和，`padding: 0; border-width: 0`；
 * - 已挂载 cell 带 `aria-colindex`（1 基），`<table>` 带 `aria-colcount`；
 * - 聚焦列不在窗口内时作为独立保留区间挂载；
 * - 挂载行里出现 `colspan > 1` 的 cell 时退化为全列渲染。
 *
 * 首帧使用声明的宽度，挂载后使用实测内联宽。无有效布局时渲染全列。
 */

import {
  computed,
  onMounted,
  shallowRef,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue';
import {
  calculateVariableListRange,
  isPositiveFinite,
  reconcileListAnchor,
} from './listWindow';
import type {TableColumnsCapabilityValue} from './tableVirtualization';
import {PRESERVE_WINDOW_FOCUS, useWindowFocusIsland} from './windowFocus';
import type {TableGeometrySnapshot} from './tableGeometry';
import {useDevWarningPerMessage} from '../../../composables/useDevWarning';
import {isRtlElement} from '../../../composables/isRtlElement';
import {closestAlongFlatTree} from '../../../composables/flatTree';

/** 一列窗口化后的列段：挂载的列区间或宽度固定的 spacer。 */
export type TableColumnSegment =
  | {type: 'columns'; start: number; end: number}
  | {type: 'gap'; start: number; end: number; width: number};

/** 窗口化后一行的列布局。 */
export interface TableColumnLayout {
  segments: readonly TableColumnSegment[];
  /** 一行里的 cell 数：已挂载 cell + spacer cell。 */
  cellCount: number;
  /** 该 full-table 列索引在窗口化表格里的内联宽度样式。 */
  widthOf: (columnIndex: number) => {width: string; minWidth: string};
}

export interface UseTableColumnWindowOptions {
  config: ComputedRef<Readonly<TableColumnsCapabilityValue> | undefined>;
  isAdmitted: ComputedRef<boolean>;
  /** 每列在表格最小宽度下的 pitch（px），full-table 顺序。 */
  widths: ComputedRef<readonly number[]>;
  /** 固定起始列数（从第一列连续）。 */
  startCount: ComputedRef<number>;
  /** 固定结束列数（到最后一列连续）。 */
  endCount: ComputedRef<number>;
  columnKeys: ComputedRef<readonly string[]>;
  /** 是否有数据行；空状态 cell 不是一列。 */
  hasRows: ComputedRef<boolean>;
  geometry: Ref<TableGeometrySnapshot>;
  viewport: Readonly<Ref<HTMLElement | null>>;
  table: Readonly<Ref<HTMLTableElement | null>>;
}

export interface UseTableColumnWindowResult {
  segments: ComputedRef<TableColumnSegment[]>;
  /** 当前是否真的在窗口化（已测得内联宽度且至少一列未挂载）。 */
  isWindowed: ComputedRef<boolean>;
  /** 窗口化时的列布局；未窗口化时为 undefined。 */
  layout: ComputedRef<TableColumnLayout | undefined>;
  /** 聚焦列 full-table 索引（窗口外时保留挂载）。 */
  focusedColumnIndex: ComputedRef<number | undefined>;
}

const OVERSCAN = 2;

function sameColumnSegments(
  a: readonly TableColumnSegment[],
  b: readonly TableColumnSegment[],
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let index = 0; index < a.length; index++) {
    const left = a[index];
    const right = b[index];
    if (left === undefined || right === undefined) {
      return false;
    }
    if (left.type !== right.type || left.start !== right.start || left.end !== right.end) {
      return false;
    }
    if (
      left.type === 'gap' &&
      right.type === 'gap' &&
      left.width !== right.width
    ) {
      return false;
    }
  }
  return true;
}

function sameValues<T>(a: readonly T[], b: readonly T[]): boolean {
  return a === b || (a.length === b.length && a.every((value, index) => value === b[index]));
}

export function useTableColumnWindow({
  config,
  isAdmitted,
  widths,
  startCount,
  endCount,
  columnKeys,
  hasRows,
  geometry,
  viewport,
  table,
}: UseTableColumnWindowOptions): UseTableColumnWindowResult {
  const hasNoLayoutAtMount = shallowRef(false);
  onMounted(() => {
    hasNoLayoutAtMount.value = (table.value?.clientWidth ?? 0) <= 0;
  });
  const rejected = shallowRef<{widths: readonly number[]; seed: number} | undefined>(
    undefined,
  );

  const isRejected = computed(() => {
    const current = rejected.value;
    const seed = config.value?.initialViewportWidth;
    return (
      current != null &&
      seed !== undefined &&
      current.seed === seed &&
      current.widths === widths.value
    );
  });
  useDevWarningPerMessage('Table', 'Column windowing disabled: a cell spans columns. Rendering every column.', isRejected);

  const columnCount = computed(() => widths.value.length);
  const runStart = computed(() =>
    Math.min(columnCount.value, Math.max(0, startCount.value)),
  );
  const runEnd = computed(() =>
    Math.max(runStart.value, columnCount.value - Math.max(0, endCount.value)),
  );

  const canWindow = computed(
    () =>
      isAdmitted.value &&
      config.value != null &&
      !isRejected.value &&
      isPositiveFinite(config.value.initialViewportWidth) &&
      runEnd.value > runStart.value &&
      columnKeys.value.length === columnCount.value &&
      widths.value.every(width => Number.isFinite(width) && width >= 0),
  );

  // 官方 useTableColumnWindow 的 opener 语义：cell 渲染的 Layer（如列菜单）以
  // Teleport 挂在表格外，焦点进入 Layer 时归属「最后一个获得焦点 / 指针按下 /
  // 上下文菜单的 cell」。固定列恒挂载无需保留，但 opener 仍按官方记录任意 cell。
  const openerKey = shallowRef<string | undefined>(undefined);

  /** 目标所在的 cell 及其 full-table 列索引（aria-hidden spacer / 嵌套表格除外）。 */
  function cellAt(
    target: Element,
    element: HTMLElement,
  ): {index: number} | undefined {
    const cell = closestAlongFlatTree(target, 'td, th') as HTMLTableCellElement | null;
    if (!cell || cell.closest('table') !== element || cell.getAttribute('aria-hidden') === 'true') {
      return undefined;
    }
    const position = cell.getAttribute('aria-colindex');
    const index = position == null ? cell.cellIndex : Number(position) - 1;
    return index >= 0 && index < columnKeys.value.length ? {index} : undefined;
  }

  const focusedColumnIndex = useWindowFocusIsland({
    active: canWindow,
    keys: columnKeys,
    container: table,
    viewport,
    resolve(target, element, {inside, owner, inLayer}) {
      if (inside) {
        const hit = cellAt(target, element);
        // 官方：焦点落在表格内但不是任何 cell（如 table 自身）时保留现状。
        if (!hit) return PRESERVE_WINDOW_FOCUS;
        const key = columnKeys.value[hit.index];
        openerKey.value = key;
        // 固定列恒挂载：焦点进入固定列时清除窗口列的保留（官方 onItemBlur）。
        return hit.index >= runStart.value && hit.index < runEnd.value ? key : undefined;
      }
      if (owner) {
        const hit = cellAt(owner, element);
        if (hit) {
          const key = columnKeys.value[hit.index];
          openerKey.value = key;
          return hit.index >= runStart.value && hit.index < runEnd.value ? key : undefined;
        }
      }
      // 焦点在 Layer 里但所有权无法解析时回落到最后一个 opener（官方 openerKeyRef）。
      if (inLayer || owner) return openerKey.value;
      return undefined;
    },
  });

  // 官方 `onOpenerInput`：pointerdown / contextmenu 即使不移动焦点也记录 opener cell。
  watch([table, canWindow], ([element, enabled], _, onCleanup) => {
    if (!element || !enabled) return;
    const record = (event: Event) => {
      const view = element.ownerDocument.defaultView;
      const target = event.target;
      if (view == null || !(target instanceof view.Element)) return;
      const hit = cellAt(target, element);
      if (hit) openerKey.value = columnKeys.value[hit.index];
    };
    element.addEventListener('pointerdown', record);
    element.addEventListener('contextmenu', record);
    onCleanup(() => {
      element.removeEventListener('pointerdown', record);
      element.removeEventListener('contextmenu', record);
    });
  }, {flush: 'post', immediate: true});

  // 窗口化只发生在固定段之间的「滚动区间」。
  const runLayout = computed(() => {
    const list = widths.value;
    const start = runStart.value;
    const end = runEnd.value;
    const offsets: number[] = [0];
    for (let index = start; index < end; index++) {
      offsets.push((offsets[offsets.length - 1] ?? 0) + (list[index] ?? 0));
    }
    let pinnedStart = 0;
    for (let index = 0; index < start; index++) {
      pinnedStart += list[index] ?? 0;
    }
    let pinnedEnd = 0;
    for (let index = end; index < list.length; index++) {
      pinnedEnd += list[index] ?? 0;
    }
    return {offsets, pinnedStart, pinnedEnd};
  });

  const isMeasuredInline = computed(
    () => geometry.value.isMeasured && geometry.value.viewportWidth > 0,
  );

  const runKeys = computed(() => columnKeys.value.slice(runStart.value, runEnd.value));
  const pendingAnchor = shallowRef<{from: number; to: number}>();
  function logicalOffset(publishedOffset: number): number {
    const pending = pendingAnchor.value;
    return pending?.from === publishedOffset ? pending.to : publishedOffset;
  }

  watch([runLayout, runKeys, canWindow, viewport], ([layout, keys, enabled, element], [previous, previousKeys, wasEnabled, oldElement]) => {
    if (!enabled || !wasEnabled || !element || element !== oldElement || !isMeasuredInline.value) {
      pendingAnchor.value = undefined;
      return;
    }
    if (sameValues(keys, previousKeys) && sameValues(layout.offsets, previous.offsets)) return;
    const {scrollLeft, viewportWidth} = geometry.value;
    const priorRange = calculateVariableListRange({
      offsets: previous.offsets,
      viewportSize: viewportWidth - previous.pinnedStart - previous.pinnedEnd,
      scrollOffset: logicalOffset(scrollLeft),
      isMeasured: true,
      overscan: OVERSCAN,
    });
    if (!priorRange) return;
    const index = priorRange.firstVisibleIndex;
    const size = (previous.offsets[index + 1] ?? 0) - (previous.offsets[index] ?? 0);
    const to = reconcileListAnchor({
      previousKeys,
      keys,
      firstVisibleIndex: index,
      offset: size > 0 ? priorRange.offset / size : 0,
      offsets: layout.offsets,
      rowHeight: 0,
      viewportHeight: viewportWidth - layout.pinnedStart - layout.pinnedEnd,
      startOffset: 0,
    });
    pendingAnchor.value = to === scrollLeft ? undefined : {from: scrollLeft, to};
  });

  watch(pendingAnchor, pending => {
    const element = viewport.value;
    if (!pending || !element || pending.from !== geometry.value.scrollLeft) return;
    const scrollLeft = isRtlElement(element) ? -pending.to : pending.to;
    if (Math.abs(element.scrollLeft - scrollLeft) > 0.5) element.scrollLeft = scrollLeft;
    if (Math.abs(element.scrollLeft - scrollLeft) > 0.5) pendingAnchor.value = undefined;
  }, {flush: 'post'});
  watch(() => geometry.value.scrollLeft, value => {
    if (pendingAnchor.value && pendingAnchor.value.from !== value) pendingAnchor.value = undefined;
  });

  const range = computed(() => {
    const current = config.value;
    if (!canWindow.value || current == null ||
        (!isMeasuredInline.value && hasNoLayoutAtMount.value)) {
      return undefined;
    }
    const {offsets, pinnedStart, pinnedEnd} = runLayout.value;
    const viewportWidth = isMeasuredInline.value
      ? geometry.value.viewportWidth : current.initialViewportWidth;
    const viewportSize = Math.max(0, viewportWidth - pinnedStart - pinnedEnd);
    return calculateVariableListRange({
      offsets,
      viewportSize,
      scrollOffset: isMeasuredInline.value ? logicalOffset(geometry.value.scrollLeft) : 0,
      isMeasured: isMeasuredInline.value,
      overscan: OVERSCAN,
    });
  });

  // 列段数组按值稳定：几何 revision 变化不应触发重新渲染（避免渲染/测量循环）。
  let cachedSegments: TableColumnSegment[] = [];
  /** 窗口化后的列段（固定段恒挂载，中间区间按需 + gap）。 */
  const segments = computed<TableColumnSegment[]>(() => {
    const next = computeSegments();
    if (sameColumnSegments(cachedSegments, next)) {
      return cachedSegments;
    }
    cachedSegments = next;
    return next;
  });

  function computeSegments(): TableColumnSegment[] {
    const count = columnCount.value;
    if (!canWindow.value || range.value == null) {
      return count === 0 ? [] : [{type: 'columns', start: 0, end: count}];
    }
    const start = runStart.value;
    const end = runEnd.value;
    const currentRange = range.value;
    const intervals: {start: number; end: number}[] = [
      {
        start: start + currentRange.start,
        end: start + currentRange.end,
      },
    ];
    const focused = focusedColumnIndex.value;
    if (
      focused !== undefined &&
      focused >= start &&
      focused < end &&
      (focused < intervals[0]!.start || focused >= intervals[0]!.end)
    ) {
      intervals.push({start: focused, end: focused + 1});
      intervals.sort((a, b) => a.start - b.start);
    }
    const merged: {start: number; end: number}[] = [];
    for (const interval of intervals) {
      const previous = merged[merged.length - 1];
      if (previous && interval.start <= previous.end) {
        previous.end = Math.max(previous.end, interval.end);
      } else if (interval.end > interval.start) {
        merged.push({...interval});
      }
    }
    const next: TableColumnSegment[] = [];
    if (start > 0) {
      next.push({type: 'columns', start: 0, end: start});
    }
    let cursor = start;
    for (const interval of merged) {
      if (interval.start > cursor) {
        next.push({
          type: 'gap',
          start: cursor,
          end: interval.start,
          width: prefixWidth(cursor, interval.start),
        });
      }
      next.push({type: 'columns', ...interval});
      cursor = interval.end;
    }
    if (cursor < end) {
      next.push({
        type: 'gap',
        start: cursor,
        end,
        width: prefixWidth(cursor, end),
      });
    }
    if (end < count) {
      next.push({type: 'columns', start: end, end: count});
    }
    return next;
  }

  function prefixWidth(from: number, to: number): number {
    const list = widths.value;
    let total = 0;
    for (let index = from; index < to; index++) {
      total += list[index] ?? 0;
    }
    return total;
  }

  const isWindowed = computed(
    () =>
      canWindow.value &&
      segments.value.some(segment => segment.type === 'gap'),
  );

  const layout = computed<TableColumnLayout | undefined>(() => {
    if (!isWindowed.value) {
      return undefined;
    }
    const currentSegments = segments.value;
    const list = widths.value;
    return {
      segments: currentSegments,
      cellCount: currentSegments.reduce(
        (count, segment) =>
          count +
          (segment.type === 'gap' ? 1 : segment.end - segment.start),
        0,
      ),
      // 窗口化表格按最小宽度渲染：已挂载列用像素 pitch（百分比会相对 spacer 解析）。
      widthOf: columnIndex => {
        const pitch = list[columnIndex] ?? 0;
        return {width: `${pitch}px`, minWidth: `${pitch}px`};
      },
    };
  });

  // ---- 挂载 cell 的 colspan 诊断：有跨列 cell 时退化为全列渲染 ----
  watch(
    [segments, isWindowed, hasRows, table, () => geometry.value.revision],
    () => {
      const element = table.value;
      const current = config.value;
      if (
        !isWindowed.value ||
        !hasRows.value ||
        element == null ||
        current == null
      ) {
        return;
      }
      for (const row of Array.from(element.rows)) {
        if (row.getAttribute('aria-hidden') === 'true') {
          continue;
        }
        for (const cell of Array.from(row.cells)) {
          if (cell.getAttribute('aria-hidden') !== 'true' && cell.colSpan > 1) {
            rejected.value = {
              widths: widths.value,
              seed: current.initialViewportWidth,
            };
            return;
          }
        }
      }
    },
    {flush: 'post'},
  );


  return {segments, isWindowed, layout, focusedColumnIndex};
}
