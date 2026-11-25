// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/calendarSystem.ts
// （官方依赖 Temporal；本移植用 i18n/calendarMath.ts 的纯 TS 实现替换 Temporal）

/**
 * @file calendarSystem.ts
 * @input 日历标识与 Gregorian PlainDate
 * @output 任意支持历法的月份定位、年月编号、月/年步进、按字段构造日期、
 *   可用性与标签/数字格式化
 * @position i18n 日历子系统的共享工具；被 useCalendarSystem、Calendar、
 *   DateInput/DateRangeInput/DateTimeInput 与公开日历 hooks 读取。
 *   Values stay Gregorian PlainDates.
 *
 * 与官方一致：16 种 ECMA-402 历法全部支持（官方要求运行时带支持这些历法的
 * Temporal；本运行时无 Temporal，故由 `calendarMath.ts` 自行实现换算）。
 */

import type {PlainDate} from './dateTypes';
import type {CalendarSystem} from './calendarTypes';
import {
  CALENDAR_SYSTEMS,
  isCalendarSystem,
  isGregorianAligned,
  isGregorianCalendar,
} from './calendarTypes';
import {
  calendarDateFromFields as engineDateFromFields,
  calendarDaysInMonth as engineDaysInMonth,
  calendarFieldsFromGregorian,
  calendarMonthsInYear as engineMonthsInYear,
  calendarMonthCodeOf,
  calendarOrdinalOfMonthCode,
} from './calendarMath';
import {
  DATE_FORMAT_MONTH_ONLY,
  dateTimeFormatAtCall,
  dateTimeFormatFor,
  getDaysInMonth,
  plainDateAddDays,
  plainDateAddMonths,
  plainDateFormatDayNumber,
  plainDateFormatStandaloneMonthYear,
  plainDateFormatToParts,
  plainDateFromDate,
  plainDateFromInstant,
  plainDateIsInRange,
} from './plainDate';

export {
  CALENDAR_SYSTEMS,
  isCalendarSystem,
  isGregorianAligned,
  isGregorianCalendar,
};
export type {CalendarSystem} from './calendarTypes';

/** The fields of a date written in a calendar (Temporal's input shape). */
export interface CalendarDateFields {
  readonly year?: number;
  readonly era?: string;
  readonly eraYear?: number;
  readonly monthCode?: string;
  readonly month?: number;
  readonly day: number;
}

// Temporal counts the years of these Gregorian-aligned calendars from another
// epoch: 2026 is 2569 in `buddhist` and 115 in `roc`.
const GREGORIAN_YEAR_OFFSETS: Partial<Record<CalendarSystem, number>> = {
  buddhist: 543,
  roc: -1911,
};

/**
 * Whether this runtime can show the calendar. This port implements all 16
 * ECMA-402 calendars without Temporal, so every known calendar is available.
 */
export function isCalendarSystemAvailable(calendar: CalendarSystem): boolean {
  return isCalendarSystem(calendar);
}

/** A month of a calendar, located by its first and last Gregorian days. */
export interface CalendarMonth {
  readonly start: PlainDate;
  readonly end: PlainDate;
  readonly length: number;
}

function makeMonth(start: PlainDate, length: number): CalendarMonth {
  return {start, end: plainDateAddDays(start, length - 1), length};
}

function gregorianMonth(year: number, month: number): CalendarMonth {
  return makeMonth({year, month, day: 1}, getDaysInMonth(year, month));
}

/** The Gregorian year that a calendar year numbers in a Gregorian-aligned calendar. */
function gregorianYearOf(calendar: CalendarSystem, year: number): number {
  return year - (GREGORIAN_YEAR_OFFSETS[calendar] ?? 0);
}

/** The calendar fields of a Gregorian date. */
function fieldsOf(calendar: CalendarSystem, pd: PlainDate) {
  return calendarFieldsFromGregorian(calendar, pd);
}

/** The day of the calendar month that a Gregorian date falls on. */
export function calendarDayOfMonth(
  calendar: CalendarSystem,
  pd: PlainDate,
): number {
  return isGregorianAligned(calendar) ? pd.day : fieldsOf(calendar, pd).day;
}

