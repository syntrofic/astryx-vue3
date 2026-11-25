<template>
  <div
    ref="scrollerEl"
    data-scroller="months"
    class="astryx-date-input__month-scroller"
    @scroll.passive="handleScroll">
    <div
      class="astryx-date-input__month-spacer"
      :style="spacerStyle">
      <div
        v-for="pane in visiblePanes"
        :key="pane.index"
        role="grid"
        :aria-label="pane.label"
        :data-month="pane.label"
        class="astryx-date-input__month-pane"
        :style="paneStyle(pane.offset)">
        <div
          v-for="week in pane.weeks"
          :key="week.key"
          role="row"
          class="astryx-date-input__month-row">
          <div
            v-for="day in week.days"
            :key="day.iso"
            role="gridcell"
            :aria-selected="isSelected(day) || undefined"
            class="astryx-date-input__month-cell">
            <button
              type="button"
              :data-date="day.iso"
              :data-outside="day.isOutside ? '' : undefined"
              :tabindex="day.iso === pane.tabbableISO ? 0 : -1"
              :aria-label="formatDayLabel(day)"
              :aria-disabled="isDayDisabled(day) || undefined"
              :aria-current="isToday(day) ? 'date' : undefined"
              class="astryx-date-input__month-day"
              :class="[
                day.isOutside ? 'astryx-date-input__month-day--outside' : null,
                isDayDisabled(day) ? 'astryx-date-input__month-day--disabled' : null,
              ]"
              @click="selectDay(day)"
              @focus="handleDayFocus(day)"
              @keydown="handleDayKeyDown($event, day.date)">
              <span
                class="astryx-date-input__month-puck"
                :class="[
                  !isDayDisabled(day) ? 'astryx-date-input__month-puck--hoverable' : null,
                  isToday(day) ? 'astryx-date-input__month-puck--today' : null,
                  isSelected(day) ? 'astryx-date-input__month-puck--selected' : null,
                ]">
                {{ day.dayNumber }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/MonthScroller.tsx（1027 行）

import {computed, nextTick, onBeforeUnmount, ref, watch} from 'vue';
import {useDirection} from '../../i18n';
import {observeResize} from '../../utils/sharedResizeObserver';
import {playReducedMotionDip, reducedMotionFade, type ReducedMotionDip} from '../../motion/reducedMotion';
import {
  clampIndex,
  paneWindow,
  rowAtScrollOffset,
  rowsIn,
  scrollOffsetForRow,
  weeksInMonth,
  type MonthCell,
  type MonthLabels,
  type MonthModel,
} from './DateInput.monthModel';
import {
  normalizeDayOfWeek,
  plainDateAddDays,
  plainDateDayOfWeek,
  plainDateIsEqual,
  plainDateToISO,
  type ISODateString,
  type PlainDate,
} from './DateInput.date';
import type {DayOfWeek} from './DateInput.types';
import {observeMonthScroll} from './observeMonthScroll';

const OVERSCAN = 3;
const direction = useDirection();
const isRTL = computed(() => direction.value === 'rtl');

const props = withDefaults(
  defineProps<{
    monthModel: MonthModel;
    labels: MonthLabels;
    minMonthIndex: number;
    maxMonthIndex: number;
    initialMonthIndex: number;
    selectedDate: PlainDate | null;
    today: PlainDate | null;
    isDateDisabled: (date: PlainDate) => boolean;
    weekStartsOn?: DayOfWeek | number;
    onSelect: (value: ISODateString) => void;
    onVisibleMonthChange?: (monthIndex: number) => void;
  }>(),
  {weekStartsOn: 0, onVisibleMonthChange: undefined},
);

const scrollerEl = ref<HTMLElement | null>(null);
const rowCount = computed(() => Math.max(0, props.maxMonthIndex - props.minMonthIndex + 1));
const paneSize = ref(0);
const monthToRow = (index: number) => clampIndex(index - props.minMonthIndex, 0, Math.max(0, rowCount.value - 1));
const visibleRow = ref(monthToRow(props.initialMonthIndex));
const focusedDate = ref<PlainDate | null>(null);
const normalizedWeekStart = computed(() => normalizeDayOfWeek(props.weekStartsOn as DayOfWeek));
const spacerStyle = computed(() => ({
  '--astryx-date-input-month-spacer-size': `${rowCount.value * paneSize.value}px`,
}));

interface Pane {
  index: number;
  offset: number;
  label: string;
  weeks: ReturnType<typeof weeksInMonth>;
  tabbableISO: string;
}

const visiblePanes = computed<Pane[]>(() => {
  if (paneSize.value <= 0) return [];
  return rowsIn(paneWindow(visibleRow.value, rowCount.value, OVERSCAN)).map(row => {
    const index = props.minMonthIndex + row;
    const {year, month} = props.monthModel.yearMonthAt(index);
    const weeks = weeksInMonth(props.monthModel.calendar, year, month, normalizedWeekStart.value);
    return {
      index,
      offset: row * paneSize.value,
      label: props.labels.labelAt(index),
      weeks,
      tabbableISO: tabbableISOFor(index, weeks),
    };
  });
});

function paneStyle(offset: number): Record<string, string> {
  return {
    '--astryx-date-input-month-pane-offset': `${offset}px`,
    '--astryx-date-input-month-pane-size': `${paneSize.value}px`,
  };
}

function tabbableISOFor(
  index: number,
  weeks: ReturnType<typeof weeksInMonth>,
): string {
  const focused = focusedDate.value;
  if (
    focused != null &&
    props.monthModel.indexOf(focused) === index
  ) {
    return plainDateToISO(focused);
  }
  const selected = props.selectedDate;
  if (
    selected != null &&
    props.monthModel.indexOf(selected) === index
  ) {
    return plainDateToISO(selected);
  }
  // 本月第一天的格子（不是 spilled day）
  for (const week of weeks) {
    for (const day of week.days) {
      if (!day.isOutside) return day.iso;
    }
  }
  return weeks[0]!.days[0]!.iso;
}

function isDayDisabled(day: {isOutside: boolean; date: PlainDate}): boolean {
  return day.isOutside || props.isDateDisabled(day.date);
}

function isSelected(day: {isOutside: boolean; date: PlainDate}): boolean {
  return (
    !day.isOutside &&
    props.selectedDate != null &&
    plainDateIsEqual(day.date, props.selectedDate)
  );
}

function isToday(day: {isOutside: boolean; date: PlainDate}): boolean {
  return (
    !day.isOutside &&
    props.today != null &&
    plainDateIsEqual(day.date, props.today)
  );
}

function formatDayLabel(day: MonthCell): string {
  return props.labels.dayLabel(day.date);
}

function selectDay(day: {iso: string; isOutside: boolean; date: PlainDate}): void {
  if (isDayDisabled(day)) return;
  props.onSelect(day.iso as ISODateString);
}

function handleDayFocus(day: {date: PlainDate}): void {
  focusedDate.value = day.date;
}

let steeredRow: number | null = null;
let retainedMonth: number | null = null;
let scrollFrame: number | undefined;
let snapFrame: number | undefined;
let settleFrame: number | undefined;
let isTouchDriven = false;
let dip: ReducedMotionDip | null = null;
let landing = 0;

function offsetFor(row: number): number {
  return scrollOffsetForRow(row, paneSize.value, isRTL.value);
}

function writeOffset(scroller: HTMLElement, left: number, behavior: ScrollBehavior): void {
  if (typeof scroller.scrollTo === 'function') scroller.scrollTo({left, behavior});
  else scroller.scrollLeft = left;
}

function center(scroller: HTMLElement, row: number): void {
  visibleRow.value = row;
  if (isTouchDriven) return;
  scroller.style.scrollSnapType = 'none';
  const view = scroller.ownerDocument.defaultView;
  if (view == null) return;
  if (snapFrame != null) view.cancelAnimationFrame(snapFrame);
  void nextTick(() => {
    if (scrollerEl.value !== scroller) return;
    if (snapFrame != null) view.cancelAnimationFrame(snapFrame);
    snapFrame = view.requestAnimationFrame(() => {
      snapFrame = undefined;
      scroller.style.scrollSnapType = '';
    });
  });
}

/** Mount the destination before assigning its offset to a snapping scrollport. */
function land(scroller: HTMLElement, row: number): void {
  steeredRow = row;
  const move = ++landing;
  if (visibleRow.value === row) {
    writeOffset(scroller, offsetFor(row), 'auto');
  } else {
    center(scroller, row);
    void nextTick(() => {
      if (move === landing && scroller === scrollerEl.value) {
        writeOffset(scroller, offsetFor(row), 'auto');
      }
    });
  }
}

function scrollToMonth(monthIndex: number, behavior: ScrollBehavior = 'smooth'): void {
  if (rowCount.value === 0) return;
  dip?.cancel();
  dip = null;
  landing++;
  const scroller = scrollerEl.value;
  if (scroller == null || paneSize.value === 0) {
    retainedMonth = monthIndex;
    return;
  }
  const row = monthToRow(monthIndex);
  if (Math.abs(row - visibleRow.value) > OVERSCAN) {
    land(scroller, row);
    return;
  }
  const fade = behavior === 'smooth' ? reducedMotionFade(scroller) : null;
  if (fade != null) {
    if (fade.duration === 0 || typeof scroller.animate !== 'function') {
      land(scroller, row);
    } else {
      dip = playReducedMotionDip(scroller, fade, () => land(scroller, row));
    }
    return;
  }
  steeredRow = row;
  const target = offsetFor(row);
  writeOffset(scroller, target, behavior);
  if (Math.abs(target - scroller.scrollLeft) < 1 && visibleRow.value === row) {
    steeredRow = null;
  }
}

function handleScroll(): void {
  const scroller = scrollerEl.value;
  const view = scroller?.ownerDocument.defaultView;
  if (scroller == null || view == null || paneSize.value === 0 || rowCount.value === 0 || scrollFrame != null) return;
  scrollFrame = view.requestAnimationFrame(() => {
    scrollFrame = undefined;
    const row = rowAtScrollOffset(scroller.scrollLeft, paneSize.value, rowCount.value, isRTL.value);
    if (row !== visibleRow.value) {
      center(scroller, row);
      if (steeredRow == null) props.onVisibleMonthChange?.(props.minMonthIndex + row);
    }
    if (steeredRow === row && Math.abs(scroller.scrollLeft - offsetFor(row)) < 1) steeredRow = null;
  });
}

function settleOnRest(scroller: HTMLElement): void {
  const view = scroller.ownerDocument.defaultView;
  if (view == null || paneSize.value === 0 || rowCount.value === 0) return;
  const before = scroller.scrollLeft;
  if (settleFrame != null) view.cancelAnimationFrame(settleFrame);
  settleFrame = view.requestAnimationFrame(() => {
    settleFrame = undefined;
    if (Math.abs(scroller.scrollLeft - before) >= 0.5) return;
    isTouchDriven = false;
    const row = steeredRow ?? rowAtScrollOffset(before, paneSize.value, rowCount.value, isRTL.value);
    const target = offsetFor(row);
    if (Math.abs(scroller.scrollLeft - target) < 1) {
      steeredRow = null;
      return;
    }
    writeOffset(scroller, target, 'smooth');
  });
}

function handleDayKeyDown(event: KeyboardEvent, date: PlainDate): void {
  const column = (plainDateDayOfWeek(date) - normalizedWeekStart.value + 7) % 7;
  const deltas: Record<string, number> = {
    ArrowLeft: isRTL.value ? 1 : -1,
    ArrowRight: isRTL.value ? -1 : 1,
    ArrowUp: -7,
    ArrowDown: 7,
    Home: -column,
    End: 6 - column,
  };
  const delta = deltas[event.key];
  if (delta === undefined) return;
  event.preventDefault();
  const next = plainDateAddDays(date, delta);
  const index = props.monthModel.indexOf(next);
  if (index < props.minMonthIndex || index > props.maxMonthIndex) return;
  focusedDate.value = next;
  if (index !== props.monthModel.indexOf(date)) scrollToMonth(index, 'smooth');
  void nextTick(() => {
    const target = scrollerEl.value?.querySelector<HTMLButtonElement>(
      `button[data-date="${plainDateToISO(next)}"]:not([data-outside])`,
    );
    target?.focus({preventScroll: true});
  });
}

watch(scrollerEl, (scroller, _previous, onCleanup) => {
  if (scroller == null) return;
  const view = scroller.ownerDocument.defaultView;
  const stopResize = observeResize(scroller, () => {
    if (scroller.clientWidth > 0) paneSize.value = scroller.clientWidth;
  });
  const stopScroll = observeMonthScroll(scroller, {
    onSettle: () => settleOnRest(scroller),
    onTouchStart: () => { isTouchDriven = true; },
    onUserInput: () => {
      steeredRow = null;
      landing++;
      dip?.cancel();
      dip = null;
    },
    onSwipe: direction => {
      const left = scroller.scrollLeft + direction * paneSize.value;
      writeOffset(scroller, left, 'smooth');
    },
  });
  onCleanup(() => {
    stopScroll();
    stopResize();
    if (scrollFrame != null) view?.cancelAnimationFrame(scrollFrame);
    if (snapFrame != null) view?.cancelAnimationFrame(snapFrame);
    if (settleFrame != null) view?.cancelAnimationFrame(settleFrame);
    scrollFrame = snapFrame = settleFrame = undefined;
    landing++;
  });
}, {flush: 'post'});

watch([paneSize, isRTL, () => props.minMonthIndex, () => props.maxMonthIndex], (_values, previous) => {
  const oldMin = previous?.[2] ?? props.minMonthIndex;
  const index = retainedMonth ?? (previous?.[0] === 0
    ? props.initialMonthIndex
    : oldMin + visibleRow.value);
  retainedMonth = null;
  scrollToMonth(index, 'auto');
}, {flush: 'post'});

watch(() => props.initialMonthIndex, index => {
  if (monthToRow(index) !== visibleRow.value && steeredRow !== monthToRow(index)) {
    scrollToMonth(index, 'auto');
  }
});

onBeforeUnmount(() => dip?.cancel());

defineExpose({scrollToMonth});
</script>

<style>
@layer astryx-base {
  /* 官方 MonthScroller.tsx styles.scroller */
  .astryx-date-input__month-scroller {
    position: relative;
    block-size: calc(6 * 44px);
    box-sizing: border-box;
    overflow-x: auto;
    overflow-y: hidden;
    scroll-snap-type: x mandatory;
    overscroll-behavior: contain;
    scrollbar-width: none;
    touch-action: pan-x;
  }

  /* 官方 MonthScroller.tsx styles.spacer + dynamic.spacer */
  .astryx-date-input__month-spacer {
    position: relative;
    block-size: 100%;
    inline-size: var(--astryx-date-input-month-spacer-size);
  }

  /* 官方 MonthScroller.tsx styles.pane + dynamic.pane */
  .astryx-date-input__month-pane {
    position: absolute;
    inset-block: 0;
    block-size: calc(6 * 44px);
    scroll-snap-align: start;
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    grid-template-rows: repeat(6, 1fr);
    inset-inline-start: var(--astryx-date-input-month-pane-offset);
    inline-size: var(--astryx-date-input-month-pane-size);
  }

  /* 官方 MonthScroller.tsx styles.row */
  .astryx-date-input__month-row {
    display: contents;
  }

  /* 官方 MonthScroller.tsx styles.cell */
  .astryx-date-input__month-cell {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* 官方 MonthScroller.tsx styles.day */
  .astryx-date-input__month-day {
    display: flex;
    align-items: center;
    justify-content: center;
    inline-size: 100%;
    block-size: 100%;
    min-inline-size: 44px;
    min-block-size: 44px;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: var(--color-text-primary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-normal);
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .astryx-date-input__month-day[aria-disabled='true'] {
    cursor: default;
  }

  .astryx-date-input__month-day:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* 官方 MonthScroller.tsx dayOutside */
  .astryx-date-input__month-day--outside {
    color: var(--color-text-secondary);
    opacity: 0.5;
  }

  /* 官方 MonthScroller.tsx dayDisabled（顺序在 outside 之后：disabled 胜出） */
  .astryx-date-input__month-day--disabled {
    opacity: 0.3;
    cursor: default;
  }

  /* 官方 MonthScroller.tsx styles.puck */
  .astryx-date-input__month-puck {
    display: flex;
    align-items: center;
    justify-content: center;
    inline-size: calc(44px - 8px);
    block-size: calc(44px - 8px);
    border-radius: var(--radius-full);
    border-width: var(--border-width);
    border-style: solid;
    border-color: transparent;
    background-color: transparent;
    transition-property: background-color, color, border-color;
    transition-duration: var(--duration-fast);
  }

  /* 官方 puckHoverable */
  .astryx-date-input__month-puck--hoverable {
    background-color: transparent;
  }

  @media (hover: hover) {
    .astryx-date-input__month-puck--hoverable:hover {
      background-color: var(--color-overlay-hover);
    }
  }

  /* 官方 puckToday */
  .astryx-date-input__month-puck--today {
    border-color: var(--color-border-emphasized);
    font-weight: var(--font-weight-semibold);
  }

  /* 官方 puckSelected（在 hoverable 之后） */
  .astryx-date-input__month-puck--selected {
    background-color: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: var(--font-weight-semibold);
  }

  @media (hover: hover) {
    .astryx-date-input__month-puck--selected:hover {
      background-color: var(--color-accent);
    }
  }
}
</style>
