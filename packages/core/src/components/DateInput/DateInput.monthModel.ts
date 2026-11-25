// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/monthGeometry.ts
// + src/DateInput/wheelOptions.ts（最小等价物）

/**
 * @file DateInput.monthModel.ts
 * @input 日历系统、min / max、weekStartsOn
 * @output MonthModel（日历月序号 ↔ 年月、月网格、月/年标签）、WheelOption 工具
 * @position DateInput 触摸表面（MonthScroller / MonthYearWheels / TouchDateField）
 *   共用的纯函数。月序号与官方 monthGeometry 一致：Gregorian-aligned 历法用
 *   `year * 12 + (month - 1)`；其余历法以 2000-01 为 0，按历法月份总数计数
 *   （希伯来闰年 13 个月、中华/韩历闰月）。
 *
 * 官方 `createMonthModel(calendar)` 依赖 Temporal 的月份运算；本仓库用
 * `i18n/calendarSystem.ts`（纯 TS 实现）的 calendarAddMonths / calendarMonthOf /
 * calendarMonthsBetween 等替代，16 种 ECMA-402 历法全部可用。
 */

import type {CalendarSystem} from '../../i18n/calendarSystem';
import {
  calendarAddMonths,
  calendarDayOfMonth,
  calendarMonthOf,
  calendarMonthOfYear,
  calendarMonthsBetween,
  calendarMonthsInCalendarYear,
  calendarShiftMonths,
  calendarShiftYears,
  calendarYearMonthOf,
  formatCalendarDate,
  formatCalendarMonthLabel,
  formatCalendarMonthName,
  formatCalendarYearLabel,
  isGregorianAligned,
  type CalendarMonth,
} from '../../i18n/calendarSystem';
import {resolveShownCalendar} from '../../i18n/useCalendarSystem';
import {
  plainDateAddDays,
  plainDateDayOfWeek,
  plainDateFromISO,
  plainDateIsAfter,
  plainDateIsBefore,
  plainDateToISO,
} from '../../i18n/plainDate';
import type {PlainDate} from '../../i18n/dateTypes';
import type {DayOfWeek} from './DateInput.types';

/** 月序号：Gregorian-aligned 历法 = `year*12 + month-1`；其它历法以 2000-01 为 0。 */
export type MonthIndex = number;

export interface YearMonth {
  year: number;
  month: number;
}

/** How many months are reachable in either direction when unbounded. */
export const DEFAULT_MONTH_REACH = 600;

/** `year * 12 + (month - 1)`, for a 1-based month. */
export function toMonthIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

/** Inverse of {@link toMonthIndex}; month comes back 1-based. */
export function fromMonthIndex(index: MonthIndex): YearMonth {
  return {
    year: Math.floor(index / 12),
    month: (((index % 12) + 12) % 12) + 1,
  };
}

/**
 * Month indexes for one calendar. Years and month positions are the ones
 * `calendarYearMonthOf` counts.
 */
export interface MonthModel {
  readonly calendar: CalendarSystem;
  /** The index of the calendar month that contains a date. */
  indexOf: (date: PlainDate) => MonthIndex;
  /** The calendar month at an index. */
  monthAt: (index: MonthIndex) => CalendarMonth;
  /** The calendar year of an index and the month's position in it. */
  yearMonthAt: (index: MonthIndex) => YearMonth;
  /** The index of a month position in a calendar year. */
  indexOfYearMonth: (year: number, month: number) => MonthIndex;
  /** The number of months in a calendar year. */
  monthsInYear: (year: number) => number;
  /** The index `years` calendar years from `index`, same month position. */
  shiftYears: (index: MonthIndex, years: number) => MonthIndex;
}

const GREGORIAN_MONTH_MODELS = new Map<CalendarSystem, MonthModel>();

function gregorianMonthModel(calendar: CalendarSystem): MonthModel {
  let model = GREGORIAN_MONTH_MODELS.get(calendar);
  if (model == null) {
    model = {
      calendar,
      indexOf: date => toMonthIndex(date.year, date.month),
      monthAt: index => {
        const {year, month} = fromMonthIndex(index);
        return calendarMonthOfYear(calendar, year, month);
      },
      yearMonthAt: fromMonthIndex,
      indexOfYearMonth: toMonthIndex,
      monthsInYear: () => 12,
      shiftYears: (index, years) => index + years * 12,
    };
    GREGORIAN_MONTH_MODELS.set(calendar, model);
  }
  return model;
}

