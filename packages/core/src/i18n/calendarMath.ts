// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植/实现自 @astryxdesign/core@0.7.17（官方依赖 Temporal；本运行时无 Temporal）

/**
 * @file calendarMath.ts
 * @input Gregorian PlainDate、某历法的年/月/日字段
 * @output 16 种历法的 Gregorian ISO ↔ 历法年月日双向转换、月份长度/年长度、
 *   monthCode、按字段构造日期（reject/constrain 语义）
 * @position i18n 日历子系统的纯 TS 引擎；被 `calendarSystem.ts`（官方
 *   `utils/calendarSystem.ts` 的等价物）调用，不直接暴露给组件。
 *
 * 算法来源（逐历法）：
 * - gregory / iso8601：标准公历 ↔ JDN（Meeus，整数 JDN，1970-01-01 = 2440588）。
 * - buddhist（BE）/ roc（民国）/ japanese：月份与日 = Gregorian，仅年号偏移；
 *   japanese 的年纪元由固定年号起始日（明治/大正/昭和/平成/令和）推导。
 * - persian：ICU4C `persncal.cpp` 的 33 年周期 + leap-correction 表
 *   （1502 起把个别闰年移到下一年）；epoch 1948320。
 * - hebrew：经典算术希伯来历（molad + 4 条 dehiyyot，与 ICU4C
 *   `hebrwcal.cpp` 的 `startOfYear` 同一算法）；年长 353/354/355（+30 闰月）。
 * - coptic / ethiopic / ethioaa：13 月历（12×30 + 5/6），ICU4C `cecal.cpp`
 *   的 4 年周期与 epoch（coptic 1824665，ethiopic 1723856；ethioaa = +5500）。
 * - indian：Saka 历（Chaitra 1 = 3/22，闰年 3/21；2–6 月 31 天、7–12 月 30 天），
 *   ICU4C `indiancal.cpp` 同一算法。
 * - islamic-civil / islamic-tbla：30 年周期表格历（星期五/星期四 epoch
 *   1948440 / 1948439）。
 * - islamic-umalqura：ICU4C `islamcal.cpp` 的 1300–1600 AH 月长表 + 年首
 *   线性估计修正；表外回退 tabular（与 ICU 同）。
 * - chinese / dangi：1900 前后由 ICU 的 chinese/dangi 历法（经 Intl）导出的
 *   1700–2300「相关年」月长表（`calendarData.lunar.ts`）；表外按 Intl
 *   实时探测回退。纯数据，无运行时依赖。
 */

import type {PlainDate} from './dateTypes';
import type {CalendarSystem} from './calendarTypes';
import {isGregorianAligned} from './calendarTypes';
import {
  CHINESE_ANCHOR_JDN,
  CHINESE_ANCHOR_YEAR,
  CHINESE_YEARS,
  DANGI_ANCHOR_JDN,
  DANGI_ANCHOR_YEAR,
  DANGI_YEARS,
} from './calendarData.lunar';
import {
  UMALQURA_MONTH_LENGTHS,
  UMALQURA_YEAR_START_FIXES,
} from './calendarData.umalqura';

/** Overflow behavior for calendar fields, as `Temporal.PlainDate.from`. */
export type CalendarOverflow = 'reject' | 'constrain';

/** The fields of a date written in a calendar (Temporal's input shape). */
export interface CalendarDateFields {
  readonly year?: number;
  readonly era?: string;
  readonly eraYear?: number;
  readonly monthCode?: string;
  readonly month?: number;
  readonly day: number;
}

/** A calendar date read from a Gregorian date. */
export interface CalendarFields {
  readonly year: number;
  /** The month's position in its year (1-based); 13 in a Hebrew leap year. */
  readonly month: number;
  readonly day: number;
  /** The stable month code, such as `M05L` for a Hebrew leap Adar. */
  readonly monthCode: string;
  readonly daysInMonth: number;
  readonly monthsInYear: number;
  readonly era?: string;
  readonly eraYear?: number;
}

const MS_PER_DAY = 86_400_000;

// =============================================================================
// Gregorian ↔ Julian Day Number
// =============================================================================

export function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** The integer JDN of a Gregorian date (1970-01-01 = 2440588). */
export function gregorianToJDN(
  year: number,
  month: number,
  day: number,
): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/** The Gregorian date of a JDN. */
export function jdnToGregorian(jdn: number): PlainDate {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return {year, month, day};
}

function floorDiv(a: number, b: number): number {
  return Math.floor(a / b);
}

// =============================================================================
// Gregorian-aligned calendars
// =============================================================================

// Temporal counts the years of these Gregorian-aligned calendars from another
// epoch: 2026 is 2569 in `buddhist` and 115 in `roc`.
const GREGORIAN_YEAR_OFFSETS: Partial<Record<CalendarSystem, number>> = {
  buddhist: 543,
  roc: -1911,
};

/** Japanese era starts (first Gregorian day of era year 1), with the CE base. */
const JAPANESE_ERAS: ReadonlyArray<{
  readonly code: string;
  readonly year: number;
  readonly month: number;
  readonly day: number;
}> = [
  {code: 'meiji', year: 1868, month: 9, day: 8},
  {code: 'taisho', year: 1912, month: 7, day: 30},
  {code: 'showa', year: 1926, month: 12, day: 25},
  {code: 'heisei', year: 1989, month: 1, day: 8},
  {code: 'reiwa', year: 2019, month: 5, day: 1},
];

function japaneseEraOf(pd: PlainDate): string {
  const jdn = gregorianToJDN(pd.year, pd.month, pd.day);
  let code = 'ce';
  for (const era of JAPANESE_ERAS) {
    if (jdn >= gregorianToJDN(era.year, era.month, era.day)) {
      code = era.code;
    }
  }
  return code;
}

function japaneseEraBase(era: string): number | null {
  if (era === 'ce') {
    return 0;
  }
  const found = JAPANESE_ERAS.find(candidate => candidate.code === era);
  return found == null ? null : found.year - 1;
}

