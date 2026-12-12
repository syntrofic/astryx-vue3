<template>
  <div class="astryx-calendar__month-grid">
    <!-- APG grid：表头行 columnheader + 周行 gridcell -->
    <div
      ref="gridRef"
      role="grid"
      :aria-label="monthLabel"
      :aria-multiselectable="mode === 'range' ? true : undefined"
      :class="[
        'astryx-calendar__days-grid',
        hasWeekNumbers && 'astryx-calendar__days-grid--with-numbers',
      ]"
      @keydown="handleGridKeyDown"
      @focusin="handleGridFocus">
      <div role="row" class="astryx-calendar__week-row">
        <div
          v-if="hasWeekNumbers"
          role="columnheader"
          class="astryx-calendar__day-name astryx-calendar__week-number-header">
          <VisuallyHidden>{{ weekFieldName }}</VisuallyHidden>
        </div>
        <div
          v-for="header in dayNameHeaders"
          :key="header.dayOfWeek"
          role="columnheader"
          :class="isWeekdayRowHidden ? 'astryx-calendar__day-name--hidden' : 'astryx-calendar__day-name'">{{ header.name }}</div>
      </div>

      <div
        v-for="week in weeks"
        :key="weekKey(week)"
        role="row"
        class="astryx-calendar__week-row">
        <div v-if="hasWeekNumbers" role="rowheader" class="astryx-calendar__week-number">
          {{ weekNumberText(week) }}
        </div>
        <CalendarDayCell
          v-for="(day, dayIndex) in week"
          :key="day.iso"
          :day="day"
          :day-index="dayIndex"
          :mode="mode"
          :selected-date="selectedDate"
          :range-start="rangeStart"
          :range-end="rangeEnd"
          :preview-start="previewStart"
          :preview-end="previewEnd"
          :today="today"
          :has-outside-days="hasOutsideDays"
          :is-disabled="isDateDisabled(day.date)"
          :neighbors="
            computeDayNeighborContinuity({
              week,
              dayIndex,
              mode,
              rangeStart,
              rangeEnd,
              previewStart,
              previewEnd,
              isDisabled: isDateDisabled,
            })
          "
          :is-tabbable="day.iso === seedTabbableIso"
          :is-range-selection-in-progress="rangeSelectionStart !== null"
          :calendar="calendar"
          @day-click="date => $emit('dayClick', date)"
          @day-hover="date => $emit('dayHover', date)" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Calendar/Calendar.tsx MonthGrid（855-1279 行）

/**
 * @file CalendarMonthGrid.vue
 * @input 一个 CalendarMonth + 选择/范围/约束/今日/待聚焦状态
 * @output 官方 MonthGrid 同构 DOM：外层 `div` → `div[role=grid][aria-label]
 *   [aria-multiselectable]` → 表头 `role=row`（columnheader ×7 [+ 周数列头]）
 *   + 每周 `role=row`（[rowheader] + 7 × gridcell）。
 * @position Calendar 私有月份网格组件（官方同文件私有组件，Vue 拆为 SFC）。
 *
 * 键盘行为逐条移植官方 useGridFocus（Calendar 用法）：
 * - 方向键按 7 列几何在**全部** gridcell（含禁用/占位）上移动，跳过不可聚焦格；
 * - 行首/行尾越界触发 onNavigateBefore/After → 跨月导航；
 * - Home/End 行内首末可聚焦格，Ctrl/Cmd+Home/End 网格首末；
 * - PageUp/PageDown 交给父级按「月 / Shift+年」导航；
 * - roving tabindex：同一时刻仅一个日按钮 tabindex=0，焦点移动时同步；
 * - RTL：左右方向键按视觉方向互换（getComputedStyle 延迟到按键时读）。
 */

