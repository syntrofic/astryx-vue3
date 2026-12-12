// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Calendar 组件、hooks、工具与类型
 * @output Calendar 模块公开入口（对应官方 `src/Calendar/index.ts`）
 * @position `@syntrofic/core/Calendar` 子路径入口。
 */

export {default as Calendar} from './Calendar.vue';
export type {
  CalendarProps,
  CalendarSingleProps,
  CalendarRangeProps,
  CalendarHandle,
  ISODateString,
  DayOfWeek,
  DayOfWeekName,
  DateRange,
  PlainDate,
  CalendarSystem,
  CalendarDay,
} from './Calendar.types';

// Re-export hooks for advanced usage（官方 index.ts 同样导出）
export {useCalendarDays} from './useCalendarDays';
export type {
  UseCalendarDaysOptions,
  UseCalendarDaysReturn,
} from './useCalendarDays';
export {useCalendarConstraints} from './useCalendarConstraints';
export type {UseCalendarConstraintsOptions} from './useCalendarConstraints';
export type {UseCalendarConstraintsReturn} from './Calendar.types';
export {useCalendarNavigation} from './useCalendarNavigation';
export type {
  UseCalendarNavigationOptions,
  UseCalendarNavigationReturn,
} from './Calendar.types';

// Re-export calendar-specific utilities for advanced usage
export {isSameDay, isDateInRange, getWeekNumber} from './Calendar.utils';

/** @internal Shared by Calendar and the DateRangeInput sheet. */
export {default as CalendarMonthGrid} from './CalendarMonthGrid.vue';
export {getWeekdayHeaders} from './Calendar.getWeekdayHeaderNames';
export {getInitialFocusDate} from './Calendar.getInitialFocusDate';
export {normalizeDayOfWeek} from './Calendar.utils';
export {variableWeekRowCount} from './useCalendarDays';
export * as calendarPicking from './calendarPicking';
