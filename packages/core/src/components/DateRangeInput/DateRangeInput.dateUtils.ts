// Copyright (c) Meta Platforms, Inc. and affiliates.
// The trigger, presets and sheet share Calendar's date records and formatting.
import {calendarMonthOf, calendarYearMonthOf, type CalendarSystem} from '../../i18n/calendarSystem';
import type {PlainDate, DateRange} from '../../i18n/dateTypes';

export {useToday} from '../../composables/useToday';
export {formatCalendarDate, type CalendarSystem} from '../../i18n/calendarSystem';
export type {ISODateString, DateRange} from '../../i18n/dateTypes';
export {
  DATE_FORMAT_SHORT,
  DATE_FORMAT_SHORT_WITH_YEAR,
  plainDateDiffDays,
  plainDateFromISO,
  plainDateToISO,
} from '../../i18n/plainDate';

export function calendarMonthStartYear(calendar: CalendarSystem, date: PlainDate): number {
  return calendarYearMonthOf(calendar, calendarMonthOf(calendar, date)).year;
}
export function isRangeEqual(a: DateRange | null, b: DateRange | null): boolean {
  return a === b || (a != null && b != null && a.start === b.start && a.end === b.end);
}
