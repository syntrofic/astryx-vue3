// Copyright (c) Meta Platforms, Inc. and affiliates.

'use client';

/**
 * @file context.tsx
 * @input Resolved Schedule events, range, timezone, locale, and active date
 * @output Schedule context object and hook used by view components
 * @position Internal context bridge between generic Schedule and concrete views
 */

import {inject, type InjectionKey} from 'vue';
import type {Locale} from '@syntrofic/core';
import type {
  CalendarEvent,
  ScheduleRange,
  ZonedDateTime,
  ScheduleCategory,
  SchedulePlugin,
  ScheduleViewBase,
} from './types';

export interface ScheduleContextValue {
  events: ReadonlyArray<CalendarEvent>;
  categories: ReadonlyArray<ScheduleCategory>;
  date: ZonedDateTime;
  focusDate: ZonedDateTime;
  timezoneID: string;
  locale: Locale;
  range: ScheduleRange;
  isLoading: boolean;
  onPreviousDate: () => void;
  previousDateLabel: string;
  onToday: () => void;
  onNextDate: () => void;
  nextDateLabel: string;
  view: ScheduleViewBase;
  plugins: ReadonlyArray<SchedulePlugin>;
  /** Heading level used for sub-headings within the schedule (day labels, weekday headers). */
  headingLevel: 2 | 3 | 4 | 5 | 6;
}

export const ScheduleContext = Symbol('astryx.Schedule') as InjectionKey<ScheduleContextValue>;
export const TimeGridScrollMemoryContext = Symbol('astryx.Schedule.timeGridScrollMemory') as
  InjectionKey<{key: string | null; offset: number}>;

export function useScheduleContext(): ScheduleContextValue {
  const context = inject(ScheduleContext);
  if (context == null) {
    throw new Error('Schedule views must be rendered inside Schedule.');
  }
  return context;
}