/** The calendar month that contains a Gregorian date. */
export function calendarMonthOf(
  calendar: CalendarSystem,
  pd: PlainDate,
): CalendarMonth {
  if (isGregorianAligned(calendar)) {
    return gregorianMonth(pd.year, pd.month);
  }
  const fields = fieldsOf(calendar, pd);
  const start =
    engineDateFromFields(
      calendar,
      {year: fields.year, monthCode: fields.monthCode, day: 1},
      'constrain',
    ) ?? pd;
  return makeMonth(start, fields.daysInMonth);
}

/**
 * A calendar month by its year and its position in that year, as
 * `Temporal.PlainDate` numbers them: month 13 exists in a Hebrew leap year.
 */
export interface CalendarYearMonth {
  readonly year: number;
  readonly month: number;
}

/** The year and month numbers of a calendar month. */
export function calendarYearMonthOf(
  calendar: CalendarSystem,
  month: CalendarMonth,
): CalendarYearMonth {
  if (isGregorianAligned(calendar)) {
    return {
      year: month.start.year + (GREGORIAN_YEAR_OFFSETS[calendar] ?? 0),
      month: month.start.month,
    };
  }
  const fields = fieldsOf(calendar, month.start);
  return {year: fields.year, month: fields.month};
}

/** The number of months in the calendar year that contains a date. */
export function calendarMonthsInYear(
  calendar: CalendarSystem,
  pd: PlainDate,
): number {
  return isGregorianAligned(calendar)
    ? 12
    : fieldsOf(calendar, pd).monthsInYear;
}

/** The number of months in a year of the calendar, by year number. */
export function calendarMonthsInCalendarYear(
  calendar: CalendarSystem,
  year: number,
): number {
  return isGregorianAligned(calendar)
    ? 12
    : engineMonthsInYear(calendar, year);
}

/**
 * The calendar month with these year and month numbers. A month past the end
 * of its year becomes the last month of that year, as Temporal constrains it.
 */
export function calendarMonthFromYearMonth(
  calendar: CalendarSystem,
  {year, month}: CalendarYearMonth,
): CalendarMonth {
  if (isGregorianAligned(calendar)) {
    const monthOfYear = Math.min(
      month,
      calendarMonthsInCalendarYear(calendar, year),
    );
    return gregorianMonth(gregorianYearOf(calendar, year), monthOfYear);
  }
  const monthOfYear = Math.max(
    1,
    Math.min(month, calendarMonthsInCalendarYear(calendar, year)),
  );
  const start =
    engineDateFromFields(
      calendar,
      {year, month: monthOfYear, day: 1},
      'constrain',
    ) ?? {year: 1970, month: 1, day: 1};
  return makeMonth(start, engineDaysInMonth(calendar, year, monthOfYear));
}

/** Adds `n` months to a year/month position in the calendar. */
function addMonthsToYearMonth(
  calendar: CalendarSystem,
  {year, month}: CalendarYearMonth,
  n: number,
): CalendarYearMonth {
  let targetYear = year;
  let targetMonth = month;
  let remaining = n;
  while (remaining > 0) {
    const monthsInYear = calendarMonthsInCalendarYear(calendar, targetYear);
    const left = monthsInYear - targetMonth;
    if (remaining <= left) {
      targetMonth += remaining;
      remaining = 0;
    } else {
      remaining -= left + 1;
      targetYear += 1;
      targetMonth = 1;
    }
  }
  while (remaining < 0) {
    if (targetMonth + remaining >= 1) {
      targetMonth += remaining;
      remaining = 0;
    } else {
      remaining += targetMonth;
      targetYear -= 1;
      targetMonth = calendarMonthsInCalendarYear(calendar, targetYear);
    }
  }
  return {year: targetYear, month: targetMonth};
}

/** The calendar month `n` months after `month`, or before it when negative. */
export function calendarAddMonths(
  calendar: CalendarSystem,
  month: CalendarMonth,
  n: number,
): CalendarMonth {
  if (n === 0) {
    return month;
  }
  if (isGregorianAligned(calendar)) {
    const {year, month: monthOfYear} = plainDateAddMonths(month.start, n);
    return gregorianMonth(year, monthOfYear);
  }
  const position = calendarYearMonthOf(calendar, month);
  return calendarMonthFromYearMonth(
    calendar,
    addMonthsToYearMonth(calendar, position, n),
  );
}

