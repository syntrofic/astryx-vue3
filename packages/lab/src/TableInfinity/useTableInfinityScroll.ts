// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file useTableInfinityScroll.ts
 * @input A bounded row and column viewport and physical wheel deltas
 * @output One committed window and two logical positions
 * @position Frame controller for the Lab Table plugin
 */
import {computed, nextTick, onScopeDispose, shallowRef, watch, type ComputedRef} from 'vue';
import {
  anchorPosition,
  coversViewport,
  INITIAL_POSITION,
  isAtEnd,
  movePosition,
  overlaps,
  readScrollWindow,
  resizePosition,
  visibleWindow,
  type ScrollGeometry,
  type ScrollPosition,
} from './scrollWindow';

interface Axes<T> {
  row: T;
  column: T;
}

type Range = ReturnType<typeof readScrollWindow>;
type Ranges = Axes<Range>;

function clampToAxis(range: Range, geometry: ScrollGeometry): Range {
  const end = Math.min(range.end, geometry.itemCount);
  return end === range.end ? range : {start: Math.min(range.start, end), end};
}

// Items past a smaller count no longer exist, so their window cannot stay.
function keepsWindow(geometry: ScrollGeometry, position: ScrollPosition, range: Range) {
  return range.end <= geometry.itemCount && coversViewport(geometry, position, range);
}
type Axis = keyof Axes<unknown>;

// A held thumb rests only after the time and the frame count below.
// Pointer moves can come less often than frames. Frames can come late on a
// busy page.
const DRAG_REST_MS = 100;
const DRAG_REST_FRAMES = 3;

/** The input that moved an axis since the last commit: its held thumb, other input or none. */
type Move = 'drag' | 'other' | null;

const origin: Axes<ScrollPosition> = {
  row: INITIAL_POSITION,
  column: INITIAL_POSITION,
};

function advance(geometry: ScrollGeometry, position: ScrollPosition, delta: number, mode: number) {
  const scale = mode === 1 ? geometry.itemHeight : mode === 2 ? geometry.viewportHeight : 1;
  return movePosition(geometry, position, delta * scale);
}

function equal(a: ScrollPosition, b: ScrollPosition) {
  return a.index === b.index && a.offset === b.offset;
}

