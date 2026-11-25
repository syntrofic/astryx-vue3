// Copyright (c) Meta Platforms, Inc. and affiliates.
import {createEventFromISO, type CalendarEvent, type Instant, type ScheduleCategory} from '@syntrofic/lab';
import {plainDateAddDays, plainDateFromISO, plainDateFromInstant, plainDateToISO, plainDateToInstant, type PlainDate} from '@syntrofic/core';

export const STORY_TIMEZONE = 'America/Los_Angeles';
// A Wednesday.
const STORY_DATE = plainDateFromISO('2026-05-13');
export const focusDate = plainDateToInstant(STORY_DATE, STORY_TIMEZONE, 12) as Instant;
const currentWeekStart = plainDateAddDays(STORY_DATE, -3);
const storyNow = STORY_DATE;

export const categories: ScheduleCategory[] = [
  {label: 'Company', color: 'blue'},
  {label: 'Design', color: 'purple'},
  {label: 'Launch', color: 'green'},
  {label: 'Focus', color: 'teal'},
  {label: 'Holiday', color: 'yellow'},
  {label: 'Retro', color: 'orange'},
  {label: 'Incident', color: 'red'},
  {label: 'Migration', color: 'pink'},
];

export const events: CalendarEvent[] = [
  createEventFromISO({
    id: 'all-hands',
    title: 'Company all hands',
    category: 'Company',
    start: dateTimeISO(storyNow, 9),
    end: dateTimeISO(storyNow, 10),
  }),
  createEventFromISO({
    id: 'all-hands-previous-day',
    title: 'Company all hands',
    category: 'Company',
    start: dateTimeISO(plainDateAddDays(storyNow, -1), 9),
    end: dateTimeISO(plainDateAddDays(storyNow, -1), 10),
  }),
  createEventFromISO({
    id: 'all-hands-next-day',
    title: 'Company all hands',
    category: 'Company',
    start: dateTimeISO(plainDateAddDays(storyNow, 1), 9),
    end: dateTimeISO(plainDateAddDays(storyNow, 1), 10),
  }),
  createEventFromISO({
    id: 'design-review',
    title: 'Design review',
    category: 'Design',
    start: dateTimeISO(storyNow, 11),
    end: dateTimeISO(storyNow, 12, 30),
  }),
  createEventFromISO({
    id: 'launch',
    title: 'Launch window',
    category: 'Launch',
    start: plainDateToISO(plainDateAddDays(currentWeekStart, 3)),
    end: plainDateToISO(plainDateAddDays(currentWeekStart, 4)),
  }),
  createEventFromISO({
    id: 'focus-day',
    title: 'Focus day',
    category: 'Focus',
    start: plainDateToISO(storyNow),
    end: plainDateToISO(storyNow),
  }),
  createEventFromISO({
    id: 'company-holiday',
    title: 'Company holiday',
    category: 'Holiday',
    start: plainDateToISO(plainDateAddDays(currentWeekStart, 6)),
    end: plainDateToISO(plainDateAddDays(currentWeekStart, 6)),
  }),
  createEventFromISO({
    id: 'retro',
    title: 'Weekly retro',
    category: 'Retro',
    start: dateTimeISO(plainDateAddDays(currentWeekStart, 5), 14),
    end: dateTimeISO(plainDateAddDays(currentWeekStart, 5), 15),
  }),
  createEventFromISO({
    id: 'incident',
    title: 'Incident review',
    category: 'Incident',
    start: dateTimeISO(plainDateAddDays(currentWeekStart, 1), 10, 30),
    end: dateTimeISO(plainDateAddDays(currentWeekStart, 1), 11, 30),
  }),
  createEventFromISO({
    id: 'overnight-migration',
    title: 'Overnight migration',
    category: 'Migration',
    start: dateTimeISO(plainDateAddDays(currentWeekStart, 5), 23, 30),
    end: dateTimeISO(plainDateAddDays(currentWeekStart, 6), 2),
  }),
];

function dateTimeISO(
  date: PlainDate,
  hour: number,
  minute: number = 0,
): string {
  return new Date(
    plainDateToInstant(date, STORY_TIMEZONE, hour, minute),
  ).toISOString();
}

