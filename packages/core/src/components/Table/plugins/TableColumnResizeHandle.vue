<template>
  <div
    ref="handle"
    class="astryx-table__resize-handle"
    data-resize-handle=""
    :data-resizing="dragging ? 'true' : undefined"
    role="separator"
    aria-orientation="vertical"
    :aria-valuenow="valueNow"
    :aria-valuemin="Math.min(minWidth, valueNow)"
    :aria-valuemax="valueMax"
    :aria-valuetext="valueText"
    :aria-label="label"
    tabindex="0"
    @pointerdown="startDrag"
    @keydown="moveWithKeyboard" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, onBeforeUnmount, ref, watch} from 'vue';
import {registerEnglishFallback, useComponentTranslator} from '../../../i18n';
import english from '../../../i18n/generated-english/Table/plugins/columnResize/useTableColumnResize.generated';
import {observeResize} from '../../../utils/sharedResizeObserver';
import {standInMaximum} from '../../Resizable/Resizable.model';
import {getContentText} from '../../Toast/toastMedia';
import {resolveColumnMinWidth, type ColumnResizeRuntime} from './columnResize';

registerEnglishFallback(english);

const props = defineProps<{
  columnKey: string;
  columnHeader: unknown;
  currentWidth?: number;
  minWidth: number;
  maxWidth: number;
  neighborKey?: string;
  runtime: ColumnResizeRuntime;
}>();

const t = useComponentTranslator();
const handle = ref<HTMLDivElement | null>(null);
const dragging = ref(false);
const renderedWidth = ref<number>();
const windowExtent = ref<number | null>(null);
const valueNow = computed(() => renderedWidth.value ?? props.currentWidth ?? props.minWidth);
const isUnbounded = computed(() => !Number.isFinite(props.maxWidth));
const valueMax = computed(() => isUnbounded.value
  ? standInMaximum(windowExtent.value, valueNow.value, props.minWidth)
  : Math.max(props.maxWidth, valueNow.value));
const valueText = computed(() => isUnbounded.value
  ? t('@astryx.table.columnResize.widthValue', {width: Math.round(valueNow.value)})
  : undefined);
const label = computed(() => t('@astryx.table.columnResize.resizeColumn', {
  label: getContentText(props.columnHeader) || props.columnKey,
}));

watch(handle, (node, _, onCleanup) => {
  const cell = node?.closest('th');
  const view = cell?.ownerDocument.defaultView;
  if (!cell || !view) return;
  const stopColumn = observeResize(cell, entry => {
    const width = entry.borderBoxSize?.[0]?.inlineSize ?? cell.getBoundingClientRect().width;
    if (width > 0) renderedWidth.value = Math.round(width);
  });
  const stopViewport = observeResize(view.document.documentElement, () => {
    windowExtent.value = view.innerWidth;
  });
  onCleanup(() => {
    stopColumn();
    stopViewport();
  });
}, {flush: 'post'});

interface ColumnSnapshot {
  key: string;
  cell: HTMLTableCellElement;
  width: number;
  min: number;
  max: number;
  previousStyle: {width: string; minWidth: string; maxWidth: string};
}

function takeSnapshot(node: HTMLElement) {
  const cell = node.closest('th');
  const table = cell?.closest('table');
  const row = cell?.parentElement;
  if (!cell || !table || !row) return undefined;

  const config = props.runtime.readConfig();
  const columns = new Map(config.columns?.map(column => [column.key, column]));
  const snapshots: ColumnSnapshot[] = [];
  for (const header of row.querySelectorAll<HTMLTableCellElement>(':scope > th[data-column-key]')) {
    const key = header.dataset.columnKey;
    if (!key) continue;
    const column = columns.get(key);
    if (column?.resizable === false) continue;
    const {width, minWidth, maxWidth} = header.style;
    snapshots.push({
      key,
      cell: header,
      width: config.columnWidths?.[key] ?? header.getBoundingClientRect().width,
      min: column ? resolveColumnMinWidth(column.width, config.minWidth) : props.minWidth,
      max: config.maxWidth ?? Infinity,
      previousStyle: {width, minWidth, maxWidth},
    });
  }

  const index = snapshots.findIndex(snapshot => snapshot.key === props.columnKey);
  if (index < 0) return undefined;
  const neighbor = snapshots.findIndex(snapshot => snapshot.key === props.neighborKey);
  return {
    snapshots,
    table,
    width: table.getBoundingClientRect().width,
    logicalSign: (table.ownerDocument.defaultView?.getComputedStyle(cell).direction === 'rtl' ? -1 : 1),
    index,
    neighbor,
  };
}

type ResizeSnapshot = NonNullable<ReturnType<typeof takeSnapshot>>;

function calculateWidths(snapshot: ResizeSnapshot, delta: number): number[] {
  const {snapshots, index, neighbor, width} = snapshot;
  const widths = snapshots.map(column => column.width);
  // `index` was verified in range by takeSnapshot and `widths` is a fresh
  // copy of the same length, so every indexed read below is in range.
  const target = snapshots[index]!;
  if (neighbor >= 0) {
    const next = snapshots[neighbor]!;
    const amount = Math.max(target.min - target.width, Math.min(delta, next.width - next.min));
    widths[index] = widths[index]! + amount;
    widths[neighbor] = widths[neighbor]! - amount;
  } else {
    widths[index] = Math.min(target.max, Math.max(target.min, target.width + delta));
  }

  const last = widths.length - 1;
  if (width > 0) {
    const allocated = widths.slice(0, last).reduce((sum, item) => sum + item, 0);
    widths[last] = Math.max(snapshots[last]!.min, width - allocated);
  }
  return widths;
}