export function useTableInfinityScroll(
  axes: ComputedRef<Axes<ScrollGeometry>>,
  direction: () => 'ltr' | 'rtl' | undefined,
  paint: (position: Axes<ScrollPosition>, range: Ranges, inlineSign: number) => void,
) {
  const range = shallowRef<Ranges>({
    row: readScrollWindow(axes.value.row, origin.row),
    column: readScrollWindow(axes.value.column, origin.column),
  });
  let position = origin;
  let frame: number | null = null;
  let inlineSign = 1;
  const readInlineSign = () => inlineSign;
  const heldThumbs = {row: false, column: false};
  let moves: Axes<Move> = {row: null, column: null};
  const dragMovedAt = {row: 0, column: 0};
  const stillFrames = {row: 0, column: 0};
  const isPartial = {row: false, column: false};
  let fillFrame: number | null = null;

  const planAxis = (axis: Axis, isFilling: boolean) => {
    const geometry = axes.value[axis];
    const target = position[axis];
    const current = range.value[axis];
    const move = moves[axis];
    // Any other input on a visible-only axis brings its overscan back.
    if (isPartial[axis] && (isFilling || move === 'other')) {
      isPartial[axis] = false;
      return readScrollWindow(geometry, target);
    }
    // A drag move from a visible-only window decides by overlap, even when
    // that window covers the viewport.
    const isDragFromPartial = isPartial[axis] && move === 'drag';
    if (!isDragFromPartial && keepsWindow(geometry, target, current)) {
      return current;
    }
    const full = readScrollWindow(geometry, target);
    // Overscan already absorbs a move that shares items with the mounted window.
    isPartial[axis] = move === 'drag' && !overlaps(full, current);
    return isPartial[axis] ? visibleWindow(geometry, target) : full;
  };

  const commit = (filling: Axes<boolean> = {row: false, column: false}) => {
    const target = position;
    const previousRange = range.value;
    let row = planAxis('row', filling.row);
    let column = planAxis('column', filling.column);
    moves = {row: null, column: null};
    if (row.start === previousRange.row.start && row.end === previousRange.row.end) {
      row = previousRange.row;
    }
    if (column.start === previousRange.column.start && column.end === previousRange.column.end) {
      column = previousRange.column;
    }
    if (row !== previousRange.row || column !== previousRange.column) {
      const nextRange = {row, column};
      // Vue flushes the new cells in the current microtask before paint.
      range.value = nextRange;
      void nextTick(() => {
        if (range.value === nextRange) paint(position, nextRange, inlineSign);
      });
    } else {
      paint(target, range.value, inlineSign);
    }
    if ((isPartial.row || isPartial.column) && fillFrame === null) {
      fillFrame = requestAnimationFrame(function fillAtRest() {
        fillFrame = null;
        const isRested = (axis: Axis) => {
          const frames = ++stillFrames[axis];
          return (
            !heldThumbs[axis] ||
            (Date.now() - dragMovedAt[axis] >= DRAG_REST_MS && frames >= DRAG_REST_FRAMES)
          );
        };
        const filling = {
          row: isPartial.row && isRested('row'),
          column: isPartial.column && isRested('column'),
        };
        if (filling.row || filling.column) {
          commit(filling);
        }
        if ((isPartial.row || isPartial.column) && fillFrame === null) {
          fillFrame = requestAnimationFrame(fillAtRest);
        }
      });
    }
  };
  const schedule = () => {
    if (typeof requestAnimationFrame === 'undefined') {
      void nextTick(() => commit());
      return;
    }
    if (frame === null) {
      frame = requestAnimationFrame(() => {
        frame = null;
        commit();
      });
    }
  };

  watch(
    axes,
    (next, previous) => {
      position = {
        row: resizePosition(previous.row, next.row, position.row),
        column: resizePosition(previous.column, next.column, position.column),
      };
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      commit();
    },
    {flush: 'sync'},
  );

  const isRowAtEnd = () => isAtEnd(axes.value.row, position.row);
  // Commits now, so no frame shows the gap that shrunken rows leave.
  const refreshRows = (wasAtEnd: boolean) => {
    const current = position;
    position = {
      ...current,
      row: anchorPosition(axes.value.row, current.row, wasAtEnd),
    };
    commit();
  };

  const setPosition = (next: Axes<ScrollPosition>) => {
    const previous = position;
    if (equal(previous.row, next.row) && equal(previous.column, next.column)) {
      return false;
    }
    position = next;
    schedule();
    return true;
  };
  const navigate = (next: Axes<ScrollPosition>) => {
    const previous = position;
    if (!setPosition(next)) {
      return false;
    }
    for (const axis of ['row', 'column'] as const) {
      if (!equal(previous[axis], next[axis])) {
        moves[axis] = 'other';
      }
    }
    return true;
  };

  const startDrag = (axis: Axis) => {
    heldThumbs[axis] = true;
    dragMovedAt[axis] = Date.now();
    stillFrames[axis] = 0;
  };
  const endDrag = (axis: Axis) => {
    heldThumbs[axis] = false;
  };
  const navigateAxis = (axis: keyof Axes<unknown>, next: ScrollPosition) =>
    navigate({...position, [axis]: next});
  const dragAxis = (axis: Axis, next: ScrollPosition) => {
    if (!setPosition({...position, [axis]: next})) {
      return false;
    }
    // Only a move of a held thumb mounts the visible-only window.
    moves[axis] = heldThumbs[axis] ? 'drag' : 'other';
    dragMovedAt[axis] = Date.now();
    stillFrames[axis] = 0;
    return true;
  };
  const moveAxis = (axis: keyof Axes<unknown>, delta: number) =>
    navigateAxis(axis, movePosition(axes.value[axis], position[axis], delta));
  const readPosition = (axis: keyof Axes<unknown>) => position[axis];

  const element = shallowRef<HTMLDivElement | null>(null);
  const attach = (node: unknown) => {
    element.value = node as HTMLDivElement | null;
  };
  const stop = watch(
    [element, direction],
    ([node, dir], _, onCleanup) => {
      if (!node) return;
      const refreshDirection = () => {
        const resolved = dir ?? node.ownerDocument.defaultView?.getComputedStyle(node).direction;
        const sign = resolved === 'rtl' ? -1 : 1;
        if (sign !== inlineSign) {
          inlineSign = sign;
          schedule();
        }
      };
      refreshDirection();
      const observer =
        dir == null && typeof MutationObserver !== 'undefined'
          ? new MutationObserver(refreshDirection)
          : null;
      if (observer) {
        for (let ancestor: Element | null = node; ancestor; ) {
          observer.observe(ancestor, {attributes: true, attributeFilter: ['dir', 'class', 'style']});
          const root = ancestor.getRootNode();
          ancestor =
            ancestor.assignedSlot ??
            ancestor.parentElement ??
            (root instanceof ShadowRoot ? root.host : null);
        }
      }
      if (position !== origin) {
        schedule();
      }
      const onWheel = (event: WheelEvent) => {
        if (event.ctrlKey) {
          return;
        }
        let {deltaX, deltaY} = event;
        if (event.shiftKey && deltaX === 0) {
          deltaX = deltaY;
          deltaY = 0;
        }
        const current = position;
        const handled = navigate({
          row: advance(axes.value.row, current.row, deltaY, event.deltaMode),
          column: advance(axes.value.column, current.column, deltaX * inlineSign, event.deltaMode),
        });
        if (handled) {
          event.preventDefault();
        }
      };
      node.addEventListener('wheel', onWheel, {passive: false});
      onCleanup(() => {
        observer?.disconnect();
        node.removeEventListener('wheel', onWheel);
      });
    },
    {flush: 'sync'},
  );
  onScopeDispose(() => {
    stop();
    if (frame != null) cancelAnimationFrame(frame);
    if (fillFrame != null) cancelAnimationFrame(fillFrame);
  });

  // A smaller count can leave the mounted window past the axis until the next
  // commit replaces it: render only the items that still exist.
  const visibleRange = computed(() => {
    const current = range.value;
    const row = clampToAxis(current.row, axes.value.row);
    const column = clampToAxis(current.column, axes.value.column);
    return row === current.row && column === current.column ? current : {row, column};
  });
  return {
    range: visibleRange,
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
  };
}
