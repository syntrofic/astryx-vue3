// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/{dateTypes,plainDate,timeParser,timeFormat}
//   + src/Calendar/hooks/useCalendarConstraints.ts + src/hooks/useToday.ts

/**
 * @file DateTimeInput.dateUtils.ts
 * @input ISO 日期 / 时间字符串与约束 props
 * @output 日期/时间类型、ISO ⇄ PlainDate、日期差、Gregorian 对齐格式化、日期文本解析、
 *   时间解析/格式化/步进、useToday、useCalendarConstraints
 * @position DateTimeInput 私有工具（组件目录之间禁止 import 私有文件）。
 *
 * 历法：`formatSharedDate` / `parseTypedDateInCalendar` 走 `i18n/` 的 16 种
 * ECMA-402 历法实现（纯 TS、无 Temporal）；时间格式化仍是 Gregorian 无关的 Intl。
 * `useToday` 在 SSR / hydration 首帧返回 null（与官方一致）。
 */

import {formatCalendarDate} from '../../i18n/calendarSystem';
import {
  getCalendarDateLexicon,
  parseCalendarDate,
} from '../../i18n/calendarDateParser';
import {resolveShownCalendar} from '../../i18n/useCalendarSystem';
import {formatISOTime, type ISOTimeString} from '../../utils/timeParser';

export {formatLocaleTime, resolveHourFormat, type HourFormat} from '../../utils/timeFormat';
export {adjustTime, formatISOTime, isTimeInRange, parseISOTime, type ISOTimeString} from '../../utils/timeParser';

