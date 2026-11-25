// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/plainDate.ts（Calendar 所需的子集；
// 时区/Instant 那部分属于 Timestamp/Picker 子系统，本组件未用到）

/**
 * @file Calendar.utils.ts
 * @input ISO date strings, year/month/day numbers
 * @output 不可变 PlainDate 记录、纯日期算术与 Calendar 用到的日期格式化函数
 * @position Calendar 目录内部的共享工具（官方放在 src/utils/plainDate.ts；
 *   契约禁止改本仓库 utils/，故随组件目录落地，见 README「偏差」）。
 *
 * 逐行对齐官方实现语义：
 * - `plainDateToDate` 用 setFullYear 保持 0-99 年原样（不走 1900 偏移）；
 * - `plainDateAddMonths` 按 Temporal.PlainDate.add 语义钳制日（1/31 +1M = 2/28）；
 * - `plainDateDiffDays` / `plainDateGetWeekNumber` 走 UTC 锚点，免疫 DST；
 * - 日期格式化在「只有日期字段」时用 UTC 固定时区，避免宿主时区影响 SSR。
 */

import type {
  DayOfWeek,
  DayOfWeekName,
  ISODateString,
  PlainDate,
} from './Calendar.types';

export type {PlainDate} from './Calendar.types';

const WEEKDAY_NAMES: ReadonlyArray<DayOfWeekName> = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
];

/**
 * Normalize a weekday to its numeric DayOfWeek. Accepts either a number (0–6)
 * or a three-letter day name ('sun'–'sat', case-insensitive). Unrecognized
 * values fall back to 0 (Sunday).
 */
export function normalizeDayOfWeek(
  value: DayOfWeek | DayOfWeekName,
): DayOfWeek {
  if (typeof value === 'number') {
    return value;
  }
  const index = WEEKDAY_NAMES.indexOf(
    String(value).toLowerCase() as DayOfWeekName,
  );
  return index === -1 ? 0 : (index as DayOfWeek);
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
  const parts = str.split('-').map(Number);
  return plainDateCreate(parts[0]!, parts[1]!, parts[2]!);
}

export function plainDateToISO(pd: PlainDate): ISODateString {
  const y = String(pd.year).padStart(4, '0');
  const m = String(pd.month).padStart(2, '0');
  const d = String(pd.day).padStart(2, '0');
  return `${y}-${m}-${d}` as ISODateString;
}

export function plainDateToDate(pd: PlainDate): Date {
  // Unlike the Date constructor, setFullYear keeps years 0-99 as given
  // instead of reading them as 1900-1999.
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

export function getDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  return [0, 31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month]!;
}

export function plainDateDayOfWeek(pd: PlainDate): number {
  return plainDateToDate(pd).getDay();
}

export function plainDateAddMonths(pd: PlainDate, n: number): PlainDate {
  // Pure month arithmetic with day clamping (Temporal.PlainDate.add
  // semantics): Jan 31 + 1 month is Feb 28/29, not Mar 2/3.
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

/**
 * `Date.UTC` with years 0-99 kept as given; `Date.UTC` itself reads them as
 * 1900-1999.
 */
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

/**
 * Whole calendar days from `a` to `b`, ignoring time of day. Positive when
 * `b` is after `a`. Uses UTC midnight so DST shifts never add or drop a day.
 */
export function plainDateDiffDays(a: PlainDate, b: PlainDate): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const aUTC = utcTime(a.year, a.month - 1, a.day);
  const bUTC = utcTime(b.year, b.month - 1, b.day);
  return Math.round((bUTC - aUTC) / msPerDay);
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

export function plainDateIsInRange(
  pd: PlainDate,
  range: [PlainDate, PlainDate],
): boolean {
  return compare(pd, range[0]) >= 0 && compare(pd, range[1]) <= 0;
}

export function plainDateGetWeekNumber(pd: PlainDate): number {
  // ISO week number: ceil(day-of-year of the week's Thursday / 7), computed on
  // UTC anchors so the host zone's DST offset never leaks into the day count.
  const msPerDay = 24 * 60 * 60 * 1000;
  const utcMidnight = utcTime(pd.year, pd.month - 1, pd.day);
  const dayNum = new Date(utcMidnight).getUTCDay() || 7;
  const thursday = utcMidnight + (4 - dayNum) * msPerDay;
  const yearStart = utcTime(new Date(thursday).getUTCFullYear(), 0, 1);
  const dayOfYear = (thursday - yearStart) / msPerDay + 1;
  return Math.ceil(dayOfYear / 7);
}

// e.g. "Wednesday, May 21, 2026" (locale-dependent)
export const DATE_FORMAT_WITH_WEEKDAY: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

// e.g. "January 2026" (locale-dependent)
export const DATE_FORMAT_MONTH_YEAR: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'long',
};

/**
 * One `Intl.DateTimeFormat` per locale and options, built on first use.
 * Building a formatter costs far more than formatting with it, and a calendar
 * formats each of a month's 42 day labels with the same options on every
 * render.
 */
