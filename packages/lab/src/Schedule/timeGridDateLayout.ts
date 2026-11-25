// Copyright (c) Meta Platforms, Inc. and affiliates.
import {plainDateAddDays, plainDateToInstant, plainDateFromInstant, plainDateIsAfter, plainDateIsBefore, plainDateIsEqual, type PlainDate} from '@syntrofic/core';
import {eventOccursOnDate} from './dateMath';
import type {CalendarEvent, CalendarInstantEvent} from './types';
import {layoutTimedEvents, type TimedEventPlacement} from './timeGridLayout';
interface AllDayEventSegment {
  event: CalendarEvent;
  columnStart: number;
  columnEnd: number;
  level: number;
}

export function getMinutesSinceStartOfDay(
  instant: number,
  timezoneID: string,
): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezoneID,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(instant));
  const lookup = Object.fromEntries(
    parts
      .filter(part => part.type !== 'literal')
      .map(part => [part.type, Number(part.value)]),
  );
  return (lookup.hour ?? 0) * 60 + (lookup.minute ?? 0);
}

export function getAllDayEventSegments(
  events: ReadonlyArray<CalendarEvent>,
  days: ReadonlyArray<PlainDate>,
  timezoneID: string,
): AllDayEventSegment[] {
  const levels: number[] = [];
  return events
    .map(event => {
      // The days the event touches in the schedule's timezone; a timed span
      // ending at midnight does not touch the next day.
      const startIndex = days.findIndex(day =>
        eventOccursOnDate(event, day, timezoneID),
      );
      if (startIndex < 0) {
        return null;
      }
      let endIndex = startIndex;
      while (
        endIndex + 1 < days.length &&
        eventOccursOnDate(event, days[endIndex + 1]!, timezoneID)
      ) {
        endIndex += 1;
      }
      return {event, startIndex, endIndex};
    })
    .filter(
      (
        segment,
      ): segment is {
        event: CalendarEvent;
        startIndex: number;
        endIndex: number;
      } => segment != null,
    )
    .sort((a, b) => {
      if (a.startIndex !== b.startIndex) {
        return a.startIndex - b.startIndex;
      }
      const aDuration = a.endIndex - a.startIndex;
      const bDuration = b.endIndex - b.startIndex;
      return (
        bDuration - aDuration || a.event.title.localeCompare(b.event.title)
      );
    })
    .map(({event, startIndex, endIndex}) => {
      const level = getAvailableAllDayLevel(levels, startIndex);
      levels[level] = endIndex;
      return {
        event,
        columnStart: startIndex,
        columnEnd: endIndex,
        level,
      };
    });
}

function getAvailableAllDayLevel(
  levels: number[],
  columnStart: number,
): number {
  const level = levels.findIndex(columnEnd => columnStart > columnEnd);
  return level >= 0 ? level : levels.length;
}

export function getTimedEventLayouts({
  events,
  day,
  timezoneID,
  minHour,
  maxHour,
}: {
  events: ReadonlyArray<CalendarInstantEvent>;
  day: PlainDate;
  timezoneID: string;
  minHour: number;
  maxHour: number;
}): TimedEventPlacement<CalendarInstantEvent>[] {
  const minMinute = minHour * 60;
  const maxMinute = maxHour * 60;
  const intervals = events.flatMap(event => {
    const startDate = plainDateFromInstant(event.start, timezoneID);
    const rawStart = plainDateIsBefore(startDate, day)
      ? 0
      : getMinutesSinceStartOfDay(event.start, timezoneID);
    // An event that runs to midnight or past it fills the rest of the day;
    // ending exactly at midnight is the bottom of the column, not minute 0.
    const rawEnd = plainDateIsAfter(
      plainDateFromInstant(event.end, timezoneID),
      day,
    )
      ? 24 * 60
      : getMinutesSinceStartOfDay(event.end, timezoneID);
    if (rawEnd <= minMinute || rawStart >= maxMinute) {
      return [];
    }
    const visibleStart = Math.max(rawStart, minMinute);
    // A block is at least fifteen minutes tall so a short event stays legible.
    const visibleEnd = Math.min(maxMinute, Math.max(visibleStart + 15, rawEnd));
    return visibleEnd > visibleStart ? [{event, visibleStart, visibleEnd}] : [];
  });
  return layoutTimedEvents(intervals, minMinute, maxMinute);
}

export function getCurrentTimeTop({
  currentTime,
  day,
  timezoneID,
  minHour,
  maxHour,
}: {
  currentTime: number;
  day: PlainDate;
  timezoneID: string;
  minHour: number;
  maxHour: number;
}): number | null {
  const currentDate = plainDateFromInstant(currentTime, timezoneID);
  if (!plainDateIsEqual(day, currentDate)) {
    return null;
  }
  const currentMinute = getMinutesSinceStartOfDay(currentTime, timezoneID);
  const minMinute = minHour * 60;
  const maxMinute = maxHour * 60;
  if (currentMinute < minMinute || currentMinute > maxMinute) {
    return null;
  }
  return ((currentMinute - minMinute) / (maxMinute - minMinute)) * 100;
}

export function eventOverlapsHour(
  event: CalendarInstantEvent,
  day: PlainDate,
  hour: number,
  timezoneID: string,
): boolean {
  if (!eventOccursOnDate(event, day, timezoneID)) {
    return false;
  }
  const hourStart = plainDateToInstant(day, timezoneID, hour);
  const hourEnd =
    hour === 23
      ? plainDateToInstant(plainDateAddDays(day, 1), timezoneID)
      : plainDateToInstant(day, timezoneID, hour + 1);
  return event.start < hourEnd && event.end > hourStart;
}