/** ISO 日期 YYYY-MM-DD。 */
export type ISODateString =
  `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

/** 官方 `ISODateTimeString`。 */
export type ISODateTimeString = string & {
  readonly __brand: 'ISODateTimeString';
};

export interface PlainDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

import type {CalendarSystem} from '../../i18n/calendarTypes';
export type {CalendarSystem};

/** e.g. "January 25, 2026"（官方 DATE_FORMAT_LONG / date_long）。 */
export const DATE_FORMAT_LONG: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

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

/** 官方 plainDateFromISO。 */
export function plainDateFromISO(str: string): PlainDate {
  const [year = 0, month = 0, day = 0] = str.split('-').map(Number);
  return {year, month, day};
}

/** 官方 plainDateToISO。 */
export function plainDateToISO(pd: PlainDate): ISODateString {
  const y = String(pd.year).padStart(4, '0');
  const m = String(pd.month).padStart(2, '0');
  const d = String(pd.day).padStart(2, '0');
  return `${y}-${m}-${d}` as ISODateString;
}

/** 官方 plainDateToDate。 */
export function plainDateToDate(pd: PlainDate): Date {
  const d = new Date(0, 0, 1);
  d.setFullYear(pd.year, pd.month - 1, pd.day);
  return d;
}

/** 官方 plainDateFromDate。 */
export function plainDateFromDate(d: Date): PlainDate {
  return {year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate()};
}

/** 官方 plainDateToday。 */
export function plainDateToday(): PlainDate {
  return plainDateFromDate(new Date());
}

/** 官方 plainDateDiffDays（UTC 午夜）。 */
export function plainDateDiffDays(a: PlainDate, b: PlainDate): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round(
    (utcTime(a.year, a.month - 1, a.day) -
      utcTime(b.year, b.month - 1, b.day)) /
      msPerDay,
  );
}

export function plainDateIsBefore(a: PlainDate, b: PlainDate): boolean {
  return plainDateDiffDays(a, b) > 0;
}

export function plainDateIsAfter(a: PlainDate, b: PlainDate): boolean {
  return plainDateDiffDays(a, b) < 0;
}

/** 官方 `formatCalendarDateText`：按 `Intl` 选项在给定历法里渲染日期。 */
export function formatSharedDate(
  pd: PlainDate,
  options: Intl.DateTimeFormatOptions,
  locale = 'en',
  calendar: CalendarSystem = 'gregory',
): string {
  return formatCalendarDate(calendar, pd, options, locale);
}

/**
 * 键入日期的解析结果：一个可用日期，或官方 `CalendarDateParseResult` 的
 * 拒绝种类（`unreadable`/`incomplete`/`nonexistent`/`outOfRange`）。
 */
export interface TypedCalendarDateResult {
  readonly kind:
    | 'value'
    | 'unreadable'
    | 'incomplete'
    | 'nonexistent'
    | 'outOfRange';
  readonly iso?: ISODateString;
  readonly isComplete: boolean;
}

/**
 * 在任意历法里解析键入的日期文本（官方 `useTypedDate.parse` 的日期部分）。
 * `isDateDisabled` 拒绝的日期报 `outOfRange`。值仍是 Gregorian ISO。
 */
export function parseTypedDateInCalendar(
  text: string,
  locale: string,
  calendar: CalendarSystem,
  isDateDisabled?: (date: PlainDate) => boolean,
): TypedCalendarDateResult {
  const resolved = resolveShownCalendar(calendar, 'DateTimeInput');
  const result = parseCalendarDate(
    text,
    getCalendarDateLexicon(locale, resolved),
    isDateDisabled == null ? {} : {isDateDisabled},
  );
  if (result.kind === 'value') {
    return {
      kind: 'value',
      iso: plainDateToISO(result.date) as ISODateString,
      isComplete: result.isComplete,
    };
  }
  if (result.kind === 'outOfRange') {
    return {
      kind: 'outOfRange',
      iso: plainDateToISO(result.date) as ISODateString,
      isComplete: result.isComplete,
    };
  }
  return {
    kind: result.kind === 'empty' ? 'incomplete' : result.kind,
    isComplete: false,
  };
}

/**
 * 解析键入的日期文本（Gregorian / en）：接受 ISO `YYYY-MM-DD`、`M/D/YYYY`、
 * `Month D, YYYY` 与 `D Month YYYY`。返回 null 表示不可读。
 */
export function parseTypedDate(text: string): ISODateString | null {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (iso) {
    const [, y, m, d] = iso;
    const pd = {year: Number(y), month: Number(m), day: Number(d)};
    return isValidPlainDate(pd) ? plainDateToISO(pd) : null;
  }
  const numeric = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (numeric) {
    const [, m, d, y] = numeric;
    const pd = {year: Number(y), month: Number(m), day: Number(d)};
    return isValidPlainDate(pd) ? plainDateToISO(pd) : null;
  }
  const monthName = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(trimmed);
  if (monthName) {
    const [, name, d, y] = monthName;
    const month = monthIndex(name!);
    if (month == null) {
      return null;
    }
    const pd = {year: Number(y), month, day: Number(d)};
    return isValidPlainDate(pd) ? plainDateToISO(pd) : null;
  }
  const dayMonthName = /^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/.exec(trimmed);
  if (dayMonthName) {
    const [, d, name, y] = dayMonthName;
    const month = monthIndex(name!);
    if (month == null) {
      return null;
    }
    const pd = {year: Number(y), month, day: Number(d)};
    return isValidPlainDate(pd) ? plainDateToISO(pd) : null;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return plainDateToISO(plainDateFromDate(parsed));
  }
  return null;
}

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

function monthIndex(name: string): number | null {
  const normalized = name.toLowerCase();
  const index = MONTH_NAMES.findIndex(month =>
    month.startsWith(normalized.slice(0, 3)),
  );
  return index === -1 ? null : index + 1;
}

function isValidPlainDate(pd: PlainDate): boolean {
  if (
    !Number.isInteger(pd.year) ||
    pd.year < 1 ||
    !Number.isInteger(pd.month) ||
    pd.month < 1 ||
    pd.month > 12
  ) {
    return false;
  }
  const days = [0, 31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let maxDay = days[pd.month] as number;
  if (pd.month === 2) {
    const leap =
      (pd.year % 4 === 0 && pd.year % 100 !== 0) || pd.year % 400 === 0;
    maxDay = leap ? 29 : 28;
  }
  return Number.isInteger(pd.day) && pd.day >= 1 && pd.day <= maxDay;
}

/** 官方 `useToday`。 */
export {useToday} from '../../composables/useToday';

/** 官方 useCalendarConstraints 的 DateTimeInput 子集。 */
export interface UseCalendarConstraintsOptions {
  min?: string;
  max?: string;
  dateConstraints?: ReadonlyArray<(date: Date) => boolean>;
}

export function useCalendarConstraints(
  options: () => UseCalendarConstraintsOptions,
): {isDateDisabled: (date: PlainDate) => boolean} {
  const isDateDisabled = (date: PlainDate): boolean => {
    const {min, max, dateConstraints} = options();
    if (min && plainDateIsBefore(date, plainDateFromISO(min))) {
      return true;
    }
    if (max && plainDateIsAfter(date, plainDateFromISO(max))) {
      return true;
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
  return {isDateDisabled};
}

// ---------------------------------------------------------------------------
// 时间
// ---------------------------------------------------------------------------

/** 官方 `getDefaultTime`（DateTimeInput 内部：当前墙钟时间）。 */
export function getDefaultTime(hasSeconds: boolean): ISOTimeString {
  const now = new Date();
  return formatISOTime(
    {hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds()},
    hasSeconds,
  );
}

/** 拆分 ISO date-time。 */
export function splitDateTime(dt: string | undefined): {
  date: ISODateString | undefined;
  time: ISOTimeString | undefined;
} {
  if (!dt) {
    return {date: undefined, time: undefined};
  }
  const index = dt.indexOf('T');
  if (index === -1) {
    return {date: dt as ISODateString, time: undefined};
  }
  return {
    date: dt.slice(0, index) as ISODateString,
    time: dt.slice(index + 1) as ISOTimeString,
  };
}

/** 合并 ISO date + time。 */
export function combineDateTime(
  date: ISODateString | undefined,
  time: ISOTimeString | undefined,
): ISODateTimeString | undefined {
  if (!date || !time) {
    return undefined;
  }
  return `${date}T${time}` as ISODateTimeString;
}
