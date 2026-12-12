// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.23 src/Calendar/hooks/useCalendarDays.ts

/**
 * @file useCalendarDays.ts
 * @input MaybeRefOrGetter<UseCalendarDaysOptions>
 * @output useCalendarDays —— 某个月（任意支持历法）的日格子与周分组
 * @position Calendar 公开 composable（官方 useCalendarDays 的 Vue 等价物）
 *
 * Vue 语义：options 可传响应式对象 / ref / getter；返回值是 `ComputedRef`
 * （React 返回普通值，模板里自动解包，逻辑代码读 `.value`）。
 */

import {computed, toValue, type ComputedRef, type MaybeRefOrGetter} from 'vue';
import type {
  CalendarDay,
  DayOfWeek,
  UseCalendarDaysOptions,
  UseCalendarDaysReturn,
} from './Calendar.types';
import {
  plainDateAddDays,
  plainDateDayOfWeek,
  plainDateToISO,
} from './Calendar.utils';
import {
  calendarDayOfMonth,
  calendarMonthFromYearMonth,
  resolveShownCalendar,
} from './Calendar.calendarSystem';
import {getWeekdayHeaderNames} from './Calendar.getWeekdayHeaderNames';
import {useLocale} from '../../i18n';

interface MonthLayout {
  first: {year: number; month: number; day: number};
  length: number;
  weekStartsOn: DayOfWeek;
  hasVariableRowCount: boolean;
  dayNumberOf: (pd: {year: number; month: number; day: number}, offset: number) => number;
}

/** @internal The sheet uses the same row count for its virtual month offsets. */
export function variableWeekRowCount(first: MonthLayout['first'], length: number, weekStartsOn: DayOfWeek): number {
  return Math.ceil((length + (plainDateDayOfWeek(first) - weekStartsOn + 7) % 7) / 7);
}

function layOutMonthDays(layout: MonthLayout): CalendarDay[] {
  const {first, length, weekStartsOn, hasVariableRowCount, dayNumberOf} =
    layout;
  let startingDayOfWeek = plainDateDayOfWeek(first) - weekStartsOn;
  if (startingDayOfWeek < 0) {
    startingDayOfWeek += 7;
  }
  const totalRows = hasVariableRowCount
    ? variableWeekRowCount(first, length, weekStartsOn)
    : 6;
  const result: CalendarDay[] = [];
  for (let i = 0; i < totalRows * 7; i++) {
    const offset = i - startingDayOfWeek;
    const pd = plainDateAddDays(first, offset);
    result.push({
      date: pd,
      iso: plainDateToISO(pd),
      isOutside: offset < 0 || offset >= length,
      dayNumber: dayNumberOf(pd, offset),
    });
  }
  return result;
}

/**
 * Hook for generating calendar day grids.
 *
 * Calculates all the days to display for a given month, including days from
 * adjacent months to fill the grid.
 */
export function useCalendarDays(
  options: MaybeRefOrGetter<UseCalendarDaysOptions>,
): {
  days: ComputedRef<CalendarDay[]>;
  weeks: ComputedRef<CalendarDay[][]>;
  dayNames: ComputedRef<string[]>;
  totalCells: ComputedRef<number>;
} {
  const get = () => toValue(options);
  const locale = useLocale();

  const days = computed<CalendarDay[]>(() => {
    const {
      year,
      month,
      weekStartsOn = 0,
      hasVariableRowCount = false,
      calendar: calendarOption = 'gregory',
    } = get();
    const calendar = resolveShownCalendar(calendarOption, 'useCalendarDays');
    const calendarMonth = calendarMonthFromYearMonth(calendar, {year, month});
    return layOutMonthDays({
      first: calendarMonth.start,
      length: calendarMonth.length,
      weekStartsOn,
      hasVariableRowCount,
      dayNumberOf: (pd, offset) =>
        offset >= 0 && offset < calendarMonth.length
          ? offset + 1
          : calendarDayOfMonth(calendar, pd),
    });
  });

  const weeks = computed<CalendarDay[][]>(() => {
    const result: CalendarDay[][] = [];
    const all = days.value;
    for (let i = 0; i < all.length; i += 7) {
      result.push(all.slice(i, i + 7));
    }
    return result;
  });

  const dayNames = computed(() =>
    getWeekdayHeaderNames(locale.value, get().weekStartsOn ?? 0),
  );

  const totalCells = computed(() => days.value.length);

  return {days, weeks, dayNames, totalCells};
}

export type {
  CalendarDay,
  UseCalendarDaysOptions,
  UseCalendarDaysReturn,
};