function alignedFields(
  calendar: CalendarSystem,
  pd: PlainDate,
): CalendarFields {
  const year = pd.year + (GREGORIAN_YEAR_OFFSETS[calendar] ?? 0);
  const daysInMonth = gregorianDaysInMonth(pd.year, pd.month);
  const base = {
    year,
    month: pd.month,
    day: pd.day,
    monthCode: monthCode(pd.month),
    daysInMonth,
    monthsInYear: 12,
  };
  if (calendar !== 'japanese') {
    return base;
  }
  const era = japaneseEraOf(pd);
  const baseYear = japaneseEraBase(era) ?? 0;
  const eraYear = era === 'ce' ? pd.year : pd.year - baseYear;
  return era === 'ce' ? base : {...base, era, eraYear};
}

function alignedFromFields(
  calendar: CalendarSystem,
  fields: CalendarDateFields,
  overflow: CalendarOverflow,
): PlainDate | null {
  let gregorianYear: number;
  if (calendar === 'japanese' && fields.era != null) {
    const base = japaneseEraBase(fields.era);
    const eraYear = fields.eraYear ?? fields.year;
    if (base == null || eraYear == null) {
      return null;
    }
    gregorianYear = base + eraYear;
  } else {
    const year = fields.year;
    if (year == null) {
      return null;
    }
    gregorianYear = year - (GREGORIAN_YEAR_OFFSETS[calendar] ?? 0);
  }
  const resolved = resolveGregorianFields(
    gregorianYear,
    fields.month,
    fields.monthCode,
    fields.day,
    overflow,
  );
  if (resolved == null) {
    return null;
  }
  if (calendar === 'japanese' && fields.era != null) {
    // An era year past the era's last day is not in that era.
    if (japaneseEraOf(resolved) !== fields.era) {
      return null;
    }
  }
  return resolved;
}

function resolveGregorianFields(
  year: number,
  month: number | undefined,
  code: string | undefined,
  day: number,
  overflow: CalendarOverflow,
): PlainDate | null {
  let monthNumber = month ?? codeOrdinal(code ?? '');
  if (monthNumber == null) {
    return null;
  }
  if (monthNumber < 1 || monthNumber > 12) {
    if (overflow === 'reject' || monthNumber < 1) {
      return null;
    }
    monthNumber = 12;
  }
  if (code != null && code.endsWith('L')) {
    return null;
  }
  const daysInMonth = gregorianDaysInMonth(year, monthNumber);
  if (day < 1 || (!overflow && day > daysInMonth)) {
    return null;
  }
  const resolvedDay = overflow === 'constrain' ? Math.min(day, daysInMonth) : day;
  if (resolvedDay < 1) {
    return null;
  }
  return {year, month: monthNumber, day: resolvedDay};
}

function gregorianDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isGregorianLeapYear(year) ? 29 : 28;
  }
  return [0, 31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month] ?? 0;
}

function monthCode(ordinal: number): string {
  return `M${String(ordinal).padStart(2, '0')}`;
}

function codeOrdinal(code: string): number | null {
  const match = /^M(\d{2})(L?)$/.exec(code);
  if (match == null) {
    return null;
  }
  const value = Number(match[1]);
  return value >= 1 ? value : null;
}

// =============================================================================
// Persian (ICU persncal.cpp)
// =============================================================================

const PERSIAN_EPOCH = 1948320;

/**
 * Persian years whose leap day moves to the next year, from ICU4C's
 * `persncal.cpp` leap-correction table (years 1502 AP onward).
 */
const PERSIAN_LEAP_CORRECTIONS: ReadonlySet<number> = new Set([
  1502, 1601, 1634, 1667, 1700, 1733, 1766, 1799, 1832, 1865, 1898, 1931,
  1964, 1997, 2030, 2059, 2063, 2096, 2129, 2158, 2162, 2191, 2195, 2224,
  2228, 2257, 2261, 2290, 2294, 2323, 2327, 2356, 2360, 2389, 2393, 2422,
  2426, 2455, 2459, 2488, 2492, 2521, 2525, 2554, 2558, 2587, 2591, 2620,
  2624, 2653, 2657, 2686, 2690, 2719, 2723, 2748, 2752, 2756, 2781, 2785,
  2789, 2818, 2822, 2847, 2851, 2855, 2880, 2884, 2888, 2913, 2917, 2921,
  2946, 2950, 2954, 2979, 2983, 2987,
]);

const PERSIAN_MIN_CORRECTION = 1502;

export function isPersianLeapYear(year: number): boolean {
  if (
    year >= PERSIAN_MIN_CORRECTION &&
    PERSIAN_LEAP_CORRECTIONS.has(year)
  ) {
    return false;
  }
  if (
    year > PERSIAN_MIN_CORRECTION &&
    PERSIAN_LEAP_CORRECTIONS.has(year - 1)
  ) {
    return true;
  }
  const value = year * 25 + 11;
  return Math.abs(value % 33) < 8;
}

function persianFirstJulianOfYear(year: number): number {
  let days = 365 * (year - 1) + floorDiv(8 * year + 21, 33);
  if (
    year > PERSIAN_MIN_CORRECTION &&
    PERSIAN_LEAP_CORRECTIONS.has(year - 1)
  ) {
    days -= 1;
  }
  return days;
}

const PERSIAN_DAYS_BEFORE_MONTH: ReadonlyArray<number> = [
  0, 31, 62, 93, 124, 155, 186, 216, 246, 276, 306, 336,
];

function persianDaysInMonth(year: number, month: number): number {
  if (month <= 6) {
    return 31;
  }
  if (month <= 11) {
    return 30;
  }
  return isPersianLeapYear(year) ? 30 : 29;
}

function persianToJDN(year: number, month: number, day: number): number {
  return (
    PERSIAN_EPOCH +
    persianFirstJulianOfYear(year) +
    (PERSIAN_DAYS_BEFORE_MONTH[month - 1] ?? 0) +
    day -
    1
  );
}

function jdnToPersian(jdn: number): {year: number; month: number; day: number} {
  const days = jdn - PERSIAN_EPOCH;
  let year = Math.max(1, floorDiv(days, 365) + 1);
  // The estimate can overshoot or undershoot by a year.
  while (persianToJDN(year, 1, 1) > jdn) {
    year -= 1;
  }
  while (persianFirstJulianOfYear(year + 1) + PERSIAN_EPOCH <= jdn) {
    year += 1;
  }
  const dayOfYear = jdn - persianToJDN(year, 1, 1);
  let month = 1;
  while (month < 12 && dayOfYear >= persianToJDN(year, month + 1, 1) - persianToJDN(year, 1, 1)) {
    month += 1;
  }
  const monthStart = persianToJDN(year, month, 1);
  return {year, month, day: jdn - monthStart + 1};
}