import {computed, onMounted, watch, type PropType} from 'vue';
import {useGridFocus} from '../../composables/useGridFocus';
import {activeElementFor} from '../../composables/nodeType';
import {VisuallyHidden} from '../VisuallyHidden';
import CalendarDayCell from './CalendarDayCell.vue';
import type {
  CalendarDay,
  CalendarSystem,
  DateRange,
  DayOfWeek,
  ISODateString,
  PlainDate,
} from './Calendar.types';
import {useCalendarDays} from './useCalendarDays';
import {useCalendarConstraints} from './useCalendarConstraints';
import type {CalendarMonth} from './Calendar.calendarSystem';
import {
  calendarYearMonthOf,
  formatCalendarMonthLabel,
  isInCalendarMonth,
} from './Calendar.calendarSystem';
import {
  computeDayNeighborContinuity,
  type DayNeighborContinuity,
} from './Calendar.dayCellUtils';
import {
  plainDateAddDays,
  plainDateDayOfWeek,
  plainDateFormatDayNumber,
  plainDateFromISO,
  plainDateGetWeekNumber,
  plainDateIsBefore,
  plainDateIsEqual,
  plainDateToISO,
  plainDateWeekFieldName,
} from './Calendar.utils';
import {getWeekdayHeaders} from './Calendar.getWeekdayHeaderNames';
import {useLocale} from '../../i18n';
import type {NavigationUnit} from './Calendar.types';

const props = defineProps({
  month: {type: Object as PropType<CalendarMonth>, required: true},
  calendar: {type: String as PropType<CalendarSystem>, default: 'gregory'},
  value: {
    type: [String, Object] as PropType<ISODateString | DateRange | undefined>,
    default: undefined,
  },
  mode: {type: String as PropType<'single' | 'range'>, required: true},
  rangeSelectionStart: {
    type: String as PropType<ISODateString | null>,
    default: null,
  },
  hoveredDate: {type: String as PropType<ISODateString | null>, default: null},
  min: {type: String as PropType<ISODateString | undefined>, default: undefined},
  max: {type: String as PropType<ISODateString | undefined>, default: undefined},
  dateConstraints: {
    type: Array as PropType<ReadonlyArray<(date: Date) => boolean>>,
    default: undefined,
  },
  maxRangeSpan: {type: Number, default: undefined},
  minRangeSpan: {type: Number, default: undefined},
  hasOutsideDays: {type: Boolean, default: true},
  hasWeekNumbers: {type: Boolean, default: false},
  hasVariableRowCount: {type: Boolean, default: false},
  isWeekdayRowHidden: {type: Boolean, default: false},
  weekStartsOn: {type: Number as PropType<DayOfWeek>, default: 0},
  today: {type: Object as PropType<PlainDate | null>, default: null},
  pendingFocus: {
    type: String as PropType<ISODateString | null>,
    default: null,
  },
});

const emit = defineEmits<{
  dayClick: [date: PlainDate];
  dayHover: [date: PlainDate | null];
  navigatePrev: [
    focusedDate: ISODateString,
    offset: number,
    unit?: NavigationUnit,
  ];
  navigateNext: [
    focusedDate: ISODateString,
    offset: number,
    unit?: NavigationUnit,
  ];
  pendingFocusHandled: [];
}>();

const locale = useLocale();

// ── 日格子生成（官方 useCalendarDays） ───────────────────────
const yearMonth = computed(() =>
  calendarYearMonthOf(props.calendar, props.month),
);
const grid = useCalendarDays(() => ({
  year: yearMonth.value.year,
  month: yearMonth.value.month,
  calendar: props.calendar,
  weekStartsOn: props.weekStartsOn,
  hasVariableRowCount: props.hasVariableRowCount,
}));
const {days, weeks} = grid;
const dayNameHeaders = computed(() =>
  getWeekdayHeaders(locale.value, props.weekStartsOn),
);
const weekFieldName = computed(() => plainDateWeekFieldName(locale.value));

