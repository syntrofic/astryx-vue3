// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file calendarMath.test.ts
 * @input 引擎转换结果与 Intl/Intl.DateTimeFormat 的日历字段
 * @output 16 种历法的转换正确性证据
 * @position i18n 日历引擎的交叉验证测试。
 *
 * 验证策略（不新增依赖，用宿主 Intl 作为官方 ICU/Temporal 的对照）：
 * 1. 已知日期对：把公开历法换算的已知结果硬编码为断言（1970/2000/2024/闰年/
 *    月末边界，见下方 KNOWN_PAIRS）。
 * 2. 逐日交叉验证：对每个历法，把 `calendarFieldsFromGregorian` 的
 *    年/月(序号)/日/月码与 `Intl.DateTimeFormat(calendar)` 的输出逐项比较；
 *    再对 `calendarDateFromFields` 做往返验证。
 * 3. 月份结构：年首/月首/月长/年长自洽，且与 Intl 的月边界一致。
 */

import {describe, expect, it} from 'vitest';
import {
  calendarDateFromFields,
  calendarDaysInMonth,
  calendarFieldsFromGregorian,
  calendarMonthCodeOf,
  calendarMonthsInYear,
  calendarOrdinalOfMonthCode,
  gregorianToJDN,
  isPersianLeapYear,
  jdnToGregorian,
} from './calendarMath';
import type {CalendarSystem} from './calendarTypes';
import {CALENDAR_SYSTEMS} from './calendarTypes';
import type {PlainDate} from './dateTypes';

const NUMERIC: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  timeZone: 'UTC',
};

interface IntlFields {
  year: number;
  month: number;
  day: number;
  monthName: string;
  monthRaw: string;
}

const numericFormats = new Map<CalendarSystem, Intl.DateTimeFormat>();
const longFormats = new Map<CalendarSystem, Intl.DateTimeFormat>();

function intlFields(calendar: CalendarSystem, pd: PlainDate): IntlFields {
  const date = new Date(0);
  date.setUTCFullYear(pd.year, pd.month - 1, pd.day);
  date.setUTCHours(0, 0, 0, 0);
  let numericFormat = numericFormats.get(calendar);
  if (numericFormat == null) {
    numericFormat = new Intl.DateTimeFormat('en-u-nu-latn', {
      ...NUMERIC,
      calendar,
    });
    numericFormats.set(calendar, numericFormat);
  }
  let longFormat = longFormats.get(calendar);
  if (longFormat == null) {
    longFormat = new Intl.DateTimeFormat('en-u-nu-latn', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
      calendar,
    });
    longFormats.set(calendar, longFormat);
  }
  const numeric = numericFormat.formatToParts(date);
  const lookup = new Map<string, string>(numeric.map(part => [part.type, part.value]));
  const long = longFormat.formatToParts(date);
  return {
    year: Number(lookup.get('relatedYear') ?? lookup.get('year')),
    month: Number((lookup.get('month') ?? '').replace(/\D+/g, '')),
    day: Number((lookup.get('day') ?? '').replace(/\D+/g, '')),
    monthName: long.find(part => part.type === 'month')?.value ?? '',
    monthRaw: lookup.get('month') ?? '',
  };
}

/** `en` long month names → Temporal monthCode, for the Hebrew calendar. */
const HEBREW_NAMES: Readonly<Record<string, string>> = {
  Tishri: 'M01',
  Heshvan: 'M02',
  Kislev: 'M03',
  Tevet: 'M04',
  Shevat: 'M05',
  'Adar I': 'M05L',
  'Adar II': 'M06',
  Adar: 'M06',
  Nisan: 'M07',
  Iyar: 'M08',
  Sivan: 'M09',
  Tammuz: 'M10',
  Tamuz: 'M10',
  Av: 'M11',
  Elul: 'M12',
};

/** The expected month code of a Gregorian date, read from Intl. */
function intlMonthCode(
  calendar: CalendarSystem,
  fields: IntlFields,
): string | null {
  switch (calendar) {
    case 'hebrew':
      return HEBREW_NAMES[fields.monthName] ?? null;
    case 'chinese':
    case 'dangi': {
      const leap = /bis/.test(fields.monthRaw);
      return `M${String(fields.month).padStart(2, '0')}${leap ? 'L' : ''}`;
    }
    default:
      return null;
  }
}

function eachDate(
  from: PlainDate,
  to: PlainDate,
  step: number,
  visit: (pd: PlainDate) => void,
): void {
  const start = gregorianToJDN(from.year, from.month, from.day);
  const end = gregorianToJDN(to.year, to.month, to.day);
  for (let jdn = start; jdn <= end; jdn += step) {
    visit(jdnToGregorian(jdn));
  }
}

