// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';
import type {CalendarEvent, ScheduleTimeGridViewOptions} from './types';
export interface ScheduleMonthlyViewOptions {
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  renderPopover?: (event: CalendarEvent) => VNodeChild;
}
export interface ScheduleWeeklyViewOptions extends ScheduleTimeGridViewOptions {
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}
export type ScheduleDayViewOptions = ScheduleTimeGridViewOptions;
export interface ScheduleListViewOptions {days?: number}