/**
 * Moves a date by `n` calendar months. It keeps the day of the month and
 * clamps it to the length of the target month.
 */
export function calendarShiftMonths(
  calendar: CalendarSystem,
  pd: PlainDate,
  n: number,
): PlainDate {
  if (isGregorianAligned(calendar)) {
    return plainDateAddMonths(pd, n);
  }
  const fields = fieldsOf(calendar, pd);
  const target = addMonthsToYearMonth(
    calendar,
    {year: fields.year, month: fields.month},
    n,
  );
  const daysInMonth = engineDaysInMonth(calendar, target.year, target.month);
  const day = Math.min(fields.day, daysInMonth);
  return (
    engineDateFromFields(
      calendar,
      {year: target.year, month: target.month, day},
      'constrain',
    ) ?? pd
  );
}

/**
 * Moves a date by `n` calendar years, to the same month of the target year.
 * It clamps the day of the month. A leap month that the target year does not
 * have becomes its common counterpart, because Temporal keeps the month code
 * and constrains it.
 */
export function calendarShiftYears(
  calendar: CalendarSystem,
  pd: PlainDate,
  n: number,
): PlainDate {
  if (isGregorianAligned(calendar)) {
    return plainDateAddMonths(pd, n * 12);
  }
  const fields = fieldsOf(calendar, pd);
  const targetYear = fields.year + n;
  const monthsInYear = engineMonthsInYear(calendar, targetYear);
  let code = fields.monthCode;
  if (calendarOrdinalOfMonthCode(calendar, targetYear, code) == null) {
    // The common counterpart: a leap month drops its `L` marker.
    const base = code.endsWith('L') ? code.slice(0, -1) : code;
    code =
      calendarOrdinalOfMonthCode(calendar, targetYear, base) != null
        ? base
        : calendarMonthCodeOf(
            calendar,
            targetYear,
            Math.min(fields.month, monthsInYear),
          ) ?? code;
  }
  const ordinal =
    calendarOrdinalOfMonthCode(calendar, targetYear, code) ??
    Math.min(fields.month, monthsInYear);
  const daysInMonth = engineDaysInMonth(calendar, targetYear, ordinal);
  const day = Math.min(fields.day, daysInMonth);
  return (
    engineDateFromFields(
      calendar,
      {year: targetYear, month: ordinal, day},
      'constrain',
    ) ?? pd
  );
}

/** Whether a Gregorian date falls inside a calendar month. */
export function isInCalendarMonth(
  pd: PlainDate,
  month: CalendarMonth,
): boolean {
  return plainDateIsInRange(pd, [month.start, month.end]);
}

/**
 * The day that names a calendar month: its middle day. In the Japanese
 * calendar an era can start inside a month, and most days of that month then
 * belong to the era of its middle day.
 */
export function calendarMonthLabelDay(month: CalendarMonth): PlainDate {
  return plainDateAddDays(month.start, Math.floor(month.length / 2));
}

// Intl has no month names for `iso8601`. Labels use `gregory`, which has the
// same months and days.
function labelCalendar(calendar: CalendarSystem): CalendarSystem {
  return calendar === 'iso8601' ? 'gregory' : calendar;
}

function formatToParts(
  calendar: CalendarSystem,
  pd: PlainDate,
  options: Intl.DateTimeFormatOptions,
  locale: string,
): Intl.DateTimeFormatPart[] {
  return plainDateFormatToParts(pd, {...options, calendar}, locale);
}

const MONTH_PART_TYPES: ReadonlySet<string> = new Set([
  'era',
  'year',
  'relatedYear',
  'yearName',
  'month',
]);

function monthPartsKey(parts: Intl.DateTimeFormatPart[]): string {
  return parts
    .filter(part => MONTH_PART_TYPES.has(part.type))
    .map(part => part.value)
    .join('|');
}