const dateTimeFormats = new Map<string, Intl.DateTimeFormat>();

export function dateTimeFormatFor(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = JSON.stringify([
    locale,
    Object.entries(options).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  ]);
  let format = dateTimeFormats.get(key);
  if (format == null) {
    format = new Intl.DateTimeFormat(locale, options);
    dateTimeFormats.set(key, format);
  }
  return format;
}

function plainDateFormatInput(
  pd: PlainDate,
  options: Intl.DateTimeFormatOptions,
  locale: string,
): [Intl.DateTimeFormat, Date | number] {
  // Date fields alone: UTC midnight formatted in UTC, so neither the cached
  // formatter nor the date depends on the host's zone.
  return [
    dateTimeFormatFor(locale, {...options, timeZone: 'UTC'}),
    utcTime(pd.year, pd.month - 1, pd.day),
  ];
}

/** Format a `PlainDate` for display (date-only options). */
export function plainDateFormat(
  pd: PlainDate,
  options: Intl.DateTimeFormatOptions,
  locale = 'en',
): string {
  const [format, date] = plainDateFormatInput(pd, options, locale);
  return format.format(date);
}

/**
 * The month and year as a label that stands alone (calendar heading / grid
 * name). Where CLDR titlecases a stand-alone month name the label starts with
 * a capital; `en` already capitalizes months, so this is a no-op there.
 */
export function plainDateFormatStandaloneMonthYear(
  pd: PlainDate,
  locale = 'en',
  calendar: NonNullable<Intl.DateTimeFormatOptions['calendar']> = 'gregory',
): string {
  const label = plainDateFormat(pd, {...DATE_FORMAT_MONTH_YEAR, calendar}, locale);
  try {
    const language = new Intl.Locale(locale).language;
    // The languages whose CLDR titlecase rules capitalise a stand-alone month.
    const capitalLanguages = new Set([
      'af',
      'ca',
      'cs',
      'da',
      'de',
      'el',
      'en',
      'es',
      'fi',
      'fr',
      'hu',
      'it',
      'nl',
      'no',
      'pl',
      'pt',
      'ro',
      'ru',
      'sr',
      'sv',
      'tr',
      'uk',
      'vi',
    ]);
    if (!capitalLanguages.has(language)) return label;
  } catch {
    return label;
  }
  const first = firstCharacter(label);
  return first.toLocaleUpperCase(locale) + label.slice(first.length);
}

/** The first character of a string, as a code point (surrogate-safe). */
export function firstCharacter(text: string): string {
  const iterator = text[Symbol.iterator]();
  const first = iterator.next();
  return first.done ? '' : first.value;
}

/** Character count by code point (官方 `characterCount`)。 */
export function characterCount(text: string): number {
  return Array.from(text).length;
}

const dayNumberFormats = new Map<string, Intl.NumberFormat>();

/**
 * A day of the month or a week number in the locale's own digits: `15` in
 * English, `۱۵` in Persian. Only the digits change; no grouping separator.
 */
export function plainDateFormatDayNumber(
  value: number,
  locale = 'en',
  numberingSystem?: string,
): string {
  const key = `${locale}|${numberingSystem ?? ''}`;
  let format = dayNumberFormats.get(key);
  if (format == null) {
    format = new Intl.NumberFormat(locale, {
      useGrouping: false,
      numberingSystem,
    });
    dayNumberFormats.set(key, format);
  }
  return format.format(value);
}

/**
 * The locale's name for the "week of year" date field, from CLDR through
 * `Intl.DisplayNames`. Falls back to the English CLDR value.
 */
export function plainDateWeekFieldName(locale = 'en'): string {
  try {
    const name = new Intl.DisplayNames(locale, {type: 'dateTimeField'}).of(
      'weekOfYear',
    );
    if (name != null && name !== '') return name;
  } catch {
    // Fall through to the English CLDR value.
  }
  return 'week';
}

/**
 * The platform's weekday names for a locale, Sunday first, in `Intl`'s
 * `short` width or `narrow` width. Returns `null` when the platform has no
 * data for the locale's language, so a caller uses its own fallback.
 */
export function plainDateWeekdayNames(
  locale: string,
  width: 'short' | 'narrow' = 'short',
): string[] | null {
  const options: Intl.DateTimeFormatOptions = {weekday: width};
  const resolved = dateTimeFormatFor(locale, {
    ...options,
    calendar: 'gregory',
  }).resolvedOptions().locale;
  try {
    if (new Intl.Locale(resolved).language !== new Intl.Locale(locale).language) {
      return null;
    }
  } catch {
    return null;
  }
  // January 4, 1970 was a Sunday.
  return Array.from({length: 7}, (_, day) =>
    plainDateFormat({year: 1970, month: 1, day: 4 + day}, options, locale),
  );
}

// 官方 Calendar/src/utils.ts 的别名再导出（index.ts 对外公开这三个名字）。
export const isSameDay = plainDateIsEqual;
export const isDateInRange = plainDateIsInRange;
export const getWeekNumber = plainDateGetWeekNumber;
