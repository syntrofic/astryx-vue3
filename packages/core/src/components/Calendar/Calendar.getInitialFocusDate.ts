// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Calendar/getInitialFocusDate.ts

/**
 * @file Calendar.getInitialFocusDate.ts
 * @input PlainDate 与 calendar-system 工具、min/max、today
 * @output getInitialFocusDate —— Calendar 打开时显示的月份
 * @position Calendar 专用纯函数；Calendar.vue 的唯一调用方
 */

import type {
  CalendarSystem,
  DateRange,
  ISODateString,
  PlainDate,
} from './Calendar.types';
import {
  plainDateFromISO,
  plainDateIsAfter,
  plainDateIsBefore,
} from './Calendar.utils';
import {
  calendarAddMonths,
  calendarMonthOf,
} from './Calendar.calendarSystem';

export interface InitialFocusDateOptions {
  /** Controlled visible month, if the consumer supplied one. */
  focusDate?: ISODateString;
  /** Selected value (single date or range), controlled or uncontrolled. */
  value?: ISODateString | DateRange;
  /** Earliest selectable date. */
  min?: ISODateString;
  /** Latest selectable date. */
  max?: ISODateString;
  /** How many month panes the calendar renders (1 or 2). */
  numberOfMonths: number;
  /** Today, or `null` when it is not known yet (server render, hydration). */
  today: PlainDate | null;
  /** The calendar system whose months the panes show. @default 'gregory' */
  calendar?: CalendarSystem;
}

/**
 * Picks the date whose month the calendar opens on.
 *
 * An explicit `focusDate` wins and is never second-guessed: it names the first
 * pane outright. Then the selected value — its month is shown even when it lies
 * outside `min`/`max`. Otherwise the calendar opens on today, clamped into the
 * `min`/`max` window, or returns `null` while today is not known yet.
 */
export function getInitialFocusDate(
  options: InitialFocusDateOptions,
): PlainDate | null {
  const {
    focusDate,
    value,
    min,
    max,
    numberOfMonths,
    today,
    calendar = 'gregory',
  } = options;

  if (focusDate) {
    return plainDateFromISO(focusDate);
  }

  const minDate = min ? plainDateFromISO(min) : null;
  const maxDate = max ? plainDateFromISO(max) : null;

  if (value) {
    return keepLastPaneWithinMax(
      plainDateFromISO(typeof value === 'string' ? value : value.start),
      minDate,
      maxDate,
      numberOfMonths,
      calendar,
    );
  }

  // Without a focus date or a value the month follows today, which is not
  // known yet on the server and while hydrating.
  if (today == null) {
    return null;
  }

  if (minDate && plainDateIsBefore(today, minDate)) {
    return minDate;
  }

  if (maxDate && plainDateIsAfter(today, maxDate)) {
    const lastPaneOffset = Math.max(0, numberOfMonths - 1);
    const shifted = calendarAddMonths(
      calendar,
      calendarMonthOf(calendar, maxDate),
      -lastPaneOffset,
    ).start;
    if (
      minDate &&
      plainDateIsBefore(shifted, calendarMonthOf(calendar, minDate).start)
    ) {
      return minDate;
    }
    return shifted;
  }

  return keepLastPaneWithinMax(
    today,
    minDate,
    maxDate,
    numberOfMonths,
    calendar,
  );
}

/**
 * Moves the opening month back when `date`'s month is shown but a later pane
 * would lie wholly past `max`: the last pane lands on `max`'s month, and the
 * first pane never goes before `min`'s month.
 */
function keepLastPaneWithinMax(
  date: PlainDate,
  minDate: PlainDate | null,
  maxDate: PlainDate | null,
  numberOfMonths: number,
  calendar: CalendarSystem,
): PlainDate {
  const lastPaneOffset = Math.max(0, numberOfMonths - 1);
  if (maxDate == null || lastPaneOffset === 0) {
    return date;
  }

  const month = calendarMonthOf(calendar, date).start;
  const maxMonth = calendarMonthOf(calendar, maxDate);
  const latestFirstPane = calendarAddMonths(
    calendar,
    maxMonth,
    -lastPaneOffset,
  ).start;
  if (
    !plainDateIsAfter(month, latestFirstPane) ||
    plainDateIsAfter(month, maxMonth.start)
  ) {
    return date;
  }

  if (minDate == null) {
    return latestFirstPane;
  }
  const minMonth = calendarMonthOf(calendar, minDate).start;
  if (!plainDateIsBefore(latestFirstPane, minMonth)) {
    return latestFirstPane;
  }
  // `min` is closer than the full shift: go back only as far as its month,
  // and not at all when the date's own month is already there or earlier.
  return plainDateIsAfter(month, minMonth) ? minDate : date;
}