function makeSeededRandom(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

export function createAsyncEvents(start: Instant, end: Instant): CalendarEvent[] {
  const random = makeSeededRandom(Math.floor(start / 86400000));
  const asyncCategories = categories.slice(0, 6);
  const titles = [
    'Planning sync',
    'Design critique',
    'Customer review',
    'Metrics readout',
    'Launch check',
    'Office hours',
  ];
  const generatedEvents: CalendarEvent[] = [];

  for (let dayStart = start; dayStart < end; dayStart += 24 * 60 * 60 * 1000) {
    const eventCount = 1 + Math.floor(random() * 3);
    // Midday, so a 23- or 25-hour daylight-saving day still lands on its date.
    const day = plainDateFromInstant(
      dayStart + 12 * 60 * 60 * 1000,
      STORY_TIMEZONE,
    );

    for (let index = 0; index < eventCount; index++) {
      const startHour = 8 + Math.floor(random() * 8);
      const startMinute = random() > 0.65 ? 30 : 0;
      const durationHours = 1 + Math.floor(random() * 2);
      const title = titles[Math.floor(random() * titles.length)]!;
      const category =
        asyncCategories[Math.floor(random() * asyncCategories.length)]!;
      generatedEvents.push(
        createEventFromISO({
          id: `${dayStart}:${index}`,
          title,
          category: category.label,
          start: dateTimeISO(day, startHour, startMinute),
          end: dateTimeISO(day, startHour + durationHours, startMinute),
        }),
      );
    }

    if (random() > 0.68) {
      generatedEvents.push(
        createEventFromISO({
          id: `${dayStart}:all-day`,
          title: 'Focus day',
          category:
            asyncCategories[Math.floor(random() * asyncCategories.length)]!
              .label,
          start: plainDateToISO(day),
          end: plainDateToISO(day),
        }),
      );
    }
  }

  return generatedEvents;
}

export const FIXTURE_TIMEZONE = 'UTC';
export const FIXTURE_DATE = Date.UTC(2026, 4, 13, 12) as Instant;

function fixtureEvent({
  id,
  title,
  category,
  day,
  start,
  end,
}: {
  id: string;
  title: string;
  category: string;
  day: number;
  start: [hour: number, minute?: number];
  end: [hour: number, minute?: number];
}): CalendarEvent {
  const iso = ([hour, minute = 0]: [number, number?]) =>
    `2026-05-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00.000Z`;
  return createEventFromISO({
    id,
    title,
    category,
    start: iso(start),
    end: iso(end),
  });
}

export const overlappingEvents: CalendarEvent[] = [
  // Monday: an exact tie — same title, same minutes, different ids.
  fixtureEvent({
    id: 'tie-a',
    title: 'Pair review',
    category: 'Design',
    day: 11,
    start: [9],
    end: [10],
  }),
  fixtureEvent({
    id: 'tie-b',
    title: 'Pair review',
    category: 'Design',
    day: 11,
    start: [9],
    end: [10],
  }),
  // Tuesday: three simultaneous events.
  fixtureEvent({
    id: 'trio-1',
    title: 'Interview loop 1',
    category: 'Company',
    day: 12,
    start: [13],
    end: [14],
  }),
  fixtureEvent({
    id: 'trio-2',
    title: 'Interview loop 2',
    category: 'Launch',
    day: 12,
    start: [13],
    end: [14],
  }),
  fixtureEvent({
    id: 'trio-3',
    title: 'Interview loop 3',
    category: 'Focus',
    day: 12,
    start: [13],
    end: [14],
  }),
  // Wednesday: five simultaneous events.
  fixtureEvent({
    id: 'quint-1',
    title: 'Office hours A',
    category: 'Company',
    day: 13,
    start: [10],
    end: [11],
  }),
  fixtureEvent({
    id: 'quint-2',
    title: 'Office hours B',
    category: 'Design',
    day: 13,
    start: [10],
    end: [11],
  }),
  fixtureEvent({
    id: 'quint-3',
    title: 'Office hours C',
    category: 'Launch',
    day: 13,
    start: [10],
    end: [11],
  }),
  fixtureEvent({
    id: 'quint-4',
    title: 'Office hours D',
    category: 'Focus',
    day: 13,
    start: [10],
    end: [11],
  }),
  fixtureEvent({
    id: 'quint-5',
    title: 'Office hours E',
    category: 'Retro',
    day: 13,
    start: [10],
    end: [11],
  }),
  // Thursday: a chain — the first and last do not overlap each other.
  fixtureEvent({
    id: 'chain-1',
    title: 'Standup',
    category: 'Company',
    day: 14,
    start: [9],
    end: [10],
  }),
  fixtureEvent({
    id: 'chain-2',
    title: 'Design sync',
    category: 'Design',
    day: 14,
    start: [9, 30],
    end: [10, 30],
  }),
  fixtureEvent({
    id: 'chain-3',
    title: 'Retro',
    category: 'Retro',
    day: 14,
    start: [10],
    end: [11],
  }),
  // Friday: containment plus the shortest block the grid draws.
  fixtureEvent({
    id: 'contain-long',
    title: 'Workshop',
    category: 'Launch',
    day: 15,
    start: [9],
    end: [12],
  }),
  fixtureEvent({
    id: 'contain-short',
    title: 'Coffee chat',
    category: 'Focus',
    day: 15,
    start: [10],
    end: [10, 30],
  }),
  fixtureEvent({
    id: 'quarter',
    title: 'Quick check-in',
    category: 'Company',
    day: 15,
    start: [14],
    end: [14, 15],
  }),
  // All-day spans that overlap each other.
  createEventFromISO({
    id: 'offsite',
    title: 'Offsite',
    category: 'Company',
    start: '2026-05-11',
    end: '2026-05-12',
  }),
  createEventFromISO({
    id: 'hack-week',
    title: 'Hack week',
    category: 'Launch',
    start: '2026-05-12',
    end: '2026-05-13',
  }),
];

export const SKIPPED_MIDNIGHT_ZONES = [
  {
    timezoneID: 'America/Santiago',
    date: Date.UTC(2026, 8, 6, 15) as Instant,
    firstHour: '2026-09-06T04:30:00.000Z',
  },
  {
    timezoneID: 'America/Havana',
    date: Date.UTC(2026, 2, 8, 15) as Instant,
    firstHour: '2026-03-08T05:30:00.000Z',
  },
];

export const midnightEvents: CalendarEvent[] = [
  createEventFromISO({
    id: 'planning',
    title: 'Planning',
    category: 'Focus',
    start: '2026-05-13T17:00:00.000Z',
    end: '2026-05-13T18:00:00.000Z',
  }),
  createEventFromISO({
    id: 'late-sync',
    title: 'Late sync',
    category: 'Company',
    start: '2026-05-13T22:00:00.000Z',
    end: '2026-05-14T00:00:00.000Z',
  }),
  createEventFromISO({
    id: 'evening-review',
    title: 'Evening review',
    category: 'Design',
    start: '2026-05-14T20:00:00.000Z',
    end: '2026-05-15T00:00:00.000Z',
  }),
];

/**
 * Timed events that end exactly at midnight paint from their start to the
 * bottom of their day.
 */

function monthFixtureEvent(
  id: string,
  title: string,
  category: string,
  day: number,
  hour: number,
): CalendarEvent {
  const pad = (value: number) => String(value).padStart(2, '0');
  return createEventFromISO({
    id,
    title,
    category,
    start: `2026-05-${pad(day)}T${pad(hour)}:00:00.000Z`,
    end: `2026-05-${pad(day)}T${pad(hour + 1)}:00:00.000Z`,
  });
}

export const busyMonthEvents: CalendarEvent[] = [
  createEventFromISO({
    id: 'conference',
    title: 'Design conference',
    category: 'Design',
    start: '2026-05-10',
    end: '2026-05-13',
  }),
  createEventFromISO({
    id: 'hack-week',
    title: 'Hack week',
    category: 'Launch',
    start: '2026-05-10',
    end: '2026-05-12',
  }),
  createEventFromISO({
    id: 'offsite',
    title: 'Team offsite',
    category: 'Company',
    start: '2026-05-11',
    end: '2026-05-13',
  }),
  monthFixtureEvent('standup', 'Standup', 'Company', 13, 9),
  monthFixtureEvent('incident-review', 'Incident review', 'Incident', 13, 11),
  monthFixtureEvent('launch-check', 'Launch check', 'Launch', 13, 14),
  monthFixtureEvent('planning', 'Planning', 'Company', 15, 9),
  monthFixtureEvent('critique', 'Design critique', 'Design', 15, 10),
  monthFixtureEvent('retro', 'Weekly retro', 'Retro', 15, 13),
  monthFixtureEvent('focus', 'Focus block', 'Focus', 15, 15),
  monthFixtureEvent('one-on-one', '1:1', 'Company', 5, 10),
  createEventFromISO({
    id: 'holiday',
    title: 'Company holiday',
    category: 'Holiday',
    start: '2026-05-25',
    end: '2026-05-25',
  }),
];

export const longSpanEvents: CalendarEvent[] = [
  createEventFromISO({
    id: 'offsite',
    title: 'Offsite',
    category: 'Company',
    start: '2026-05-11T09:00:00.000Z',
    end: '2026-05-13T09:00:00.000Z',
  }),
  createEventFromISO({
    id: 'handoff',
    title: 'On-call handoff',
    category: 'Incident',
    start: '2026-05-14T08:00:00.000Z',
    end: '2026-05-15T08:00:00.000Z',
  }),
  createEventFromISO({
    id: 'retreat',
    title: 'Leadership planning retreat',
    category: 'Company',
    start: '2026-05-16T06:00:00.000Z',
    end: '2026-05-17T06:00:00.000Z',
  }),
  createEventFromISO({
    id: 'shift',
    title: 'Long shift',
    category: 'Focus',
    start: '2026-05-15T00:00:00.000Z',
    end: '2026-05-15T23:59:00.000Z',
  }),
  createEventFromISO({
    id: 'deploy',
    title: 'Late deploy',
    category: 'Launch',
    start: '2026-05-12T22:00:00.000Z',
    end: '2026-05-13T02:00:00.000Z',
  }),
  fixtureEvent({
    id: 'standup',
    title: 'Standup',
    category: 'Company',
    day: 12,
    start: [9],
    end: [9, 30],
  }),
  fixtureEvent({
    id: 'review',
    title: 'Design review',
    category: 'Design',
    day: 12,
    start: [10],
    end: [11],
  }),
];