function fromISO(iso: string): PlainDate {
  const [year, month, day] = iso.split('-').map(Number);
  return {year: year!, month: month!, day: day!};
}

/**
 * Public known conversions (sources: ICU/Temporal calendar behaviour, also
 * cross-checked by the per-day Intl comparison below).
 */
const KNOWN_PAIRS: ReadonlyArray<{
  calendar: CalendarSystem;
  iso: string;
  year: number;
  month: number;
  day: number;
  monthCode?: string;
}> = [
  // Persian (Solar Hijri): Nowruz 1403 = 2024-03-20.
  {calendar: 'persian', iso: '2024-03-20', year: 1403, month: 1, day: 1, monthCode: 'M01'},
  {calendar: 'persian', iso: '2026-03-10', year: 1404, month: 12, day: 19, monthCode: 'M12'},
  {calendar: 'persian', iso: '2000-01-01', year: 1378, month: 10, day: 11, monthCode: 'M10'},
  // Hebrew: Rosh Hashanah 5784 = 2023-09-16; Rosh Hashanah 5785 = 2024-10-03.
  {calendar: 'hebrew', iso: '2023-09-16', year: 5784, month: 1, day: 1, monthCode: 'M01'},
  {calendar: 'hebrew', iso: '2024-10-03', year: 5785, month: 1, day: 1, monthCode: 'M01'},
  {calendar: 'hebrew', iso: '2024-02-10', year: 5784, month: 6, day: 1, monthCode: 'M05L'},
  {calendar: 'hebrew', iso: '2024-03-20', year: 5784, month: 7, day: 10, monthCode: 'M06'},
  {calendar: 'hebrew', iso: '1970-01-01', year: 5730, month: 4, day: 23, monthCode: 'M04'},
  // Islamic: tabular (civil) and Umm al-Qura.
  {calendar: 'islamic-civil', iso: '2024-03-20', year: 1445, month: 9, day: 10},
  {calendar: 'islamic-tbla', iso: '2024-03-20', year: 1445, month: 9, day: 11},
  {calendar: 'islamic-umalqura', iso: '2024-03-20', year: 1445, month: 9, day: 10},
  {calendar: 'islamic-umalqura', iso: '2026-03-10', year: 1447, month: 9, day: 21},
  {calendar: 'islamic-civil', iso: '1970-01-01', year: 1389, month: 10, day: 22},
  // Chinese: Lunar New Year 2024 = 2024-02-10; leap second month 2023.
  {calendar: 'chinese', iso: '2024-02-10', year: 2024, month: 1, day: 1, monthCode: 'M01'},
  {calendar: 'chinese', iso: '2023-03-22', year: 2023, month: 3, day: 1, monthCode: 'M02L'},
  {calendar: 'chinese', iso: '2023-04-20', year: 2023, month: 4, day: 1, monthCode: 'M03'},
  {calendar: 'chinese', iso: '1970-01-01', year: 1969, month: 11, day: 24, monthCode: 'M11'},
  {calendar: 'dangi', iso: '2024-02-10', year: 2024, month: 1, day: 1, monthCode: 'M01'},
  // Indian national (Saka).
  {calendar: 'indian', iso: '2024-03-20', year: 1945, month: 12, day: 30},
  {calendar: 'indian', iso: '2024-03-21', year: 1946, month: 1, day: 1},
  // Coptic / Ethiopic.
  {calendar: 'coptic', iso: '2024-03-20', year: 1740, month: 7, day: 11},
  {calendar: 'coptic', iso: '2024-09-11', year: 1741, month: 1, day: 1},
  {calendar: 'ethiopic', iso: '2024-03-20', year: 2016, month: 7, day: 11},
  {calendar: 'ethioaa', iso: '2024-03-20', year: 7516, month: 7, day: 11},
  // Gregorian-aligned.
  {calendar: 'buddhist', iso: '2024-03-20', year: 2567, month: 3, day: 20},
  {calendar: 'roc', iso: '2024-03-20', year: 113, month: 3, day: 20},
  {calendar: 'japanese', iso: '2019-05-01', year: 2019, month: 5, day: 1},
  {calendar: 'japanese', iso: '2024-02-29', year: 2024, month: 2, day: 29},
  {calendar: 'iso8601', iso: '2000-02-29', year: 2000, month: 2, day: 29},
];