// =============================================================================
// Hebrew (ICU hebrwcal.cpp)
// =============================================================================

const HEBREW_HOUR_PARTS = 1080;
const HEBREW_DAY_PARTS = 24 * HEBREW_HOUR_PARTS;
const HEBREW_MONTH_FRACT = 12 * HEBREW_HOUR_PARTS + 793;
const HEBREW_MONTH_DAYS = 29;
const HEBREW_BAHARAD = 11 * HEBREW_HOUR_PARTS + 204;
const HEBREW_JD_EPOCH = 347998;

/** Sum of the twelve common-month lengths, indexed by year type. */
// Tishri 30, Heshvan 29/30, Kislev 30/29, Tevet 29, Shevat 30,
// Adar 29, Nisan 30, Iyar 29, Sivan 30, Tammuz 29, Av 30, Elul 29.
const HEBREW_COMMON_MONTH_LENGTHS: ReadonlyArray<ReadonlyArray<number>> = [
  // deficient (353)
  [30, 29, 29, 29, 30, 29, 30, 29, 30, 29, 30, 29],
  // normal (354)
  [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29],
  // complete (355)
  [30, 30, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29],
];

export function isHebrewLeapYear(year: number): boolean {
  const rem = ((year * 12 + 17) % 19 + 19) % 19;
  return rem >= 12;
}

const hebrewStartCache = new Map<number, number>();

/** Days from the Hebrew epoch to 1 Tishri of `year`, as ICU computes it. */
function hebrewStartOfYear(year: number): number {
  const cached = hebrewStartCache.get(year);
  if (cached != null) {
    return cached;
  }
  const months = floorDiv(235 * year - 234, 19);
  let frac = months * HEBREW_MONTH_FRACT + HEBREW_BAHARAD;
  const fracDiv = floorDiv(frac, HEBREW_DAY_PARTS);
  let day = months * HEBREW_MONTH_DAYS + fracDiv;
  frac -= fracDiv * HEBREW_DAY_PARTS;
  let weekday = ((day % 7) + 7) % 7;
  if (weekday === 2 || weekday === 4 || weekday === 6) {
    day += 1;
    weekday = ((day % 7) + 7) % 7;
  } else if (
    weekday === 1 &&
    frac >= 15 * HEBREW_HOUR_PARTS + 204 &&
    !isHebrewLeapYear(year)
  ) {
    day += 2;
  } else if (
    weekday === 0 &&
    frac >= 21 * HEBREW_HOUR_PARTS + 589 &&
    isHebrewLeapYear(year - 1)
  ) {
    day += 1;
  }
  hebrewStartCache.set(year, day);
  return day;
}

function hebrewYearType(year: number): 0 | 1 | 2 {
  let length = hebrewStartOfYear(year + 1) - hebrewStartOfYear(year);
  if (length > 380) {
    length -= 30;
  }
  if (length === 353) {
    return 0;
  }
  if (length === 355) {
    return 2;
  }
  return 1;
}

function hebrewMonthsInYear(year: number): number {
  return isHebrewLeapYear(year) ? 13 : 12;
}

/** Month lengths in ordinal order for one Hebrew year. */
function hebrewMonthLengths(year: number): number[] {
  const type = hebrewYearType(year);
  const common = HEBREW_COMMON_MONTH_LENGTHS[type]!;
  if (!isHebrewLeapYear(year)) {
    return [...common];
  }
  // Adar I (30 days) is inserted after Shevat; Adar II keeps Adar's 29 days.
  return [
    common[0]!,
    common[1]!,
    common[2]!,
    common[3]!,
    common[4]!,
    30,
    ...common.slice(5),
  ];
}

function hebrewMonthCode(year: number, ordinal: number): string {
  if (!isHebrewLeapYear(year)) {
    return monthCode(ordinal);
  }
  if (ordinal <= 5) {
    return monthCode(ordinal);
  }
  if (ordinal === 6) {
    return 'M05L';
  }
  if (ordinal === 7) {
    return 'M06';
  }
  return monthCode(ordinal - 1);
}

function hebrewOrdinalOfCode(year: number, code: string): number | null {
  if (code === 'M05L') {
    return isHebrewLeapYear(year) ? 6 : null;
  }
  const value = codeOrdinal(code);
  if (value == null) {
    return null;
  }
  if (!isHebrewLeapYear(year)) {
    return value <= 12 ? value : null;
  }
  // M01–M05 keep their position; M06 becomes Adar II at position 7 and the
  // rest shift one later.
  if (value <= 5) {
    return value;
  }
  if (value === 6) {
    return 7;
  }
  return value <= 12 ? value + 1 : null;
}

function hebrewToJDN(year: number, ordinal: number, day: number): number {
  const lengths = hebrewMonthLengths(year);
  let days = 0;
  for (let index = 0; index < ordinal - 1; index += 1) {
    days += lengths[index]!;
  }
  return HEBREW_JD_EPOCH + hebrewStartOfYear(year) + days + day - 1;
}

function jdnToHebrew(jdn: number): {
  year: number;
  month: number;
  day: number;
  monthCode: string;
} {
  const days = jdn - HEBREW_JD_EPOCH;
  let year = Math.max(1, floorDiv(days * 98496, 35975351) + 1);
  while (hebrewStartOfYear(year) > days) {
    year -= 1;
  }
  while (hebrewStartOfYear(year + 1) <= days) {
    year += 1;
  }
  const dayOfYear = days - hebrewStartOfYear(year);
  const lengths = hebrewMonthLengths(year);
  let remaining = dayOfYear;
  let ordinal = 1;
  while (ordinal <= lengths.length && remaining >= lengths[ordinal - 1]!) {
    remaining -= lengths[ordinal - 1]!;
    ordinal += 1;
  }
  return {
    year,
    month: ordinal,
    day: remaining + 1,
    monthCode: hebrewMonthCode(year, ordinal),
  };
}

