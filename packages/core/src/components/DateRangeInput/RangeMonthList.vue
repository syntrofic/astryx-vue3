<template>
  <div
    v-if="isCompact"
    ref="list"
    class="astryx-date-range-input__vertical-list"
    :style="{'--astryx-range-list-height': rowCount * pitch + 'px'}">
    <div
      v-for="index in verticalMonths"
      :key="index"
      class="astryx-date-range-input__vertical-month"
      :style="{'--astryx-range-month-top': monthOffset(index) + 'px'}"
      @focusin="vertical.onItemFocus(index * ROWS_PER_MONTH_KEY, $event.target as HTMLElement)"
      @focusout="leaveMonth($event, vertical.onItemBlur)">
      <slot :index="index" :title-size="titleRows * pitch" />
    </div>
  </div>
  <div
    v-else
    ref="inlineScroller"
    class="astryx-date-range-input__horizontal-list"
    @scroll.passive="readColumn">
    <div
      class="astryx-date-range-input__horizontal-track"
      :style="{'--astryx-range-track-width': Math.max(0, count * stride - COLUMN_GAP) + 'px'}">
      <template v-for="{index, gap} in columns" :key="index">
        <div
          v-if="gap > 0"
          aria-hidden="true"
          class="astryx-date-range-input__horizontal-spacer"
          :style="{'--astryx-range-spacer-width': gap * stride + 'px'}" />
        <div
          class="astryx-date-range-input__horizontal-month"
          :style="{'--astryx-range-month-width': columnSize + 'px'}"
          @focusin="focusedColumn = index"
          @focusout="leaveMonth($event, clearFocusedColumn)">
          <slot :index="index" :title-size="undefined" />
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx 0.7.23 RangeMonthList.tsx.
import {computed, nextTick, ref, shallowRef, watch, watchPostEffect} from 'vue';
import {useDirection} from '../../i18n';
import {useListWindow, type ListWindowGeometry} from '../../virtualization/useListWindow';
import {subscribeScrollGeometry} from '../../composables/scrollGeometrySubscriptions';
import {observeResize} from '../../utils/sharedResizeObserver';
import type {DayOfWeek} from '../Calendar';
import {listRowStarts, monthAtListRow, weekRowsInRange, type MonthModel} from './rangeMonthLayout';

const props = defineProps<{
  model: MonthModel;
  firstIndex: number;
  lastIndex: number;
  openIndex: number;
  weekStartsOn: DayOfWeek;
  isCompact: boolean;
  stickyStart: HTMLElement | null;
}>();
defineSlots<{default(props: {index: number; titleSize: number | undefined}): unknown}>();

const count = computed(() => Math.max(0, props.lastIndex - props.firstIndex + 1));
function leaveMonth(event: FocusEvent, clear: () => void): void {
  const next = event.relatedTarget;
  if (!(next instanceof Node) || !(event.currentTarget as HTMLElement).contains(next)) clear();
}

// The sheet body is the only vertical scrollport. Two rows per week allow
// titles to occupy whole half-weeks while the list retains a single pitch.
const ROWS_PER_WEEK = 2;
const ROWS_PER_MONTH_KEY = 64;
const pitch = ref(40 / ROWS_PER_WEEK);
const titleRows = ref(3);
const list = shallowRef<HTMLElement | null>(null);
const viewport = shallowRef<HTMLElement | null>(null);
const weeks = computed(() => props.isCompact
  ? weekRowsInRange(props.model, props.firstIndex, props.lastIndex, props.weekStartsOn)
  : new Uint8Array());