// The month that holds EPOCH is index 0. Any fixed month works; a recent one
// keeps the indexes of nearby months small.
const EPOCH: PlainDate = {year: 2000, month: 1, day: 1};

function calendarMonthModel(calendar: CalendarSystem): MonthModel {
  const epoch = calendarMonthOf(calendar, EPOCH);
  // The panes and the wheels ask for the same months on every render.
  const months = new Map<MonthIndex, CalendarMonth>();
  const monthAt = (index: MonthIndex) => {
    let month = months.get(index);
    if (month == null) {
      month = calendarAddMonths(calendar, epoch, index);
      months.set(index, month);
    }
    return month;
  };
  const indexOf = (date: PlainDate) =>
    calendarMonthsBetween(calendar, epoch, calendarMonthOf(calendar, date));
  return {
    calendar,
    indexOf,
    monthAt,
    yearMonthAt: index => calendarYearMonthOf(calendar, monthAt(index)),
    indexOfYearMonth: (year, month) =>
      indexOf(calendarMonthOfYear(calendar, year, month).start),
    monthsInYear: year => calendarMonthsInCalendarYear(calendar, year),
    shiftYears: (index, years) =>
      indexOf(calendarShiftYears(calendar, monthAt(index).start, years)),
  };
}

/**
 * The month model of a calendar. A calendar this runtime cannot show resolves
 * to `gregory`, exactly as the date components resolve it.
 */
export function createMonthModel(calendar: CalendarSystem): MonthModel {
  const resolved = resolveShownCalendar(calendar, 'MonthModel');
  return isGregorianAligned(resolved)
    ? gregorianMonthModel(resolved)
    : calendarMonthModel(resolved);
}

export interface MonthCell {
  iso: string;
  year: number;
  month: number;
  dayNumber: number;
  isOutside: boolean;
  date: PlainDate;
}

export interface MonthWeek {
  key: string;
  days: MonthCell[];
}

/**
 * Fixed six-row month grid for one calendar month. Pane height stays constant
 * (official `hasVariableRowCount: false`), so each snap point is a whole month.
 */
export function weeksInMonth(
  calendar: CalendarSystem,
  year: number,
  month: number,
  weekStartsOn: DayOfWeek | number,
): MonthWeek[] {
  const resolved = resolveShownCalendar(calendar, 'weeksInMonth');
  const calendarMonth = calendarMonthOfYear(resolved, year, month);
  const start = (((Number(weekStartsOn) || 0) % 7) + 7) % 7;
  const firstWeekday = plainDateDayOfWeek(calendarMonth.start);
  const lead = (firstWeekday - start + 7) % 7;
  const days: MonthCell[] = [];
  for (let i = 0; i < 42; i++) {
    const offset = i - lead;
    const cellDate = plainDateAddDays(calendarMonth.start, offset);
    const isOutside = offset < 0 || offset >= calendarMonth.length;
    days.push({
      iso: plainDateToISO(cellDate),
      year: cellDate.year,
      month: cellDate.month,
      dayNumber: isOutside
        ? calendarDayOfMonth(resolved, cellDate)
        : offset + 1,
      isOutside,
      date: cellDate,
    });
  }
  const weeks: MonthWeek[] = [];
  for (let row = 0; row < 6; row++) {
    weeks.push({
      key: days[row * 7]!.iso,
      days: days.slice(row * 7, row * 7 + 7),
    });
  }
  return weeks;
}

export interface MonthLabels {
  /** The stand-alone month + year heading, such as "March 2026" or "Aban 1405 AP". */
  labelAt: (index: MonthIndex) => string;
  /** A month's name inside a calendar year, for the wheels. */
  monthName: (year: number, month: number) => string;
  /** A calendar year's label, with its era where the locale writes one. */
  yearLabel: (year: number) => string;
  /** A day's full accessible label in the calendar. */
  dayLabel: (date: PlainDate) => string;
  /** A weekday's long name for a locale. */
  weekdayName: (dayOfWeek: DayOfWeek) => string;
}