// =============================================================================
// Coptic / Ethiopic (ICU cecal.cpp)
// =============================================================================

const COPTIC_JD_EPOCH_OFFSET = 1824665;
const ETHIOPIC_JD_EPOCH_OFFSET = 1723856;
/** Ethiopic Amete Alem counts from 5500 years before Amete Mihret. */
const ETHIOAA_YEAR_OFFSET = 5500;

function ceToJDN(epochOffset: number, year: number, month: number, day: number): number {
  return (
    epochOffset +
    365 * year +
    floorDiv(year, 4) +
    30 * (month - 1) +
    day -
    1
  );
}

function jdnToCE(
  jdn: number,
  epochOffset: number,
): {year: number; month: number; day: number} {
  const days = jdn - epochOffset;
  const cycle = floorDiv(days, 1461);
  const remainder = days - cycle * 1461;
  const year = 4 * cycle + (floorDiv(remainder, 365) - floorDiv(remainder, 1460));
  const dayOfYear = remainder === 1460 ? 365 : remainder % 365;
  return {
    year,
    month: floorDiv(dayOfYear, 30) + 1,
    day: (dayOfYear % 30) + 1,
  };
}

function ceMonthsInYear(): number {
  return 13;
}

function ceDaysInMonth(year: number, month: number): number {
  if (month < 13) {
    return 30;
  }
  // The 6th epagomenal day comes at the end of the year before a leap year.
  return ((year % 4) + 4) % 4 === 3 ? 6 : 5;
}

function ceToJDNForCalendar(
  calendar: CalendarSystem,
  year: number,
  month: number,
  day: number,
): number {
  return calendar === 'coptic'
    ? ceToJDN(COPTIC_JD_EPOCH_OFFSET, year, month, day)
    : ceToJDN(ETHIOPIC_JD_EPOCH_OFFSET, year, month, day);
}

function jdnToCEForCalendar(
  calendar: CalendarSystem,
  jdn: number,
): {year: number; month: number; day: number} {
  return calendar === 'coptic'
    ? jdnToCE(jdn, COPTIC_JD_EPOCH_OFFSET)
    : jdnToCE(jdn, ETHIOPIC_JD_EPOCH_OFFSET);
}

// =============================================================================
// Indian (Saka; ICU indiancal.cpp)
// =============================================================================

const INDIAN_ERA_START = 78;
const INDIAN_YEAR_START = 80;

function indianDaysInMonth(year: number, month: number): number {
  const gregorianYear = year + INDIAN_ERA_START;
  if (month === 1) {
    return isGregorianLeapYear(gregorianYear) ? 31 : 30;
  }
  return month <= 6 ? 31 : 30;
}

function indianToJDN(year: number, month: number, day: number): number {
  const gregorianYear = year + INDIAN_ERA_START;
  const leapMonth = isGregorianLeapYear(gregorianYear) ? 31 : 30;
  const start = gregorianToJDN(
    gregorianYear,
    3,
    isGregorianLeapYear(gregorianYear) ? 21 : 22,
  );
  if (month === 1) {
    return start + day - 1;
  }
  let offset = leapMonth + Math.min(month - 2, 5) * 31;
  if (month >= 8) {
    offset += (month - 7) * 30;
  }
  return start + offset + day - 1;
}

function jdnToIndian(jdn: number): {year: number; month: number; day: number} {
  const gregorian = jdnToGregorian(jdn);
  let year = gregorian.year - INDIAN_ERA_START;
  let dayOfYear =
    jdn - gregorianToJDN(gregorian.year, 1, 1);
  let leapMonth: number;
  if (dayOfYear < INDIAN_YEAR_START) {
    year -= 1;
    leapMonth = isGregorianLeapYear(gregorian.year - 1) ? 31 : 30;
    dayOfYear += leapMonth + 31 * 5 + 30 * 3 + 10;
  } else {
    leapMonth = isGregorianLeapYear(gregorian.year) ? 31 : 30;
    dayOfYear -= INDIAN_YEAR_START;
  }
  if (dayOfYear < leapMonth) {
    return {year, month: 1, day: dayOfYear + 1};
  }
  const monthDay = dayOfYear - leapMonth;
  if (monthDay < 31 * 5) {
    return {
      year,
      month: floorDiv(monthDay, 31) + 2,
      day: (monthDay % 31) + 1,
    };
  }
  const tail = monthDay - 31 * 5;
  return {
    year,
    month: floorDiv(tail, 30) + 7,
    day: (tail % 30) + 1,
  };
}

// =============================================================================
// Islamic (ICU islamcal.cpp)
// =============================================================================

const ISLAMIC_CIVIL_EPOCH = 1948440;
const ISLAMIC_TBLA_EPOCH = 1948439;
const UMALQURA_YEAR_START = 1300;
const UMALQURA_YEAR_END = 1600;

function islamicCivilLeapYear(year: number): boolean {
  return ((14 + 11 * year) % 30 + 30) % 30 < 11;
}

function islamicCivilYearStart(year: number): number {
  return 354 * (year - 1) + floorDiv(3 + 11 * year, 30);
}

function islamicCivilMonthLength(year: number, month: number): number {
  // Odd 1-based months have 30 days; the last month takes the leap day.
  let length = 29 + (month % 2 === 1 ? 1 : 0);
  if (month === 12 && islamicCivilLeapYear(year)) {
    length += 1;
  }
  return length;
}

function umalquraYearStart(year: number): number {
  if (year < UMALQURA_YEAR_START || year > UMALQURA_YEAR_END) {
    return islamicCivilYearStart(year);
  }
  const index = year - UMALQURA_YEAR_START;
  const estimate =
    354.3672 * index + 460322.05 + 0.5;
  return Math.floor(estimate) + (UMALQURA_YEAR_START_FIXES[index] ?? 0);
}

function umalquraMonthLength(year: number, month: number): number {
  if (year < UMALQURA_YEAR_START || year > UMALQURA_YEAR_END) {
    return islamicCivilMonthLength(year, month);
  }
  const index = year - UMALQURA_YEAR_START;
  const mask = 0x01 << (11 - (month - 1));
  return (UMALQURA_MONTH_LENGTHS[index]! & mask) !== 0 ? 30 : 29;
}