const starts = computed(() => listRowStarts(weeks.value, titleRows.value, ROWS_PER_WEEK));
const rowCount = computed(() => starts.value[weeks.value.length] ?? 0);
const keys = computed(() => {
  const offsets = starts.value;
  const result = new Array<number>(rowCount.value);
  for (let i = 0; i < offsets.length - 1; i++) {
    const base = (props.firstIndex + i) * ROWS_PER_MONTH_KEY;
    for (let row = offsets[i]!; row < offsets[i + 1]!; row++) {
      result[row] = base + row - offsets[i]!;
    }
  }
  return result;
});
const initial: ListWindowGeometry = {viewportHeight: 0, scrollTop: 0, startOffset: 0, isMeasured: false};
let snapshot = initial;
const readers = new Set<() => void>();
function publish(next: ListWindowGeometry): void {
  snapshot = next;
  for (const read of readers) read();
}
const geometry = {
  subscribe(read: () => void) {
    readers.add(read);
    return () => { readers.delete(read); };
  },
  getSnapshot: () => snapshot,
  getServerSnapshot: () => initial,
};
const vertical = useListWindow(() => ({
  items: keys.value,
  keys: keys.value,
  rowCount: rowCount.value,
  pitch: {rowHeight: pitch.value, viewportHeight: 640},
  isEligible: true,
  canWindow: rowCount.value > 0,
  geometry,
  viewport,
  focusContainer: list,
}));
const verticalMonths = computed(() => {
  const result = new Set<number>();
  const offsets = starts.value;
  for (const segment of vertical.segments) {
    if (segment.type !== 'rows' || segment.end <= segment.start) continue;
    const last = monthAtListRow(offsets, segment.end - 1);
    for (let i = monthAtListRow(offsets, segment.start); i <= last; i++) {
      result.add(props.firstIndex + i);
    }
  }
  return Array.from(result);
});
function monthOffset(index: number): number {
  return (starts.value[index - props.firstIndex] ?? 0) * pitch.value;
}
function scrollToMonth(index: number): void {
  if (!viewport.value || !snapshot.isMeasured) return;
  const next = Math.max(0, snapshot.startOffset + monthOffset(index));
  viewport.value.scrollTop = next;
  publish({...snapshot, scrollTop: viewport.value.scrollTop});
}
watch([list, () => props.stickyStart], ([element, header], _, cleanup) => {
  const body = element?.closest<HTMLElement>('.astryx-bottom-sheet__body');
  if (!body || !element || !header) return;
  viewport.value = body;
  const measure = () => {
    if (!element.isConnected) return;
    const sticky = header.getBoundingClientRect().height;
    const viewportHeight = body.clientHeight - sticky;
    if (viewportHeight <= 0) return;
    const scrollTop = body.scrollTop;
    const startOffset = Math.max(0, element.getBoundingClientRect().top -
      body.getBoundingClientRect().top + scrollTop - body.clientTop - sticky);
    const first = !snapshot.isMeasured;
    if (!first && snapshot.viewportHeight === viewportHeight &&
      snapshot.startOffset === startOffset && snapshot.scrollTop === scrollTop) return;
    publish({viewportHeight, scrollTop, startOffset, isMeasured: true, layoutRevision: (snapshot.layoutRevision ?? 0) + 1});
    if (first) void nextTick(() => {
      if (list.value === element) scrollToMonth(props.openIndex);
    });
  };
  const stopGeometry = subscribeScrollGeometry(body, (content, layout) => {
    if (content || layout || !snapshot.isMeasured) measure();
    else if (body.scrollTop !== snapshot.scrollTop) publish({...snapshot, scrollTop: body.scrollTop});
  });
  const stopSticky = observeResize(header, measure);
  cleanup(() => {
    stopSticky();
    stopGeometry();
    viewport.value = null;
    snapshot = initial;
  });
}, {flush: 'post'});

// Grid rows use display: contents, so measure the grid over its actual weeks.
watchPostEffect(cleanup => {
  const first = verticalMonths.value[0];
  const month = list.value?.firstElementChild;
  if (first == null || !month) return;
  cleanup(observeResize(month, () => {
    const grid = month.querySelector('[role="grid"]');
    const title = month.firstElementChild;
    const text = title?.firstElementChild;
    if (!grid || !title || !text) return;
    const rows = grid.querySelectorAll('[role="row"]:has([role="gridcell"])').length;
    if (!rows) return;
    const next = grid.getBoundingClientRect().height / rows / ROWS_PER_WEEK;
    if (!(next > 0)) return;
    const style = getComputedStyle(title);
    const need = text.getBoundingClientRect().height + (parseFloat(style.paddingBlockStart) || 0) +
      (parseFloat(style.paddingBlockEnd) || 0);
    if (Math.abs(pitch.value - next) >= 0.5) pitch.value = next;
    titleRows.value = Math.max(1, Math.ceil(need / next - 0.01));
  }));
});