/**
 * Formats a Gregorian date in the calendar, such as "Friday, Aban 8, 1405 AP".
 * The label always names the month and day that the grid shows. Intl and this
 * port can disagree on where a month of the Chinese or Dangi calendar starts;
 * the label then takes its month and year from the middle of the engine's
 * month, and its day from the engine.
 */
export function formatCalendarDate(
  calendar: CalendarSystem,
  pd: PlainDate,
  options: Intl.DateTimeFormatOptions,
  locale: string,
  labelOptions?: {readonly relatedYear?: boolean},
): string {
  return joinParts(
    formatCalendarDateToParts(calendar, pd, options, locale, labelOptions),
  );
}

/** The parts of `formatCalendarDate`'s label. */
export function formatCalendarDateToParts(
  calendar: CalendarSystem,
  pd: PlainDate,
  options: Intl.DateTimeFormatOptions,
  locale: string,
  {relatedYear = false}: {readonly relatedYear?: boolean} = {},
): Intl.DateTimeFormatPart[] {
  const parts = formatToParts(labelCalendar(calendar), pd, options, locale);
  const fixed = withEngineDay(calendar, pd, parts, options, locale);
  return relatedYear
    ? withRelatedYear(calendar, pd, fixed, options, locale)
    : fixed;
}

function withRelatedYear(
  calendar: CalendarSystem,
  pd: PlainDate,
  parts: Intl.DateTimeFormatPart[],
  options: Intl.DateTimeFormatOptions,
  locale: string,
): Intl.DateTimeFormatPart[] {
  if (
    (calendar !== 'chinese' && calendar !== 'dangi') ||
    !isCalendarSystemAvailable(calendar) ||
    parts.some(part => (part.type as string) === 'relatedYear')
  ) {
    return parts;
  }
  const {numberingSystem} = dateTimeFormatFor(locale, {
    ...options,
    calendar,
    timeZone: 'UTC',
  }).resolvedOptions();
  const {year} = fieldsOf(calendar, pd);
  const value = plainDateFormatDayNumber(year, locale, numberingSystem);
  return parts.map(part =>
    /^year(Name)?$/.test(part.type) ? {...part, value} : part,
  );
}

// Returns `parts` itself where Intl already names the engine's month and day.
function withEngineDay(
  calendar: CalendarSystem,
  pd: PlainDate,
  parts: Intl.DateTimeFormatPart[],
  options: Intl.DateTimeFormatOptions,
  locale: string,
): Intl.DateTimeFormatPart[] {
  if (isGregorianAligned(calendar) || !isCalendarSystemAvailable(calendar)) {
    return parts;
  }
  const date = fieldsOf(calendar, pd);
  const middle = plainDateAddDays(
    pd,
    Math.floor(date.daysInMonth / 2) - (date.day - 1),
  );
  const middleParts = formatToParts(calendar, middle, options, locale);
  const intlDay = formatToParts(
    calendar,
    pd,
    {day: 'numeric'},
    'en-u-nu-latn',
  ).find(part => part.type === 'day')?.value;
  if (
    Number(intlDay) === date.day &&
    monthPartsKey(parts) === monthPartsKey(middleParts)
  ) {
    return parts;
  }
  const {numberingSystem} = dateTimeFormatFor(locale, {
    ...options,
    calendar,
    timeZone: 'UTC',
  }).resolvedOptions();
  const middleValues = new Map(
    middleParts.map(part => [part.type, part.value]),
  );
  return parts.map(part =>
    part.type === 'day'
      ? {
          ...part,
          value: plainDateFormatDayNumber(date.day, locale, numberingSystem),
        }
      : MONTH_PART_TYPES.has(part.type)
        ? {...part, value: middleValues.get(part.type) ?? part.value}
        : part,
  );
}

/**
 * Formats an instant as `formatCalendarDate` formats the day it falls on in
 * `timeZone`, the host's zone when omitted.
 */
export function formatCalendarInstant(
  calendar: CalendarSystem,
  instant: Date,
  options: Intl.DateTimeFormatOptions,
  locale: string,
  timeZone?: string,
): string {
  return instantLabel(calendar, instant, options, locale, timeZone).text;
}

/**
 * Formats the range between two instants. Intl writes the fields that both
 * ends share once. Where Intl names another month or day than the engine at
 * either end, the range writes each end in full.
 */