// ── 约束（官方 useCalendarConstraints） ──────────────────────
const rangeAnchor = computed(() =>
  props.mode === 'range' && props.rangeSelectionStart
    ? plainDateFromISO(props.rangeSelectionStart)
    : null,
);
const {isDateDisabled} = useCalendarConstraints(() => ({
  min: props.min,
  max: props.max,
  dateConstraints: props.dateConstraints,
  maxRangeSpan: props.maxRangeSpan,
  minRangeSpan: props.minRangeSpan,
  rangeAnchor: rangeAnchor.value,
}));

// ── roving tabindex 种子（官方 seedTabbableIso） ────────────
const selectedDateForTabindex = computed<PlainDate | null>(() => {
  if (
    props.mode === 'single' &&
    props.value != null &&
    typeof props.value === 'string'
  ) {
    return plainDateFromISO(props.value);
  }
  return null;
});

const seedTabbableIso = computed<ISODateString | null>(() => {
  const selected = selectedDateForTabindex.value;
  if (selected) {
    const isSelectedInMonth = isInCalendarMonth(selected, props.month);
    if (isSelectedInMonth && !isDateDisabled(selected)) {
      return plainDateToISO(selected);
    }
  }
  const today = props.today;
  if (
    today != null &&
    isInCalendarMonth(today, props.month) &&
    !isDateDisabled(today)
  ) {
    return plainDateToISO(today);
  }
  for (const day of days.value) {
    if (!day.isOutside && !isDateDisabled(day.date)) {
      return day.iso;
    }
  }
  return null;
});

// ── 选择解析（官方 MonthGrid 渲染前段） ────────────────────
const selectedDate = computed<PlainDate | null>(() => {
  if (
    props.mode === 'single' &&
    props.value != null &&
    typeof props.value === 'string'
  ) {
    return plainDateFromISO(props.value);
  }
  return null;
});

const committedRange = computed<{start: PlainDate; end: PlainDate} | null>(() => {
  if (props.mode === 'range' && props.value != null && typeof props.value === 'object') {
    return {
      start: plainDateFromISO(props.value.start),
      end: plainDateFromISO(props.value.end),
    };
  }
  return null;
});

const rangeStart = computed<PlainDate | null>(() => {
  if (props.rangeSelectionStart) {
    return plainDateFromISO(props.rangeSelectionStart);
  }
  return committedRange.value?.start ?? null;
});
const rangeEnd = computed<PlainDate | null>(() => {
  if (props.rangeSelectionStart) {
    return plainDateFromISO(props.rangeSelectionStart);
  }
  return committedRange.value?.end ?? null;
});

const preview = computed<{start: PlainDate; end: PlainDate} | null>(() => {
  if (
    props.mode !== 'range' ||
    !props.rangeSelectionStart ||
    !props.hoveredDate
  ) {
    return null;
  }
  const startPd = plainDateFromISO(props.rangeSelectionStart);
  const hoverPd = plainDateFromISO(props.hoveredDate);
  if (plainDateIsEqual(startPd, hoverPd)) return null;
  if (plainDateIsBefore(hoverPd, startPd)) {
    return {start: hoverPd, end: startPd};
  }
  return {start: startPd, end: hoverPd};
});
const previewStart = computed(() => preview.value?.start ?? null);
const previewEnd = computed(() => preview.value?.end ?? null);

const monthLabel = computed(() =>
  formatCalendarMonthLabel(props.calendar, props.month, locale.value),
);

// ── 周数 ────────────────────────────────────────────────────
/**
 * ISO 8601 numbers a week by its Thursday. For any week start, the row's
 * Thursday is in the ISO week that holds most of the row's days.
 */
function rowThursday(week: ReadonlyArray<CalendarDay>): PlainDate {
  const first = week[0]!.date;
  return plainDateAddDays(first, (4 - plainDateDayOfWeek(first) + 7) % 7);
}

function weekKey(week: ReadonlyArray<CalendarDay>): string {
  const weekDate = week.find(d => !d.isOutside)?.date ?? week[0]!.date;
  return plainDateToISO(weekDate);
}

function weekNumberText(week: ReadonlyArray<CalendarDay>): string {
  return plainDateFormatDayNumber(
    plainDateGetWeekNumber(rowThursday(week)),
    locale.value,
  );
}