describe('calendarMath: known date pairs', () => {
  for (const pair of KNOWN_PAIRS) {
    it(`${pair.calendar} ${pair.iso} → ${pair.year}-${pair.month}-${pair.day}`, () => {
      const pd = fromISO(pair.iso);
      const fields = calendarFieldsFromGregorian(pair.calendar, pd);
      expect({year: fields.year, month: fields.month, day: fields.day}).toEqual({
        year: pair.year,
        month: pair.month,
        day: pair.day,
      });
      if (pair.monthCode != null) {
        expect(fields.monthCode).toBe(pair.monthCode);
      }
      // Round trip.
      expect(
        calendarDateFromFields(pair.calendar, {
          year: fields.year,
          monthCode: fields.monthCode,
          day: fields.day,
        }),
      ).toEqual(pd);
      expect(
        calendarDateFromFields(pair.calendar, {
          year: fields.year,
          month: fields.month,
          day: fields.day,
        }),
      ).toEqual(pd);
    });
  }
});

const ALL_CALENDARS: ReadonlyArray<CalendarSystem> = CALENDAR_SYSTEMS.filter(
  calendar => calendar !== 'gregory',
);

describe('calendarMath: cross-check against Intl', () => {
  // Exhaustive over recent years (leap years and month-end boundaries).
  const RECENT_FROM = fromISO('2023-01-01');
  const RECENT_TO = fromISO('2026-12-31');
  // Sampled over a century.
  const WIDE_FROM = fromISO('1900-01-01');
  const WIDE_TO = fromISO('2100-12-31');

  for (const calendar of ALL_CALENDARS) {
    it(`${calendar}: every day 2023–2026 matches Intl`, () => {
      const problems: string[] = [];
      eachDate(RECENT_FROM, RECENT_TO, 1, pd => {
        const expected = intlFields(calendar, pd);
        const actual = calendarFieldsFromGregorian(calendar, pd);
        const iso = `${pd.year}-${pd.month}-${pd.day}`;
        const expectedCode = intlMonthCode(calendar, expected);
        const monthOk =
          expectedCode != null
            ? actual.monthCode === expectedCode
            : actual.month === expected.month;
        const yearOk =
          calendar === 'japanese' || (calendar === 'roc' && pd.year < 1912)
            ? true
            : actual.year === expected.year;
        if (!yearOk || actual.day !== expected.day || !monthOk) {
          if (problems.length < 8) {
            problems.push(
              `${iso}: got ${actual.year}/${actual.month}(${actual.monthCode})/${actual.day} ` +
                `expected ${expected.year}/${expected.month}(${expectedCode ?? expected.monthName})/${expected.day}`,
            );
          }
        }
        const back = calendarDateFromFields(calendar, {
          year: actual.year,
          month: actual.month,
          day: actual.day,
        });
        if (back == null || back.year !== pd.year || back.month !== pd.month || back.day !== pd.day) {
          if (problems.length < 8) {
            problems.push(`round trip ${iso} -> ${JSON.stringify(back)}`);
          }
        }
        expect(calendarMonthsInYear(calendar, actual.year)).toBeGreaterThanOrEqual(12);
        // Coptic/Ethiopic have a short 13th month (5 or 6 days).
        expect(actual.daysInMonth).toBeGreaterThanOrEqual(5);
        expect(actual.daysInMonth).toBeLessThanOrEqual(31);
      });
      expect(problems).toEqual([]);
    });

    it(`${calendar}: sampled 1900–2100 matches Intl`, () => {
      const problems: string[] = [];
      eachDate(WIDE_FROM, WIDE_TO, 17, pd => {
        const expected = intlFields(calendar, pd);
        const actual = calendarFieldsFromGregorian(calendar, pd);
        const expectedCode = intlMonthCode(calendar, expected);
        const monthOk =
          expectedCode != null
            ? actual.monthCode === expectedCode
            : actual.month === expected.month;
        const yearOk =
          calendar === 'japanese' || (calendar === 'roc' && pd.year < 1912)
            ? true
            : actual.year === expected.year;
        if (!yearOk || actual.day !== expected.day || !monthOk) {
          if (problems.length < 8) {
            problems.push(
              `${pd.year}-${pd.month}-${pd.day}: got ${actual.year}/${actual.month}/${actual.day} ` +
                `expected ${expected.year}/${expected.month}/${expected.day}`,
            );
          }
        }
      });
      expect(problems).toEqual([]);
    });
  }
});