function paintWidths({snapshots}: ResizeSnapshot, widths: number[]) {
  snapshots.forEach(({cell}, index) => {
    const width = `${widths[index]}px`;
    Object.assign(cell.style, {width, minWidth: width, maxWidth: width});
  });
}

function commitWidths(snapshot: ResizeSnapshot, widths: number[]) {
  paintWidths(snapshot, widths);
  const updates: Record<string, number> = {};
  snapshot.snapshots.slice(0, -1).forEach(({key}, index) => {
    updates[key] = widths[index]!;
  });
  if (Object.keys(updates).length > 0) props.runtime.readConfig().onColumnResizeEnd?.(updates);
}

let cancelDrag: (() => void) | undefined;

function startDrag(event: PointerEvent) {
  const node = event.currentTarget as HTMLElement;
  const view = node.ownerDocument.defaultView;
  if (event.button !== 0 || event.pointerType === 'touch' || !view) return;
  event.preventDefault();
  event.stopPropagation();

  props.runtime.activeDrag?.();
  const snapshot = takeSnapshot(node);
  if (!snapshot) return;
  const originalSelection = snapshot.table.style.userSelect;
  snapshot.table.style.userSelect = 'none';
  dragging.value = true;
  paintWidths(snapshot, calculateWidths(snapshot, 0));

  const resized = (move: PointerEvent) =>
    calculateWidths(snapshot, (move.clientX - event.clientX) * snapshot.logicalSign);
  const move = (next: PointerEvent) => {
    if (next.pointerId === event.pointerId) paintWidths(snapshot, resized(next));
  };
  const release = (next: PointerEvent) => {
    if (next.pointerId !== event.pointerId) return;
    finish();
    commitWidths(snapshot, resized(next));
  };
  const cancel = () => {
    finish();
    snapshot.snapshots.forEach(({cell, previousStyle}) => Object.assign(cell.style, previousStyle));
  };
  const cancelPointer = (next: PointerEvent) => {
    if (next.pointerId === event.pointerId) cancel();
  };
  function finish() {
    view!.removeEventListener('pointermove', move);
    view!.removeEventListener('pointerup', release);
    view!.removeEventListener('pointercancel', cancelPointer);
    view!.removeEventListener('blur', cancel);
    snapshot!.table.style.userSelect = originalSelection;
    dragging.value = false;
    if (props.runtime.activeDrag === cancel) props.runtime.activeDrag = null;
    cancelDrag = undefined;
  }

  cancelDrag = cancel;
  props.runtime.activeDrag = cancel;
  view.addEventListener('pointermove', move);
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', cancelPointer);
  view.addEventListener('blur', cancel);
}

function moveWithKeyboard(event: KeyboardEvent) {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
  const snapshot = takeSnapshot(event.currentTarget as HTMLElement);
  if (!snapshot) return;
  event.preventDefault();
  const width = props.currentWidth ?? snapshot.snapshots[snapshot.index]!.width;
  const step = event.shiftKey ? 50 : 10;
  let delta: number;
  switch (event.key) {
    case 'Home':
      delta = props.minWidth - width;
      break;
    case 'End':
      if (isUnbounded.value) return;
      delta = props.maxWidth - width;
      break;
    default:
      delta = (event.key === 'ArrowRight' ? step : -step) * snapshot.logicalSign;
  }
  commitWidths(snapshot, calculateWidths(snapshot, delta));
}

onBeforeUnmount(() => cancelDrag?.());
</script>

<style>
@layer astryx-base {
  .astryx-table__resize-row {
    --resize-hint: transparent;
  }
  .astryx-table__resize-handle {
    --indicator-color: var(--resize-hint, transparent);
    position: absolute;
    inset-inline-end: 0;
    top: 0;
    height: calc(var(--table-resize-height, 100%) - var(--table-resize-offset, 0px));
    width: 8px;
    cursor: ew-resize;
    z-index: 1;
    touch-action: none;
    user-select: none;
  }
  .astryx-table__resize-handle::after {
    content: '';
    position: absolute;
    inset-inline-end: 0;
    top: 0;
    bottom: 0;
    width: var(--indicator-width, 1px);
    background-color: var(--indicator-color, transparent);
    transition: background-color 150ms ease, width 150ms ease;
  }
  .astryx-table__resize-handle:hover {
    --indicator-color: var(--resize-hint-gate, var(--color-accent));
  }
  .astryx-table__resize-handle:focus-visible,
  .astryx-table__resize-handle[data-resizing='true'] {
    --indicator-color: var(--color-accent);
  }
  .astryx-table__resize-handle[data-resizing='true'] {
    --indicator-width: 2px;
  }
  @media (hover: hover) {
    .astryx-table__resize-row:hover {
      --resize-hint: var(--resize-hint-gate, var(--color-border));
    }
  }
  @media (pointer: coarse) {
    .astryx-table__resize-handle {
      pointer-events: none;
    }
  }
}
</style>