/** The locale-aware labels a month model needs (kept separate from indexing). */
export function monthLabels(
  model: MonthModel,
  locale: string,
): MonthLabels {
  const calendar = model.calendar;
  const monthYearOptions: Intl.DateTimeFormatOptions =
    calendar === 'iso8601'
      ? {year: 'numeric', month: 'long'}
      : {year: 'numeric', month: 'long'};
  return {
    labelAt: index =>
      formatCalendarMonthLabel(calendar, model.monthAt(index), locale),
    monthName: (year, month) =>
      formatCalendarMonthName(
        calendar,
        calendarMonthOfYear(calendar, year, month),
        locale,
      ),
    yearLabel: year => formatCalendarYearLabel(calendar, year, locale),
    dayLabel: date =>
      formatCalendarDate(calendar, date, DATE_WITH_WEEKDAY, locale),
    weekdayName: dayOfWeek =>
      new Intl.DateTimeFormat(locale, {weekday: 'long'}).format(
        weekdayDate(dayOfWeek),
      ),
  };
}

const DATE_WITH_WEEKDAY: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

/** 2026-03-01 is a Sunday. */
function weekdayDate(dayOfWeek: DayOfWeek): Date {
  return new Date(Date.UTC(2026, 2, 1 + dayOfWeek, 12, 0, 0));
}

/** @internal kept for callers that only need the month-heading label. */
export function formatMonthYearLabel(
  model: MonthModel,
  index: MonthIndex,
  locale: string,
): string {
  return formatCalendarMonthLabel(model.calendar, model.monthAt(index), locale);
}

export interface WheelOption<T = number> {
  value: T;
  label: string;
  isDisabled?: boolean;
  order?: number;
}

export {steppedIndex as steppedWheelIndex, endIndex as wheelEndIndex} from './wheelOptions';

/** Preserve the date's calendar day when moving the selection into a month. */
export function dateInMonth(
  model: MonthModel,
  date: PlainDate,
  monthIndex: MonthIndex,
  min?: PlainDate | null,
  max?: PlainDate | null,
): PlainDate {
  const moved = calendarShiftMonths(model.calendar, date, monthIndex - model.indexOf(date));
  if (min != null && plainDateIsBefore(moved, min)) return min;
  if (max != null && plainDateIsAfter(moved, max)) return max;
  return moved;
}

/** 官方 `clampIndex`。 */
export function clampIndex(index: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, index));
}


/**
 * The month a scrollport is resting on (or nearest to, mid-scroll).
 *
 * Returns a row offset from the start of the list, not a month index — add
 * `minMonthIndex` for that.
 *
 * `scrollOffset` is `scrollLeft` for the horizontal scroller. Under RTL that
 * is NEGATIVE — the spec has the inline start at 0 and scrolling run down
 * from there — so the sign is normalized away here rather than at each call
 * site, where forgetting it would silently pin the calendar to month zero.
 */
export function rowAtScrollOffset(
  scrollOffset: number,
  paneSize: number,
  rowCount: number,
  isRTL: boolean = false,
): number {
  if (paneSize <= 0) {
    return 0;
  }
  const distance = isRTL ? -scrollOffset : scrollOffset;
  return clampIndex(Math.round(distance / paneSize), 0, rowCount - 1);
}

/**
 * The scroll offset that brings `row` to rest, ready for `scrollTo`. The
 * inverse of {@link rowAtScrollOffset}, including its RTL sign.
 */
export function scrollOffsetForRow(
  row: number,
  paneSize: number,
  isRTL: boolean = false,
): number {
  const distance = row * paneSize;
  return isRTL ? -distance : distance;
}

export interface PaneWindow {
  /** First rendered row, inclusive. */
  start: number;
  /** Last rendered row, inclusive. */
  end: number;
}

/**
 * The slice of rows to actually mount around `centerRow`.
 *
 * Only a handful of panes exist in the DOM at a time; the rest of the list is
 * a spacer. `overscan` is how many extra panes ride along on each side so a
 * fast fling never lands on an unmounted one — which under `scroll-snap-type:
 * mandatory` would be visible as a jump.
 */
export function paneWindow(
  centerRow: number,
  rowCount: number,
  overscan: number,
): PaneWindow {
  return {
    start: Math.max(0, centerRow - overscan),
    end: Math.min(rowCount - 1, centerRow + overscan),
  };
}

/** `[start, end]` inclusive, as an array of rows. */
export function rowsIn({start, end}: PaneWindow): number[] {
  const rows: number[] = [];
  for (let row = start; row <= end; row++) {
    rows.push(row);
  }
  return rows;
}