export function formatCalendarInstantRange(
  calendar: CalendarSystem,
  start: Date,
  end: Date,
  options: Intl.DateTimeFormatOptions,
  locale: string,
  timeZone?: string,
): string {
  const ends = [start, end].map(instant =>
    instantLabel(calendar, instant, options, locale, timeZone),
  );
  const {format} = ends[0]!;
  if (ends.every(({isIntl}) => isIntl)) {
    return format.formatRange(start, end);
  }
  const far = new Date(start.getTime() + 400 * 86_400_000);
  const both = format.formatRange(start, far);
  const [from, to] = [format.format(start), format.format(far)];
  const separator =
    both.startsWith(from) && both.endsWith(to)
      ? both.slice(from.length, both.length - to.length)
      : ' – ';
  const [first, last] = ends.map(({text}) => text);
  return first === last ? first! : `${first}${separator}${last}`;
}

function instantLabel(
  calendar: CalendarSystem,
  instant: Date,
  options: Intl.DateTimeFormatOptions,
  locale: string,
  timeZone: string | undefined,
) {
  const format = dateTimeFormatAtCall(locale, {
    ...options,
    ...(timeZone === undefined ? {} : {timeZone}),
    calendar: labelCalendar(calendar),
  });
  const parts = format.formatToParts(instant);
  const day =
    timeZone === undefined
      ? plainDateFromDate(instant)
      : plainDateFromInstant(instant.getTime(), timeZone);
  const fixed = withEngineDay(calendar, day, parts, options, locale);
  const isIntl = fixed === parts;
  return {
    format,
    isIntl,
    text: isIntl ? format.format(instant) : joinParts(fixed),
  };
}

function joinParts(parts: Intl.DateTimeFormatPart[]): string {
  return parts.map(part => part.value).join('');
}

/** The Gregorian date for calendar fields, or null when it is not valid. */
export function calendarDateFromFields(
  calendar: CalendarSystem,
  fields: CalendarDateFields,
): PlainDate | null {
  return engineDateFromFields(calendar, fields, 'reject');
}

/** The number of calendar months from the month `from` to the month `to`. */
export function calendarMonthsBetween(
  calendar: CalendarSystem,
  from: CalendarMonth,
  to: CalendarMonth,
): number {
  if (isGregorianAligned(calendar)) {
    return (
      (to.start.year - from.start.year) * 12 +
      (to.start.month - from.start.month)
    );
  }
  const fromPosition = calendarYearMonthOf(calendar, from);
  const toPosition = calendarYearMonthOf(calendar, to);
  return (
    monthsBeforeYear(calendar, toPosition.year) +
    toPosition.month -
    (monthsBeforeYear(calendar, fromPosition.year) + fromPosition.month)
  );
}

/** The number of calendar months before a calendar year begins. */
function monthsBeforeYear(calendar: CalendarSystem, year: number): number {
  if (isGregorianAligned(calendar)) {
    return 0;
  }
  let total = 0;
  // Hebrew repeats a 19-year, 235-month cycle; count whole cycles first.
  if (calendar === 'hebrew') {
    const cycles = Math.floor((year - 1) / 19);
    total += cycles * 235;
    for (let cursor = cycles * 19 + 1; cursor < year; cursor += 1) {
      total += engineMonthsInYear(calendar, cursor);
    }
    return total;
  }
  for (let cursor = 1; cursor < year; cursor += 1) {
    total += engineMonthsInYear(calendar, cursor);
  }
  return total;
}

/** The calendar month at a position in a year of the calendar. */
export function calendarMonthOfYear(
  calendar: CalendarSystem,
  year: number,
  month: number,
): CalendarMonth {
  return isGregorianAligned(calendar)
    ? gregorianMonth(year, month)
    : calendarMonthFromYearMonth(calendar, {year, month});
}

/**
 * The name of a calendar month, such as "Adar I". It formats the middle day of
 * the month, for the reason {@link formatCalendarMonthLabel} gives.
 */
export function formatCalendarMonthName(
  calendar: CalendarSystem,
  month: CalendarMonth,
  locale: string,
): string {
  return formatCalendarDate(
    calendar,
    plainDateAddDays(month.start, Math.floor(month.length / 2)),
    DATE_FORMAT_MONTH_ONLY,
    locale,
  );
}

