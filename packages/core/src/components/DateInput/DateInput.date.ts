// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17：
//   src/utils/plainDate.ts（729 行，Gregorian 子集）
//   src/utils/dateParser.ts（239 行）
//   src/utils/dateTypes.ts（66 行）
//   src/utils/calendarDateParser.ts（1385 行，Gregorian + en 子集）

/**
 * @file DateInput.date.ts
 * @input 日期文本 / ISO 字符串 / PlainDate
 * @output PlainDate 基础算术、`parseDateInput`、受限枚举值（min/max/dateConstraints）；
 *   日历解析/格式化函数从 `i18n/calendarDateParser.ts` 转出（16 种 ECMA-402 历法）
 * @position DateInput 的日期算术及共享解析、格式化入口。
 */

import type {CalendarSystem, DayOfWeek, DayOfWeekName} from './DateInput.types';

/** ISO 8601 date string in YYYY-MM-DD format. */
export type ISODateString = `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

/** Immutable date record with 1-based month. */
export interface PlainDate {
  readonly year: number;
  /** 1-based (1 = January, 12 = December) */
  readonly month: number;
  readonly day: number;
}

const WEEKDAY_NAMES: ReadonlyArray<DayOfWeekName> = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
];

/** 官方 `normalizeDayOfWeek`。 */
export function normalizeDayOfWeek(
  value: DayOfWeek | DayOfWeekName,
): DayOfWeek {
  if (typeof value === 'number') {
    return value;
  }
  const index = WEEKDAY_NAMES.indexOf(value.toLowerCase() as DayOfWeekName);
  return index === -1 ? 0 : (index as DayOfWeek);
}

// =============================================================================
// PlainDate
// =============================================================================

export function getDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  return [0, 31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month] ?? 0;
}

export function plainDateCreate(
  year: number,
  month: number,
  day: number,
): PlainDate {
  if (!Number.isInteger(year) || year < 1) {
    throw new RangeError(`year must be a positive integer, got ${year}`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`month must be 1–12, got ${month}`);
  }
  const maxDay = getDaysInMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > maxDay) {
    throw new RangeError(
      `day must be 1–${maxDay} for ${year}-${String(month).padStart(2, '0')}, got ${day}`,
    );
  }
  return {year, month, day};
}

export function plainDateFromISO(str: ISODateString): PlainDate {
  const [year, month, day] = str.split('-').map(Number);
  return plainDateCreate(year ?? 0, month ?? 0, day ?? 0);
}

export function plainDateToISO(pd: PlainDate): ISODateString {
  const y = String(pd.year).padStart(4, '0');
  const m = String(pd.month).padStart(2, '0');
  const d = String(pd.day).padStart(2, '0');
  return `${y}-${m}-${d}` as ISODateString;
}

export function plainDateToDate(pd: PlainDate): Date {
  const d = new Date(0, 0, 1);
  d.setFullYear(pd.year, pd.month - 1, pd.day);
  return d;
}

export function plainDateFromDate(d: Date): PlainDate {
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
  };
}

export function plainDateToday(): PlainDate {
  return plainDateFromDate(new Date());
}

export function plainDateDayOfWeek(pd: PlainDate): number {
  return plainDateToDate(pd).getDay();
}

export function plainDateAddMonths(pd: PlainDate, n: number): PlainDate {
  const totalMonths = pd.year * 12 + (pd.month - 1) + n;
  const year = Math.floor(totalMonths / 12);
  const month = (((totalMonths % 12) + 12) % 12) + 1;
  const day = Math.min(pd.day, getDaysInMonth(year, month));
  return {year, month, day};
}

export function plainDateAddDays(pd: PlainDate, n: number): PlainDate {
  const d = plainDateToDate(pd);
  d.setDate(d.getDate() + n);
  return plainDateFromDate(d);
}

function compare(a: PlainDate, b: PlainDate): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export function plainDateIsBefore(a: PlainDate, b: PlainDate): boolean {
  return compare(a, b) < 0;
}

export function plainDateIsAfter(a: PlainDate, b: PlainDate): boolean {
  return compare(a, b) > 0;
}

export function plainDateIsEqual(a: PlainDate, b: PlainDate): boolean {
  return compare(a, b) === 0;
}

export function plainDateSetFirstOfMonth(pd: PlainDate): PlainDate {
  return {year: pd.year, month: pd.month, day: 1};
}

export function plainDateSetStartOfWeek(
  pd: PlainDate,
  weekStartsOn: DayOfWeek,
): PlainDate {
  const day = plainDateDayOfWeek(pd);
  const diff = (day - weekStartsOn + 7) % 7;
  return plainDateAddDays(pd, -diff);
}

export interface NearestAcceptedDateOptions {
  min?: PlainDate | null;
  max?: PlainDate | null;
  isDateDisabled?: (date: PlainDate) => boolean;
  searchDays?: number;
}

/** 官方 `nearestAcceptedDate`。 */
export function nearestAcceptedDate(
  target: PlainDate,
  {min, max, isDateDisabled, searchDays = 366}: NearestAcceptedDateOptions,
): PlainDate {
  let clamped = target;
  if (min != null && compare(clamped, min) < 0) clamped = min;
  if (max != null && compare(clamped, max) > 0) clamped = max;
  if (isDateDisabled == null || !isDateDisabled(clamped)) {
    return clamped;
  }
  const isAccepted = (date: PlainDate) =>
    (min == null || compare(date, min) >= 0) &&
    (max == null || compare(date, max) <= 0) &&
    !isDateDisabled(date);
  for (let offset = 1; offset <= searchDays; offset += 1) {
    const later = plainDateAddDays(clamped, offset);
    if (isAccepted(later)) return later;
    const earlier = plainDateAddDays(clamped, -offset);
    if (isAccepted(earlier)) return earlier;
  }
  return clamped;
}

// =============================================================================
// Shared date formats（官方 utils/plainDate.ts；实现已统一到 i18n/plainDate.ts）
// =============================================================================

import {
  DATE_FORMAT_LONG,
  DATE_FORMAT_MONTH_YEAR,
  DATE_FORMAT_SHORT_WITH_WEEKDAY,
  DATE_FORMAT_SHORT_WITH_YEAR,
  SHARED_DATE_FORMAT_OPTIONS,
  formatSharedDate,
  plainDateFormat,
  type SharedDateFormat,
} from '../../i18n/plainDate';

export {
  DATE_FORMAT_LONG,
  DATE_FORMAT_MONTH_YEAR,
  DATE_FORMAT_SHORT_WITH_WEEKDAY,
  DATE_FORMAT_SHORT_WITH_YEAR,
  SHARED_DATE_FORMAT_OPTIONS,
  formatSharedDate,
  plainDateFormat,
};
export type {SharedDateFormat};

// =============================================================================
// dateParser（utils/dateParser.ts）
// =============================================================================

export {isLocaleDayFirst, parseDateInput} from '../../utils/dateParser';

// =============================================================================
// calendarDateParser（官方 utils/calendarDateParser.ts；实现已统一到
// i18n/calendarDateParser.ts，16 种历法 + 任意 locale）
// =============================================================================

export {
  calendarDisplayName,
  formatCalendarDateHint,
  formatCalendarDateText,
  getCalendarDateLexicon,
  normalizeDateText,
  parseCalendarDate,
} from '../../i18n/calendarDateParser';
export type {
  CalendarDateLexicon,
  CalendarDateParseOptions,
  CalendarDateParseResult,
} from '../../i18n/calendarDateParser';
