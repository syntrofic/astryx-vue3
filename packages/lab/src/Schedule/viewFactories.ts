// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  plainDateAddDays, plainDateAddMonths, plainDateSetEndOfWeekExclusive,
  plainDateSetFirstOfMonth, plainDateSetStartOfWeek, type PlainDate,
} from '@syntrofic/core';
import {getScheduleRangeFromDates} from './dateMath';
import {scheduleRangeToZonedDateTimeRange} from './zonedDateTime';
import {ScheduleDayView, ScheduleWeeklyView, ScheduleMonthlyView, ScheduleListView} from './views';
import type {ScheduleDayViewOptions, ScheduleWeeklyViewOptions, ScheduleMonthlyViewOptions, ScheduleListViewOptions} from './viewOptions';
import type {ScheduleView} from './types';

export function createScheduleMonthlyView({
  weekStartsOn = 0,
  renderPopover,
}: ScheduleMonthlyViewOptions = {}): ScheduleView<ScheduleMonthlyViewOptions> {
  return {
    component: ScheduleMonthlyView,
    options: {weekStartsOn, renderPopover},
    getDateRange: date => {
      const range = getMonthDateRange({
        date: date.toPlainDate(),
        timezoneID: date.timezoneID,
        weekStartsOn,
      });
      return scheduleRangeToZonedDateTimeRange(range, date.timezoneID);
    },
    getPreviousDateRange: date => {
      const range = getMonthDateRange({
        date: plainDateAddMonths(date.toPlainDate(), -1),
        timezoneID: date.timezoneID,
        weekStartsOn,
      });
      return {
        label: 'Previous month',
        range: scheduleRangeToZonedDateTimeRange(range, date.timezoneID),
      };
    },
    getNextDateRange: date => {
      const range = getMonthDateRange({
        date: plainDateAddMonths(date.toPlainDate(), 1),
        timezoneID: date.timezoneID,
        weekStartsOn,
      });
      return {
        label: 'Next month',
        range: scheduleRangeToZonedDateTimeRange(range, date.timezoneID),
      };
    },
  };
}

function getMonthDateRange({
  date,
  timezoneID,
  weekStartsOn,
}: {
  date: PlainDate;
  timezoneID: string;
  weekStartsOn: number;
}) {
  const firstOfMonth = plainDateSetFirstOfMonth(date);
  const nextMonth = plainDateAddMonths(firstOfMonth, 1);
  return getScheduleRangeFromDates({
    startDate: plainDateSetStartOfWeek(firstOfMonth, weekStartsOn),
    endDate: plainDateSetEndOfWeekExclusive(
      plainDateAddDays(nextMonth, -1),
      weekStartsOn,
    ),
    timezoneID,
  });
}

export function createScheduleWeeklyView({
  weekStartsOn = 0,
  minHour = 0,
  maxHour = 24,
  hourHeight = 100,
  renderPopover,
}: ScheduleWeeklyViewOptions = {}): ScheduleView<ScheduleWeeklyViewOptions> {
  return {
    component: ScheduleWeeklyView,
    options: {weekStartsOn, minHour, maxHour, hourHeight, renderPopover},
    getDateRange: date => {
      const range = getWeekDateRange({
        date: date.toPlainDate(),
        timezoneID: date.timezoneID,
        weekStartsOn,
      });
      return scheduleRangeToZonedDateTimeRange(range, date.timezoneID);
    },
    getPreviousDateRange: date => {
      const range = getWeekDateRange({
        date: plainDateAddDays(date.toPlainDate(), -7),
        timezoneID: date.timezoneID,
        weekStartsOn,
      });
      return {
        label: 'Previous week',
        range: scheduleRangeToZonedDateTimeRange(range, date.timezoneID),
      };
    },
    getNextDateRange: date => {
      const range = getWeekDateRange({
        date: plainDateAddDays(date.toPlainDate(), 7),
        timezoneID: date.timezoneID,
        weekStartsOn,
      });
      return {
        label: 'Next week',
        range: scheduleRangeToZonedDateTimeRange(range, date.timezoneID),
      };
    },
  };
}

function getWeekDateRange({
  date,
  timezoneID,
  weekStartsOn,
}: {
  date: PlainDate;
  timezoneID: string;
  weekStartsOn: number;
}) {
  const startDate = plainDateSetStartOfWeek(date, weekStartsOn);
  return getScheduleRangeFromDates({
    startDate,
    endDate: plainDateAddDays(startDate, 7),
    timezoneID,
  });
}

export function createScheduleDayView({
  minHour = 0,
  maxHour = 24,
  hourHeight = 100,
  renderPopover,
}: ScheduleDayViewOptions = {}): ScheduleView<ScheduleDayViewOptions> {
  return {
    component: ScheduleDayView,
    options: {minHour, maxHour, hourHeight, renderPopover},
    getDateRange: date => {
      const range = getDayDateRange({
        date: date.toPlainDate(),
        timezoneID: date.timezoneID,
      });
      return scheduleRangeToZonedDateTimeRange(range, date.timezoneID);
    },
    getPreviousDateRange: date => {
      const range = getDayDateRange({
        date: plainDateAddDays(date.toPlainDate(), -1),
        timezoneID: date.timezoneID,
      });
      return {
        label: 'Previous day',
        range: scheduleRangeToZonedDateTimeRange(range, date.timezoneID),
      };
    },
    getNextDateRange: date => {
      const range = getDayDateRange({
        date: plainDateAddDays(date.toPlainDate(), 1),
        timezoneID: date.timezoneID,
      });
      return {
        label: 'Next day',
        range: scheduleRangeToZonedDateTimeRange(range, date.timezoneID),
      };
    },
  };
}

function getDayDateRange({
  date,
  timezoneID,
}: {
  date: PlainDate;
  timezoneID: string;
}) {
  return getScheduleRangeFromDates({
    startDate: date,
    endDate: plainDateAddDays(date, 1),
    timezoneID,
  });
}

export function createScheduleListView({
  days: listDays = 7,
}: ScheduleListViewOptions = {}): ScheduleView<ScheduleListViewOptions> {
  return {
    component: ScheduleListView,
    options: {days: listDays},
    getDateRange: date => {
      const range = getListDateRange({
        date: date.toPlainDate(),
        timezoneID: date.timezoneID,
        days: listDays,
      });
      return scheduleRangeToZonedDateTimeRange(range, date.timezoneID);
    },
    getPreviousDateRange: date => {
      const range = getListDateRange({
        date: plainDateAddDays(date.toPlainDate(), -listDays),
        timezoneID: date.timezoneID,
        days: listDays,
      });
      return {
        label: 'Previous list range',
        range: scheduleRangeToZonedDateTimeRange(range, date.timezoneID),
      };
    },
    getNextDateRange: date => {
      const range = getListDateRange({
        date: plainDateAddDays(date.toPlainDate(), listDays),
        timezoneID: date.timezoneID,
        days: listDays,
      });
      return {
        label: 'Next list range',
        range: scheduleRangeToZonedDateTimeRange(range, date.timezoneID),
      };
    },
  };
}

function getListDateRange({
  date,
  timezoneID,
  days,
}: {
  date: PlainDate;
  timezoneID: string;
  days: number;
}) {
  return getScheduleRangeFromDates({
    startDate: date,
    endDate: plainDateAddDays(date, days),
    timezoneID,
  });
}