function islamicEpoch(calendar: CalendarSystem): number {
  if (calendar === 'islamic-tbla') {
    return ISLAMIC_TBLA_EPOCH;
  }
  return ISLAMIC_CIVIL_EPOCH;
}

function islamicDaysInMonth(
  calendar: CalendarSystem,
  year: number,
  month: number,
): number {
  return calendar === 'islamic-umalqura'
    ? umalquraMonthLength(year, month)
    : islamicCivilMonthLength(year, month);
}

function islamicYearStart(
  calendar: CalendarSystem,
  year: number,
): number {
  return calendar === 'islamic-umalqura'
    ? umalquraYearStart(year)
    : islamicCivilYearStart(year);
}

function islamicToJDN(
  calendar: CalendarSystem,
  year: number,
  month: number,
  day: number,
): number {
  const yearStart = islamicYearStart(calendar, year);
  let monthDays = 0;
  for (let index = 1; index < month; index += 1) {
    monthDays += islamicDaysInMonth(calendar, year, index);
  }
  return islamicEpoch(calendar) + yearStart + monthDays + day - 1;
}

function jdnToIslamic(
  calendar: CalendarSystem,
  jdn: number,
): {year: number; month: number; day: number} {
  const epoch = islamicEpoch(calendar);
  const days = jdn - epoch;
  // Estimate from the mean lunar year, then correct.
  let year = Math.max(1, floorDiv(days * 30, 10631) + 1);
  while (islamicEpochBase(calendar, year, epoch) > days) {
    year -= 1;
  }
  while (islamicEpochBase(calendar, year + 1, epoch) <= days) {
    year += 1;
  }
  let remaining = days - islamicEpochBase(calendar, year, epoch);
  let month = 1;
  while (month < 12) {
    const length = islamicDaysInMonth(calendar, year, month);
    if (remaining < length) {
      break;
    }
    remaining -= length;
    month += 1;
  }
  return {year, month, day: remaining + 1};
}

function islamicEpochBase(
  calendar: CalendarSystem,
  year: number,
  epochMinusOne: number,
): number {
  void epochMinusOne;
  return islamicYearStart(calendar, year);
}

// =============================================================================
// Chinese / Dangi (table from ICU via Intl; Intl fallback outside the table)
// =============================================================================

interface LunarYear {
  readonly year: number;
  readonly start: number;
  readonly lengths: ReadonlyArray<number>;
  /** The 0-based position of the leap month, 0 when the year has none. */
  readonly leapIndex: number;
  readonly monthsInYear: number;
  readonly monthStarts: ReadonlyArray<number>;
}

const LUNAR_TABLES: Partial<
  Record<
    'chinese' | 'dangi',
    {
      readonly anchorYear: number;
      readonly anchorJDN: number;
      readonly years: ReadonlyArray<number>;
    }
  >
> = {
  chinese: {
    anchorYear: CHINESE_ANCHOR_YEAR,
    anchorJDN: CHINESE_ANCHOR_JDN,
    years: CHINESE_YEARS,
  },
  dangi: {
    anchorYear: DANGI_ANCHOR_YEAR,
    anchorJDN: DANGI_ANCHOR_JDN,
    years: DANGI_YEARS,
  },
};

const lunarYearCache = new Map<string, LunarYear>();

function lunarYear(
  calendar: 'chinese' | 'dangi',
  year: number,
): LunarYear | null {
  const key = `${calendar}|${year}`;
  const cached = lunarYearCache.get(key);
  if (cached != null) {
    return cached;
  }
  const table = LUNAR_TABLES[calendar]!;
  const index = year - table.anchorYear;
  if (index < 0 || index >= table.years.length) {
    return null;
  }
  // Sum the lengths of the years before `year` to place its first month.
  let start = table.anchorJDN;
  for (let cursor = 0; cursor < index; cursor += 1) {
    start += lunarYearLength(table.years[cursor]!);
  }
  const encoded = table.years[index]!;
  const leapIndex = floorDiv(encoded, 8192);
  const mask = encoded % 8192;
  const monthsInYear = leapIndex === 0 ? 12 : 13;
  const lengths: number[] = [];
  const monthStarts: number[] = [];
  let cursorStart = start;
  for (let month = 0; month < monthsInYear; month += 1) {
    monthStarts.push(cursorStart);
    const length = (mask >> month) & 1 ? 30 : 29;
    lengths.push(length);
    cursorStart += length;
  }
  const result: LunarYear = {
    year,
    start,
    lengths,
    leapIndex,
    monthsInYear,
    monthStarts,
  };
  lunarYearCache.set(key, result);
  return result;
}

function lunarYearLength(encoded: number): number {
  const mask = encoded % 8192;
  const months = floorDiv(encoded, 8192) === 0 ? 12 : 13;
  let length = 0;
  for (let month = 0; month < months; month += 1) {
    length += (mask >> month) & 1 ? 30 : 29;
  }
  return length;
}

function lunarMonthCode(leapIndex: number, ordinal: number): string {
  if (leapIndex !== 0 && ordinal === leapIndex + 1) {
    return `M${String(leapIndex).padStart(2, '0')}L`;
  }
  const base = leapIndex !== 0 && ordinal > leapIndex + 1 ? ordinal - 1 : ordinal;
  return monthCode(base);
}

function lunarOrdinalOfCode(
  leapIndex: number,
  monthsInYear: number,
  code: string,
): number | null {
  const leap = code.endsWith('L');
  const base = codeOrdinal(code);
  if (base == null) {
    return null;
  }
  if (leap) {
    return leapIndex !== 0 && base === leapIndex ? base + 1 : null;
  }
  if (monthsInYear === 12 || leapIndex === 0) {
    return base <= monthsInYear ? base : null;
  }
  if (base <= leapIndex) {
    return base;
  }
  return base <= 12 ? base + 1 : null;
}

// ---- Intl fallback for lunar dates outside the embedded table --------------

const intlLunarFormats = new Map<
  string,
  Intl.DateTimeFormat
>();