// Two equal-width columns, one overscan column on either side, plus the
// focused month if it has scrolled away. Spacers preserve the snap positions.
const COLUMN_GAP = 24;
const direction = useDirection();
const inlineScroller = shallowRef<HTMLElement | null>(null);
const focusedColumn = ref<number>();
const width = ref(0);
const columnSize = computed(() => Math.max(0, (width.value - COLUMN_GAP) / 2));
const stride = computed(() => columnSize.value ? columnSize.value + COLUMN_GAP : 0);
const left = ref(0);
const columns = computed(() => {
  if (!stride.value) return [];
  const start = Math.max(0, Math.floor(left.value / stride.value) - 1);
  const end = Math.min(count.value, Math.ceil((left.value + width.value) / stride.value) + 1);
  const mounted = new Set<number>();
  for (let i = start; i < end; i++) mounted.add(props.firstIndex + i);
  if (focusedColumn.value != null && focusedColumn.value >= props.firstIndex && focusedColumn.value <= props.lastIndex) {
    mounted.add(focusedColumn.value);
  }
  let previous = props.firstIndex - 1;
  return Array.from(mounted).sort((a, b) => a - b).map(index => {
    const gap = index - previous - 1;
    previous = index;
    return {index, gap};
  });
});
function clearFocusedColumn(): void { focusedColumn.value = undefined; }
function readColumn(): void {
  if (inlineScroller.value) left.value = Math.abs(inlineScroller.value.scrollLeft);
}
function scrollToColumn(row: number): void {
  const element = inlineScroller.value;
  if (!element || !stride.value) return;
  left.value = Math.max(0, Math.min(row, count.value - 2)) * stride.value;
  // The target has to mount before a mandatory snap scroll can land on it.
  void nextTick(() => {
    if (element === inlineScroller.value) element.scrollLeft = direction.value === 'rtl' ? -left.value : left.value;
  });
}
watch(inlineScroller, (element, _, cleanup) => {
  if (!element) return;
  cleanup(observeResize(element, () => {
    if (element.clientWidth <= COLUMN_GAP || element.clientWidth === width.value) return;
    const anchor = stride.value ? left.value / stride.value : props.openIndex - props.firstIndex;
    width.value = element.clientWidth;
    scrollToColumn(anchor);
  }));
}, {flush: 'post'});
watch(() => props.firstIndex, (first, old) => {
  if (stride.value && !props.isCompact) scrollToColumn(left.value / stride.value + old - first);
});

function showMonth(index: number): void {
  if (props.isCompact) scrollToMonth(index);
  else if (stride.value) {
    const row = index - props.firstIndex;
    const first = Math.round(left.value / stride.value);
    if (row !== first && row !== first + 1) scrollToColumn(row < first ? row : row - 1);
  }
}
defineExpose({showMonth});
</script>

<style>
@layer astryx-base {
  .astryx-date-range-input__vertical-list {
    position: relative;
    height: var(--astryx-range-list-height);
  }

  .astryx-date-range-input__vertical-month {
    position: absolute;
    top: var(--astryx-range-month-top);
    inset-inline: 0;
  }

  .astryx-date-range-input__horizontal-list {
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }

  .astryx-date-range-input__horizontal-track {
    display: flex;
    align-items: flex-start;
    column-gap: 24px;
    width: var(--astryx-range-track-width);
  }

  .astryx-date-range-input__horizontal-month {
    flex-shrink: 0;
    scroll-snap-align: start;
    width: var(--astryx-range-month-width);
  }

  .astryx-date-range-input__horizontal-spacer {
    flex-shrink: 0;
    margin-inline-end: -24px;
    width: var(--astryx-range-spacer-width);
  }
}
</style>