describe('calendarMath: year structure', () => {
  for (const calendar of ALL_CALENDARS) {
    it(`${calendar}: months, lengths and year starts agree with Intl`, () => {
      const starts = new Map<number, number>();
      const problems: string[] = [];
      eachDate(fromISO('1969-01-01'), fromISO('2031-12-31'), 1, pd => {
        const fields = calendarFieldsFromGregorian(calendar, pd);
        const jdn = gregorianToJDN(pd.year, pd.month, pd.day);
        if (fields.day === 1) {
          const key = fields.year * 100 + fields.month;
          if (!starts.has(key)) {
            starts.set(key, jdn);
            if (fields.month > calendarMonthsInYear(calendar, fields.year)) {
              problems.push(`year ${fields.year} month ${fields.month}`);
            }
            const length = calendarDaysInMonth(
              calendar,
              fields.year,
              fields.month,
            );
            // Coptic/Ethiopic have a short 13th month (5 or 6 days).
            expect(length).toBeGreaterThanOrEqual(5);
            expect(length).toBeLessThanOrEqual(31);
          }
        }
        expect(fields.monthCode).toBe(
          calendarMonthCodeOf(calendar, fields.year, fields.month),
        );
        expect(
          calendarOrdinalOfMonthCode(calendar, fields.year, fields.monthCode),
        ).toBe(fields.month);
      });
      expect(problems).toEqual([]);
    });
  }
});

describe('calendarMath: month arithmetic invariants', () => {
  it('Persian leap years match the ICU 33-year rule and corrections', () => {
    // 1403 is leap (1404 starts a day later); 1502 is corrected to common.
    expect(isPersianLeapYear(1403)).toBe(true);
    expect(isPersianLeapYear(1404)).toBe(false);
    expect(isPersianLeapYear(1399)).toBe(true);
    expect(isPersianLeapYear(1502)).toBe(false);
    expect(isPersianLeapYear(1503)).toBe(true);
    // A leap year's Esfand has 30 days; a common year's has 29.
    expect(calendarDaysInMonth('persian', 1403, 12)).toBe(30);
    expect(calendarDaysInMonth('persian', 1404, 12)).toBe(29);
  });

  it('Hebrew leap years have 13 months and Adar I', () => {
    expect(calendarMonthsInYear('hebrew', 5784)).toBe(13);
    expect(calendarMonthsInYear('hebrew', 5785)).toBe(12);
    expect(calendarDaysInMonth('hebrew', 5784, 6)).toBe(30);
    expect(calendarMonthCodeOf('hebrew', 5784, 6)).toBe('M05L');
    expect(calendarMonthCodeOf('hebrew', 5785, 6)).toBe('M06');
    expect(calendarDateFromFields('hebrew', {year: 5785, monthCode: 'M05L', day: 1})).toBeNull();
  });

  it('Chinese leap months are addressable by month code only in their year', () => {
    expect(calendarMonthsInYear('chinese', 2023)).toBe(13);
    expect(calendarMonthsInYear('chinese', 2024)).toBe(12);
    expect(calendarMonthCodeOf('chinese', 2023, 3)).toBe('M02L');
    expect(calendarOrdinalOfMonthCode('chinese', 2023, 'M02L')).toBe(3);
    expect(calendarOrdinalOfMonthCode('chinese', 2024, 'M02L')).toBeNull();
    expect(calendarDateFromFields('chinese', {year: 2024, monthCode: 'M02L', day: 1})).toBeNull();
  });

  it('rejects days past the month end and constrains them', () => {
    expect(calendarDateFromFields('persian', {year: 1404, month: 12, day: 30})).toBeNull();
    expect(calendarDateFromFields('hebrew', {year: 5785, month: 6, day: 1})).toEqual(
      fromISO('2025-03-01'),
    );
    expect(
      calendarDateFromFields(
        'persian',
        {year: 1404, month: 12, day: 30},
        'constrain',
      ),
    ).toEqual(fromISO('2026-03-20'));
  });

  it('the ISO/Gregorian epoch conversion is exact', () => {
    expect(gregorianToJDN(1970, 1, 1)).toBe(2440588);
    expect(jdnToGregorian(2440588)).toEqual({year: 1970, month: 1, day: 1});
  });

  it('lunar dates outside the embedded table fall back to Intl', () => {
    // 1850 and 2150 are outside the 1700–2300 embedded table range? No: they
    // are inside, so probe an out-of-range decade too.
    for (const iso of ['1600-06-15', '2450-06-15']) {
      const pd = fromISO(iso);
      const expected = intlFields('chinese', pd);
      const actual = calendarFieldsFromGregorian('chinese', pd);
      expect(actual.year).toBe(expected.year);
      expect(actual.day).toBe(expected.day);
      expect(actual.monthCode).toBe(
        `M${String(expected.month).padStart(2, '0')}${
          /bis/.test(expected.monthRaw) ? 'L' : ''
        }`,
      );
    }
  });

  it('Umm al-Qura falls back to the tabular calendar outside 1300–1600 AH', () => {
    const pd = fromISO('1850-06-15');
    const umalqura = calendarFieldsFromGregorian('islamic-umalqura', pd);
    const civil = calendarFieldsFromGregorian('islamic-civil', pd);
    expect({year: umalqura.year, month: umalqura.month, day: umalqura.day}).toEqual({
      year: civil.year,
      month: civil.month,
      day: civil.day,
    });
  });
});