function intlLunarFormat(calendar: CalendarSystem): Intl.DateTimeFormat {
  const key = calendar;
  let format = intlLunarFormats.get(key);
  if (format == null) {
    format = new Intl.DateTimeFormat('en-u-nu-latn', {
      calendar,
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    intlLunarFormats.set(key, format);
  }
  return format;
}

function dateToUTCDate(pd: PlainDate): Date {
  const date = new Date(0);
  date.setUTCFullYear(pd.year, pd.month - 1, pd.day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function lunarFieldsFromIntl(
  calendar: CalendarSystem,
  pd: PlainDate,
): CalendarFields | null {
  const raw = lunarFieldsRaw(calendar, pd);
  if (raw == null) {
    return null;
  }
  const yearStart = lunarYearStartFromIntl(calendar, raw.year);
  const info =
    yearStart == null
      ? null
      : lunarYearInfoFromIntl(calendar, raw.year, yearStart);
  const code = raw.isLeap
    ? `M${String(raw.base).padStart(2, '0')}L`
    : monthCode(raw.base);
  const ordinalFromInfo = info == null ? -1 : info.codes.indexOf(code);
  const ordinal =
    ordinalFromInfo >= 0 ? ordinalFromInfo + 1 : raw.base + (raw.isLeap ? 1 : 0);
  const monthsInYear = info == null ? 12 : info.lengths.length;
  const daysInMonth = info == null ? 0 : (info.lengths[ordinal - 1] ?? 0);
  return {
    year: raw.year,
    month: ordinal,
    day: raw.day,
    monthCode: code,
    daysInMonth,
    monthsInYear,
  };
}

interface IntlLunarYearInfo {
  readonly start: number;
  readonly lengths: ReadonlyArray<number>;
  readonly starts: ReadonlyArray<number>;
  readonly codes: ReadonlyArray<string>;
  readonly leapIndex: number;
}

const intlLunarYearCache = new Map<string, IntlLunarYearInfo | null>();

function lunarYearInfoFromIntl(
  calendar: CalendarSystem,
  year: number,
  yearStartJDN: number,
): IntlLunarYearInfo | null {
  const key = `${calendar}|${year}`;
  const cached = intlLunarYearCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const starts: number[] = [];
  const lengths: number[] = [];
  let cursor = yearStartJDN;
  let leapIndex = 0;
  for (let month = 0; month < 13; month += 1) {
    const fields = lunarFieldsRaw(calendar, jdnToGregorian(cursor));
    if (fields == null || fields.year !== year || fields.day !== 1) {
      intlLunarYearCache.set(key, null);
      return null;
    }
    starts.push(cursor);
    if (month > 0 && fields.isLeap) {
      leapIndex = month;
    }
    let next = cursor + 29;
    while (next <= cursor + 30) {
      const nextFields = lunarFieldsRaw(calendar, jdnToGregorian(next));
      if (nextFields != null && nextFields.day === 1) {
        break;
      }
      next += 1;
    }
    lengths.push(next - cursor);
    cursor = next;
    const following = lunarFieldsRaw(calendar, jdnToGregorian(cursor));
    if (following != null && following.year !== year) {
      break;
    }
  }
  const codes = starts.map((_, index) => lunarMonthCode(leapIndex, index + 1));
  const info: IntlLunarYearInfo = {
    start: yearStartJDN,
    lengths,
    starts,
    codes,
    leapIndex,
  };
  intlLunarYearCache.set(key, info);
  return info;
}

function lunarFieldsRaw(
  calendar: CalendarSystem,
  pd: PlainDate,
): {year: number; day: number; isLeap: boolean; base: number} | null {
  const parts = intlLunarFormat(calendar).formatToParts(dateToUTCDate(pd));
  const lookup = new Map<string, string>(parts.map(part => [part.type, part.value]));
  const year = Number(lookup.get('relatedYear') ?? lookup.get('year'));
  const monthValue = lookup.get('month') ?? '';
  const day = Number((lookup.get('day') ?? '').replace(/\D+/g, ''));
  const base = parseInt(monthValue, 10);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(day) ||
    !Number.isFinite(base)
  ) {
    return null;
  }
  return {year, day, isLeap: /bis/.test(monthValue), base};
}

function lunarYearStartFromIntl(
  calendar: CalendarSystem,
  year: number,
): number | null {
  for (
    let jdn = gregorianToJDN(year - 1, 12, 20);
    jdn <= gregorianToJDN(year, 3, 10);
    jdn += 1
  ) {
    const fields = lunarFieldsRaw(calendar, jdnToGregorian(jdn));
    if (
      fields != null &&
      fields.year === year &&
      fields.day === 1 &&
      !fields.isLeap &&
      fields.base === 1
    ) {
      return jdn;
    }
  }
  return null;
}

function lunarFieldsFromTable(
  calendar: 'chinese' | 'dangi',
  jdn: number,
): CalendarFields | null {
  const table = LUNAR_TABLES[calendar]!;
  const lastYear = table.anchorYear + table.years.length - 1;
  const approx = anchorYearForJDN(calendar, jdn);
  for (let year = approx - 1; year <= approx + 1; year += 1) {
    if (year < table.anchorYear || year > lastYear) {
      continue;
    }
    const info = lunarYear(calendar, year);
    if (info == null) {
      continue;
    }
    let offset = jdn - info.start;
    if (offset < 0) {
      continue;
    }
    for (let month = 0; month < info.monthsInYear; month += 1) {
      const length = info.lengths[month]!;
      if (offset < length) {
        return {
          year,
          month: month + 1,
          day: offset + 1,
          monthCode: lunarMonthCode(info.leapIndex, month + 1),
          daysInMonth: length,
          monthsInYear: info.monthsInYear,
        };
      }
      offset -= length;
    }
  }
  return null;
}

function lunarFields(
  calendar: CalendarSystem,
  pd: PlainDate,
): CalendarFields {
  const jdn = gregorianToJDN(pd.year, pd.month, pd.day);
  const fast = lunarFieldsFromTable(calendar as 'chinese' | 'dangi', jdn);
  if (fast != null) {
    return fast;
  }
  const fallback = lunarFieldsFromIntl(calendar, pd);
  if (fallback != null) {
    return fallback;
  }
  // A last resort: report the Gregorian fields so a field never crashes.
  return {
    year: pd.year,
    month: pd.month,
    day: pd.day,
    monthCode: monthCode(pd.month),
    daysInMonth: gregorianDaysInMonth(pd.year, pd.month),
    monthsInYear: 12,
  };
}

function anchorYearForJDN(calendar: 'chinese' | 'dangi', jdn: number): number {
  const table = LUNAR_TABLES[calendar]!;
  const approx =
    table.anchorYear + Math.floor((jdn - table.anchorJDN) / 365.25);
  return Math.min(
    table.anchorYear + table.years.length - 1,
    Math.max(table.anchorYear, approx),
  );
}

// =============================================================================
// Calendar dispatch
// =============================================================================

function nonAlignedFields(
  calendar: CalendarSystem,
  pd: PlainDate,
): CalendarFields {
  const jdn = gregorianToJDN(pd.year, pd.month, pd.day);
  switch (calendar) {
    case 'persian': {
      const fields = jdnToPersian(jdn);
      return {
        ...fields,
        monthCode: monthCode(fields.month),
        daysInMonth: persianDaysInMonth(fields.year, fields.month),
        monthsInYear: 12,
        era: 'ap',
        eraYear: fields.year,
      };
    }
    case 'hebrew': {
      const fields = jdnToHebrew(jdn);
      return {
        ...fields,
        daysInMonth: hebrewMonthLengths(fields.year)[fields.month - 1]!,
        monthsInYear: hebrewMonthsInYear(fields.year),
        era: 'am',
        eraYear: fields.year,
      };
    }
    case 'indian': {
      const fields = jdnToIndian(jdn);
      return {
        ...fields,
        monthCode: monthCode(fields.month),
        daysInMonth: indianDaysInMonth(fields.year, fields.month),
        monthsInYear: 12,
        era: 'shaka',
        eraYear: fields.year,
      };
    }
    case 'coptic':
    case 'ethiopic':
    case 'ethioaa': {
      const raw = jdnToCEForCalendar(
        calendar === 'ethioaa' ? 'ethiopic' : calendar,
        jdn,
      );
      const year =
        calendar === 'ethioaa' ? raw.year + ETHIOAA_YEAR_OFFSET : raw.year;
      const era = calendar === 'ethioaa' ? 'aa' : 'am';
      return {
        year,
        month: raw.month,
        day: raw.day,
        monthCode: monthCode(raw.month),
        daysInMonth: ceDaysInMonth(raw.year, raw.month),
        monthsInYear: ceMonthsInYear(),
        era,
        eraYear: year,
      };
    }
    case 'islamic-civil':
    case 'islamic-tbla':
    case 'islamic-umalqura': {
      const fields = jdnToIslamic(calendar, jdn);
      return {
        ...fields,
        monthCode: monthCode(fields.month),
        daysInMonth: islamicDaysInMonth(calendar, fields.year, fields.month),
        monthsInYear: 12,
        era: 'ah',
        eraYear: fields.year,
      };
    }
    case 'chinese':
    case 'dangi':
      return lunarFields(calendar, pd);
    case 'gregory':
    case 'iso8601':
    case 'buddhist':
    case 'roc':
    case 'japanese':
      return alignedFields(calendar, pd);
    default:
      return alignedFields('gregory', pd);
  }
}

/** The calendar fields of a Gregorian date in `calendar`. */
export function calendarFieldsFromGregorian(
  calendar: CalendarSystem,
  pd: PlainDate,
): CalendarFields {
  return nonAlignedFields(calendar, pd);
}

/** The number of months in a year of the calendar. */
export function calendarMonthsInYear(
  calendar: CalendarSystem,
  year: number,
): number {
  if (isGregorianAligned(calendar)) {
    return 12;
  }
  switch (calendar) {
    case 'hebrew':
      return hebrewMonthsInYear(year);
    case 'coptic':
    case 'ethiopic':
    case 'ethioaa':
      return ceMonthsInYear();
    case 'chinese':
    case 'dangi': {
      const info = lunarYear(calendar, year);
      if (info != null) {
        return info.monthsInYear;
      }
      const yearStart = lunarYearStartFromIntl(calendar, year);
      if (yearStart == null) {
        return 12;
      }
      const fromIntl = lunarYearInfoFromIntl(calendar, year, yearStart);
      return fromIntl == null ? 12 : fromIntl.lengths.length;
    }
    default:
      return 12;
  }
}

/** The month code of a month position in a calendar year, or null. */
export function calendarMonthCodeOf(
  calendar: CalendarSystem,
  year: number,
  month: number,
): string | null {
  if (isGregorianAligned(calendar)) {
    return month >= 1 && month <= 12 ? monthCode(month) : null;
  }
  switch (calendar) {
    case 'hebrew':
      return month >= 1 && month <= hebrewMonthsInYear(year)
        ? hebrewMonthCode(year, month)
        : null;
    case 'chinese':
    case 'dangi': {
      const info = lunarYear(calendar, year);
      if (info != null) {
        return month >= 1 && month <= info.monthsInYear
          ? lunarMonthCode(info.leapIndex, month)
          : null;
      }
      return month >= 1 && month <= 13 ? monthCode(month) : null;
    }
    case 'coptic':
    case 'ethiopic':
    case 'ethioaa':
      return month >= 1 && month <= 13 ? monthCode(month) : null;
    default:
      return month >= 1 && month <= 12 ? monthCode(month) : null;
  }
}

/** The month position of a month code in a calendar year, or null. */
export function calendarOrdinalOfMonthCode(
  calendar: CalendarSystem,
  year: number,
  code: string,
): number | null {
  if (isGregorianAligned(calendar)) {
    return code.endsWith('L') ? null : codeOrdinal(code);
  }
  if (code.endsWith('L')) {
    // Only the Hebrew Adar I and the Chinese/Dangi leap months carry `L`.
    if (calendar === 'hebrew') {
      return code === 'M05L' && isHebrewLeapYear(year) ? 6 : null;
    }
    if (calendar !== 'chinese' && calendar !== 'dangi') {
      return null;
    }
  }
  switch (calendar) {
    case 'hebrew':
      return hebrewOrdinalOfCode(year, code);
    case 'chinese':
    case 'dangi': {
      const info = lunarYear(calendar, year);
      if (info != null) {
        return lunarOrdinalOfCode(info.leapIndex, info.monthsInYear, code);
      }
      return codeOrdinal(code);
    }
    case 'coptic':
    case 'ethiopic':
    case 'ethioaa': {
      const ordinal = codeOrdinal(code);
      return ordinal != null && ordinal <= 13 ? ordinal : null;
    }
    default: {
      const ordinal = codeOrdinal(code);
      return ordinal != null && ordinal <= 12 ? ordinal : null;
    }
  }
}

function nonAlignedDaysInMonth(
  calendar: CalendarSystem,
  year: number,
  month: number,
): number {
  switch (calendar) {
    case 'persian':
      return persianDaysInMonth(year, month);
    case 'hebrew': {
      const lengths = hebrewMonthLengths(year);
      return lengths[month - 1] ?? 0;
    }
    case 'coptic':
    case 'ethiopic':
      return ceDaysInMonth(year, month);
    case 'ethioaa':
      return ceDaysInMonth(year - ETHIOAA_YEAR_OFFSET, month);
    case 'indian':
      return indianDaysInMonth(year, month);
    case 'islamic-civil':
    case 'islamic-tbla':
    case 'islamic-umalqura':
      return islamicDaysInMonth(calendar, year, month);
    case 'chinese':
    case 'dangi': {
      const info = lunarYear(calendar, year);
      if (info != null) {
        return info.lengths[month - 1] ?? 0;
      }
      const yearStart = lunarYearStartFromIntl(calendar, year);
      if (yearStart == null) {
        return 0;
      }
      const fromIntl = lunarYearInfoFromIntl(calendar, year, yearStart);
      return fromIntl?.lengths[month - 1] ?? 0;
    }
    default:
      return 0;
  }
}

/** The number of days in a calendar month. */
export function calendarDaysInMonth(
  calendar: CalendarSystem,
  year: number,
  month: number,
  code?: string,
): number {
  if (isGregorianAligned(calendar)) {
    const gregorianYear = year - (GREGORIAN_YEAR_OFFSETS[calendar] ?? 0);
    return gregorianDaysInMonth(gregorianYear, month);
  }
  let ordinal = month;
  if (code != null) {
    const resolved = calendarOrdinalOfMonthCode(calendar, year, code);
    if (resolved == null) {
      return 0;
    }
    ordinal = resolved;
  }
  if (ordinal < 1 || ordinal > calendarMonthsInYear(calendar, year)) {
    return 0;
  }
  return nonAlignedDaysInMonth(calendar, year, ordinal);
}

function nonAlignedToJDN(
  calendar: CalendarSystem,
  year: number,
  month: number,
  day: number,
): number | null {
  switch (calendar) {
    case 'persian':
      return persianToJDN(year, month, day);
    case 'hebrew':
      return hebrewToJDN(year, month, day);
    case 'coptic':
    case 'ethiopic':
      return ceToJDNForCalendar(calendar, year, month, day);
    case 'ethioaa': {
      const mihretYear = year - ETHIOAA_YEAR_OFFSET;
      if (mihretYear < 1) {
        return null;
      }
      return ceToJDNForCalendar('ethiopic', mihretYear, month, day);
    }
    case 'indian':
      return indianToJDN(year, month, day);
    case 'islamic-civil':
    case 'islamic-tbla':
    case 'islamic-umalqura':
      return islamicToJDN(calendar, year, month, day);
    case 'chinese':
    case 'dangi': {
      const info = lunarYear(calendar, year);
      if (info != null) {
        const start = info.monthStarts[month - 1];
        return start == null ? null : start + day - 1;
      }
      const yearStart = lunarYearStartFromIntl(calendar, year);
      if (yearStart == null) {
        return null;
      }
      const fromIntl = lunarYearInfoFromIntl(calendar, year, yearStart);
      const start = fromIntl?.starts[month - 1];
      return start == null ? null : start + day - 1;
    }
    default:
      return null;
  }
}

function nonAlignedYearFromEra(
  fields: CalendarDateFields,
): number | null {
  if (fields.era != null) {
    if (fields.eraYear == null) {
      return null;
    }
    // Every non-aligned calendar the components show counts its years from
    // the start of the era, so the era year is the calendar year.
    return fields.eraYear;
  }
  return fields.year ?? null;
}

/** The Gregorian date for calendar fields, or null when it is not valid. */
export function calendarDateFromFields(
  calendar: CalendarSystem,
  fields: CalendarDateFields,
  overflow: CalendarOverflow = 'reject',
): PlainDate | null {
  if (fields.day == null || !Number.isInteger(fields.day)) {
    return null;
  }
  if (isGregorianAligned(calendar)) {
    return alignedFromFields(calendar, fields, overflow);
  }
  const year = nonAlignedYearFromEra(fields);
  if (year == null || !Number.isInteger(year)) {
    return null;
  }
  const monthsInYear = calendarMonthsInYear(calendar, year);
  let ordinal: number | null;
  if (fields.monthCode != null) {
    ordinal = calendarOrdinalOfMonthCode(calendar, year, fields.monthCode);
    if (ordinal == null && overflow === 'constrain') {
      // A leap month that the year does not have becomes its common
      // counterpart, as Temporal constrains a kept month code.
      const base = codeOrdinal(fields.monthCode);
      ordinal = base == null ? null : Math.min(base, monthsInYear);
    }
    if (ordinal == null) {
      return null;
    }
    if (ordinal > monthsInYear) {
      if (overflow === 'reject') {
        return null;
      }
      ordinal = monthsInYear;
    }
  } else if (fields.month != null) {
    ordinal = fields.month;
    if (!Number.isInteger(ordinal) || ordinal < 1) {
      return null;
    }
    if (ordinal > monthsInYear) {
      if (overflow === 'reject') {
        return null;
      }
      ordinal = monthsInYear;
    }
  } else {
    return null;
  }
  const daysInMonth = calendarDaysInMonth(calendar, year, ordinal);
  if (daysInMonth === 0) {
    return null;
  }
  let day = fields.day;
  if (day < 1) {
    return null;
  }
  if (day > daysInMonth) {
    if (overflow === 'reject') {
      return null;
    }
    day = daysInMonth;
  }
  const jdn = nonAlignedToJDN(calendar, year, ordinal, day);
  if (jdn == null) {
    return null;
  }
  return jdnToGregorian(jdn);
}