/**
 * The stand-alone month and year label of a calendar month, such as
 * "Aban 1405 AP", named by `calendarMonthLabelDay`. When `day` is given and the
 * month spans an era change, it formats that day instead, clamped to the
 * month.
 */
export function formatCalendarMonthLabel(
  calendar: CalendarSystem,
  month: CalendarMonth,
  locale: string,
  day?: number,
): string {
  const labelDay =
    day != null && calendarMonthSpansEras(calendar, month, locale)
      ? plainDateAddDays(
          month.start,
          Math.min(Math.max(day, 1), month.length) - 1,
        )
      : calendarMonthLabelDay(month);
  return plainDateFormatStandaloneMonthYear(
    labelDay,
    locale,
    labelCalendar(calendar),
  );
}

/** Whether the first and last days of a calendar month fall in different eras. */
function calendarMonthSpansEras(
  calendar: CalendarSystem,
  month: CalendarMonth,
  locale: string,
): boolean {
  return (
    !isGregorianCalendar(calendar) &&
    eraYearAt(calendar, month.start, locale).era !==
      eraYearAt(calendar, month.end, locale).era
  );
}

const YEAR_PART_TYPES: ReadonlySet<string> = new Set([
  'era',
  'year',
  'relatedYear',
]);

/** The era and year parts of a date, as the locale writes them in a long date. */
function eraYearAt(
  calendar: CalendarSystem,
  pd: PlainDate,
  locale: string,
): {readonly era: string | undefined; readonly label: string | null} {
  const parts = formatToParts(
    calendar,
    pd,
    {era: 'short', year: 'numeric', month: 'long', day: 'numeric'},
    locale,
  );
  const era = parts.find(part => part.type === 'era')?.value;
  const first = parts.findIndex(part => YEAR_PART_TYPES.has(part.type));
  if (first === -1) {
    return {era, label: null};
  }
  let last = first;
  parts.forEach((part, index) => {
    if (YEAR_PART_TYPES.has(part.type)) {
      last = index;
    }
  });
  const label = parts
    .slice(first, last + 1)
    .filter(part => YEAR_PART_TYPES.has(part.type) || part.type === 'literal')
    .map(part => part.value)
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
  return {era, label};
}

/**
 * Whether the first and last days of a year of the calendar fall in different
 * eras, as the Japanese year 2019 does (Heisei, then Reiwa).
 */
export function calendarYearSpansEras(
  calendar: CalendarSystem,
  year: number,
  locale: string,
): boolean {
  if (isGregorianCalendar(calendar)) {
    return false;
  }
  const months = calendarMonthsInCalendarYear(calendar, year);
  const start = eraYearAt(
    calendar,
    calendarMonthOfYear(calendar, year, 1).start,
    locale,
  );
  const end = eraYearAt(
    calendar,
    calendarMonthOfYear(calendar, year, months).end,
    locale,
  );
  return start.era !== end.era && start.label != null && end.label != null;
}

/**
 * The label of a year of the calendar, with its era where the locale writes
 * one in a date, such as "令和8" in `ja-JP` or "1405 AP" in English.
 */
export function formatCalendarYearLabel(
  calendar: CalendarSystem,
  year: number,
  locale: string,
  at?: {readonly month: number; readonly day: number},
): string {
  if (isGregorianCalendar(calendar)) {
    return String(year);
  }
  const months = calendarMonthsInCalendarYear(calendar, year);
  if (at != null && calendarYearSpansEras(calendar, year, locale)) {
    const month = calendarMonthOfYear(
      calendar,
      year,
      Math.min(Math.max(at.month, 1), months),
    );
    const day = Math.min(Math.max(at.day, 1), month.length);
    return (
      eraYearAt(calendar, plainDateAddDays(month.start, day - 1), locale)
        .label ?? String(year)
    );
  }
  const middle = eraYearAt(
    calendar,
    calendarMonthOfYear(calendar, year, Math.floor(months / 2) + 1).start,
    locale,
  );
  return middle.label ?? String(year);
}
