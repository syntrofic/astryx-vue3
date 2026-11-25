// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/dateTypes.ts + src/utils/plainDate.ts
//   + src/utils/calendarSystem.ts + src/hooks/useToday.ts + src/Calendar/hooks/useCalendarConstraints.ts
//   + src/hooks/useResolvedRequired.ts

/**
 * @file DateRangeInput.dateUtils.ts
 * @input ISO 日期字符串 / 约束 props
 * @output DateRange/PlainDate 类型、ISO ⇄ PlainDate、日期差、Gregorian 对齐格式化、
 *   useToday、useCalendarConstraints、日历系统类型
 * @position DateRangeInput 私有工具（组件目录之间禁止 import 私有文件）。
 *
 * 历法：`formatCalendarDate` / `calendarMonthOf` 由 `i18n/calendarSystem.ts`
 * （纯 TS、无 Temporal）提供，16 种 ECMA-402 历法全部可用。
 * `useToday` 在 SSR / hydration 首帧返回 null（与官方一致），挂载后读取本地日期。
 */

import {
  calendarMonthOf,
  calendarYearMonthOf,
  isGregorianAligned,
  type CalendarSystem,
} from '../../i18n/calendarSystem';
export {isGregorianAligned};
export type {CalendarSystem};

/** ISO 8601 日期字符串 YYYY-MM-DD。 */
export type ISODateString =
  `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

/** 不变量日期记录（1-based 月份）。 */
export interface PlainDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** 官方 `DateRange`。 */
export interface DateRange {
  start: ISODateString;
  end: ISODateString;
}

/** 官方 `DayOfWeek` / `DayOfWeekName`。 */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type DayOfWeekName =
  | 'sun'
  | 'mon'
  | 'tue'
  | 'wed'
  | 'thu'
  | 'fri'
  | 'sat';

/** e.g. "Jan 25"（官方 DATE_FORMAT_SHORT）。 */
export const DATE_FORMAT_SHORT: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
};

/** e.g. "Jan 25, 2026"（官方 DATE_FORMAT_SHORT_WITH_YEAR）。 */
export const DATE_FORMAT_SHORT_WITH_YEAR: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
};

/** e.g. "January 25, 2026"（官方 DATE_FORMAT_LONG）。 */
export const DATE_FORMAT_LONG: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

/** e.g. "January"（官方 DATE_FORMAT_MONTH_ONLY）。 */
export const DATE_FORMAT_MONTH_NAME: Intl.DateTimeFormatOptions = {
  month: 'long',
};

/** e.g. "January 2026"（官方 DATE_FORMAT_MONTH_YEAR）。 */
export const DATE_FORMAT_MONTH_YEAR: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'long',
};

function getDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  return [0, 31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month] as number;
}

/** 官方 plainDateCreate 的最小等价物（不做越界抛错——调用方来自 ISO 字符串）。 */
export function plainDateCreate(
  year: number,
  month: number,
  day: number,
): PlainDate {
  return {year, month, day};
}

/** 官方 `plainDateFromISO`。 */
export function plainDateFromISO(str: string): PlainDate {
  const [year = 0, month = 0, day = 0] = str.split('-').map(Number);
  return plainDateCreate(year, month, day);
}

/** 官方 `plainDateToISO`。 */
export function plainDateToISO(pd: PlainDate): ISODateString {
  const y = String(pd.year).padStart(4, '0');
  const m = String(pd.month).padStart(2, '0');
  const d = String(pd.day).padStart(2, '0');
  return `${y}-${m}-${d}` as ISODateString;
}

/** 官方 `plainDateToDate`（保留 0-99 年）。 */
export function plainDateToDate(pd: PlainDate): Date {
  const d = new Date(0, 0, 1);
  d.setFullYear(pd.year, pd.month - 1, pd.day);
  return d;
}

/** 官方 `plainDateFromDate`。 */
export function plainDateFromDate(d: Date): PlainDate {
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
  };
}

/** 官方 `plainDateToday`。 */
export function plainDateToday(): PlainDate {
  return plainDateFromDate(new Date());
}

function utcTime(
  year: number,
  monthIndex: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): number {
  const d = new Date(0);
  d.setUTCFullYear(year, monthIndex, day);
  d.setUTCHours(hour, minute, second);
  return d.getTime();
}

/** 官方 `plainDateDiffDays`（UTC 午夜，DST 安全）。 */
export function plainDateDiffDays(a: PlainDate, b: PlainDate): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const aUTC = utcTime(a.year, a.month - 1, a.day);
  const bUTC = utcTime(b.year, b.month - 1, b.day);
  return Math.round((bUTC - aUTC) / msPerDay);
}

/** 官方 `plainDateIsBefore`。 */
export function plainDateIsBefore(a: PlainDate, b: PlainDate): boolean {
  return plainDateDiffDays(a, b) > 0;
}

/** 官方 `plainDateIsAfter`。 */
export function plainDateIsAfter(a: PlainDate, b: PlainDate): boolean {
  return plainDateDiffDays(a, b) < 0;
}

/** 官方 `plainDateAddDays`。 */
export function plainDateAddDays(pd: PlainDate, n: number): PlainDate {
  const d = plainDateToDate(pd);
  d.setDate(d.getDate() + n);
  return plainDateFromDate(d);
}

/** 官方 `plainDateAddMonths`（按 Temporal 语义裁剪日）。 */
export function plainDateAddMonths(pd: PlainDate, n: number): PlainDate {
  const totalMonths = pd.year * 12 + (pd.month - 1) + n;
  const year = Math.floor(totalMonths / 12);
  const month = (((totalMonths % 12) + 12) % 12) + 1;
  const day = Math.min(pd.day, getDaysInMonth(year, month));
  return {year, month, day};
}

/** 官方 `plainDateDayOfWeek`（0 = 周日）。 */
export function plainDateDayOfWeek(pd: PlainDate): number {
  return plainDateToDate(pd).getDay();
}

const dateTimeFormats = new Map<string, Intl.DateTimeFormat>();

function dateTimeFormatFor(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = JSON.stringify([
    locale,
    Object.entries(options).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  ]);
  let format = dateTimeFormats.get(key);
  if (format == null) {
    try {
      format = new Intl.DateTimeFormat(locale, options);
    } catch {
      format = new Intl.DateTimeFormat('en', options);
    }
    dateTimeFormats.set(key, format);
  }
  return format;
}

function plainDateFormat(
  pd: PlainDate,
  options: Intl.DateTimeFormatOptions,
  locale: string,
): string {
  const calendar = options.calendar ?? 'gregory';
  const format = dateTimeFormatFor(locale, {
    ...options,
    calendar,
    timeZone: 'UTC',
  });
  return format.format(utcTime(pd.year, pd.month - 1, pd.day));
}

/**
 * 官方 `formatCalendarDate`（16 种 ECMA-402 历法；实现见
 * `i18n/calendarSystem.ts`）。
 */
export {formatCalendarDate} from '../../i18n/calendarSystem';

/** 官方 `calendarMonthOf` 的年（历法年，含 buddhist/roc 偏移）。 */
export function calendarMonthStartYear(
  calendar: CalendarSystem,
  pd: PlainDate,
): number {
  return calendarYearMonthOf(
    calendar,
    calendarMonthOf(calendar, pd),
  ).year;
}

/**
 * 官方 `useToday`：SSR / hydration 首帧 null；挂载后取本地日期。
 */
export {useToday} from '../../composables/useToday';

/** 官方 `useCalendarConstraints` 的 DateRangeInput 子集。 */
export interface UseCalendarConstraintsOptions {
  min?: string;
  max?: string;
  dateConstraints?: ReadonlyArray<(date: Date) => boolean>;
  maxRangeSpan?: number;
  minRangeSpan?: number;
  rangeAnchor?: PlainDate | null;
}

export interface UseCalendarConstraintsReturn {
  isDateDisabled: (date: PlainDate) => boolean;
  minDate: PlainDate | null;
  maxDate: PlainDate | null;
}

/**
 * 官方 `useCalendarConstraints`：min/max、自定义约束与（进行中的）range span 约束。
 */
export function useCalendarConstraints(
  options: () => UseCalendarConstraintsOptions,
): UseCalendarConstraintsReturn {
  const minDate = (): PlainDate | null => {
    const min = options().min;
    return min ? plainDateFromISO(min) : null;
  };
  const maxDate = (): PlainDate | null => {
    const max = options().max;
    return max ? plainDateFromISO(max) : null;
  };

  const isDateDisabled = (date: PlainDate): boolean => {
    const {
      dateConstraints,
      maxRangeSpan,
      minRangeSpan,
      rangeAnchor,
    } = options();
    const min = minDate();
    if (min && plainDateIsBefore(date, min)) {
      return true;
    }
    const max = maxDate();
    if (max && plainDateIsAfter(date, max)) {
      return true;
    }
    if (rangeAnchor) {
      const distance = Math.abs(plainDateDiffDays(rangeAnchor, date));
      if (maxRangeSpan != null && distance > maxRangeSpan - 1) {
        return true;
      }
      if (
        minRangeSpan != null &&
        distance > 0 &&
        distance < minRangeSpan - 1
      ) {
        return true;
      }
    }
    if (dateConstraints) {
      for (const constraint of dateConstraints) {
        if (!constraint(plainDateToDate(date))) {
          return true;
        }
      }
    }
    return false;
  };

  return {isDateDisabled, minDate: minDate(), maxDate: maxDate()};
}