function getFocusedDate(): ISODateString | null {
  const date = activeElementFor(gridRef.value)?.getAttribute('data-date');
  return date ? date as ISODateString : null;
}

const {gridRef, handleKeyDown: handleGridKeyDown, handleFocus: handleGridFocus} = useGridFocus<HTMLDivElement>({
  columns: 7,
  cellSelector: '[role="gridcell"]',
  isCellFocusable: cell => cell.querySelector('button:not([disabled]):not([aria-disabled="true"])') !== null,
  getFocusTarget: cell => cell.querySelector<HTMLElement>('button'),
  hasRovingTabIndex: true,
  onNavigateBefore: (_column, offset) => {
    const date = getFocusedDate();
    if (date) emit('navigatePrev', date, offset);
  },
  onNavigateAfter: (_column, offset) => {
    const date = getFocusedDate();
    if (date) emit('navigateNext', date, offset);
  },
  onPageUp: event => {
    const date = getFocusedDate();
    if (date) emit('navigatePrev', date, 1, event.shiftKey ? 'years' : 'months');
  },
  onPageDown: event => {
    const date = getFocusedDate();
    if (date) emit('navigateNext', date, 1, event.shiftKey ? 'years' : 'months');
  },
});

// ── 待聚焦（月切换后焦点保持） ─────────────────────────────
function handlePendingFocus(): void {
  if (!props.pendingFocus || !gridRef.value) return;
  const targetPd = plainDateFromISO(props.pendingFocus);
  if (!isInCalendarMonth(targetPd, props.month)) return;
  const targetIso = plainDateToISO(targetPd);

  const buttons = Array.from(
    gridRef.value.querySelectorAll<HTMLElement>(
      'button[data-date]:not([disabled]):not([aria-disabled="true"])',
    ),
  );
  const targetButton =
    buttons.find(button => button.getAttribute('data-date') === targetIso) ??
    buttons[0] ??
    gridRef.value.querySelector<HTMLElement>(
      'button[data-date]:not([disabled])',
    ) ??
    null;

  if (targetButton != null) {
    for (const button of gridRef.value.querySelectorAll<HTMLElement>(
      'button[data-date]',
    )) {
      button.tabIndex = button === targetButton ? 0 : -1;
    }
    targetButton.focus();
  }
  emit('pendingFocusHandled');
}

watch([() => props.pendingFocus, () => props.month], handlePendingFocus, {flush: 'post'});
onMounted(handlePendingFocus);

// 模板用到的纯函数暴露（SFC 模板可直接引用 setup 绑定）。
defineExpose({gridRef, days});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * monthGridStyles.monthGrid
   * ======================================================================== */
  .astryx-calendar__month-grid {
    flex: 1 1 0;
  }

  /* monthGridStyles.dayName */
  .astryx-calendar__day-name {
    min-width: var(--size-element-md);
    height: calc(var(--size-element-md) + var(--spacing-1));
    padding-bottom: var(--spacing-1);
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
  }

  /* A compact range sheet has one sticky weekday row. Keep each grid's
     own column headers available to the accessibility tree. */
  .astryx-calendar__day-name--hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-style: none;
    top: 0;
    inset-inline-start: 0;
    pointer-events: none;
    user-select: none;
  }

  /* monthGridStyles.weekNumberHeader */
  .astryx-calendar__week-number-header {
    width: var(--size-element-md);
  }

  /* monthGridStyles.daysGrid (+ withNumbers) */
  .astryx-calendar__days-grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(min-content, 1fr));
  }
  .astryx-calendar__days-grid--with-numbers {
    grid-template-columns: auto repeat(7, minmax(min-content, 1fr));
  }

  /* monthGridStyles.weekNumber */
  .astryx-calendar__week-number {
    width: var(--size-element-md);
    height: var(--size-element-md);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }

  /* monthGridStyles.weekRow */
  .astryx-calendar__week-row {
    display: contents;
  }
}
</style>
