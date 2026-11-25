// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Schedule implementation and public schedule types
 * @output Public exports for @astryxdesign/lab Schedule
 * @position Component entry point; re-exported by packages/lab/src/index.ts
 */

export {default as Schedule} from './Schedule.vue';
export type {ScheduleProps} from './Schedule.types';
export {createEventFromISO} from './CalendarEvent';
export {createScheduleMonthlyView, createScheduleWeeklyView, createScheduleDayView, createScheduleListView} from './viewFactories';
export type {ScheduleMonthlyViewOptions, ScheduleWeeklyViewOptions, ScheduleDayViewOptions, ScheduleListViewOptions} from './viewOptions';
export {ScheduleContext, useScheduleContext} from './context';
export {
  defaultSchedulePlugins,
  useSchedulePaginationPlugin,
  useScheduleViewSelectorPlugin,
} from './plugins';
export type {ScheduleContextValue} from './context';
export type {SchedulePaginationPluginOptions} from './plugins';
export type {
  ScheduleViewSelectorOption,
  ScheduleViewSelectorPluginOptions,
} from './plugins';

export type {
  CalendarDayEvent,
  CalendarEvent,
  CalendarEventBase,
  CalendarInstantEvent,
  Instant,
  PlainDate,
  ScheduleRange,
  ZonedDateTime,
  ZonedDateTimeRange,
  ScheduleCategory,
  ScheduleDate,
  ScheduleEventColor,
  ScheduleEventSource,
  ScheduleHeaderContent,
  SchedulePlugin,
  SchedulePluginPosition,
  ScheduleTimeGridViewOptions,
  ScheduleView,
  ScheduleViewBase,
  ScheduleViewOptions,
} from './types';
