// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/Schedule in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef, type Component, type VNode} from 'vue';
import {InternationalizationProvider, Text} from '@syntrofic/core';
import {
  createEventFromISO, createScheduleDayView, createScheduleListView, createScheduleMonthlyView,
  createScheduleWeeklyView, Schedule, useSchedulePaginationPlugin, useScheduleViewSelectorPlugin,
  type CalendarEvent, type Instant, type SchedulePlugin, type ScheduleProps, type ScheduleView, type ScheduleViewOptions,
} from '@syntrofic/lab';
import {
  STORY_TIMEZONE, FIXTURE_TIMEZONE, FIXTURE_DATE, SKIPPED_MIDNIGHT_ZONES, categories, events, focusDate,
  busyMonthEvents, createAsyncEvents, longSpanEvents, midnightEvents, overlappingEvents,
} from './scheduleStoryData';
import type {Fixture} from './storyCatalog';

function story(name: string, setup: () => () => VNode): Fixture {
  return {name, layout: 'fullscreen', view: defineComponent({
    name: `Schedule${name}`,
    setup: () => {
      const render = setup();
      return () => h('div', {style: {padding: '24px', minHeight: '100vh'}}, [render()]);
    },
  })};
}
function schedule<Options extends ScheduleViewOptions>(props: ScheduleProps<Options>) {
  return h(Schedule as Component<ScheduleProps<Options>>, props);
}
type ExampleSettings = {
  date?: Instant;
  focus?: Instant | null;
  timezone?: string;
  events?: ScheduleProps['events'];
  fixedHeight?: boolean;
  rtl?: boolean;
};
function controlled<Options extends ScheduleViewOptions>(view: ScheduleView<Options>, settings: ExampleSettings = {}) {
  const date = ref(settings.date ?? focusDate);
  const changeDate = (value: Instant) => {date.value = value;};
  return () => schedule({
    date: date.value, onChangeDate: changeDate, view, timezoneID: settings.timezone ?? STORY_TIMEZONE,
    events: settings.events ?? events, categories, focusDate: settings.focus === null ? undefined : settings.focus ?? focusDate,
    style: settings.fixedHeight ? {height: '100%'} : undefined,
  });
}
function example<Options extends ScheduleViewOptions>(
  name: string, create: () => ScheduleView<Options>, settings: ExampleSettings = {},
) {
  return story(name, () => {
    const render = controlled(create(), settings);
    return () => settings.fixedHeight
      ? h('div', {style: {height: '520px'}}, [render()])
      : settings.rtl
        ? h(InternationalizationProvider, {locale: 'he-IL'}, {default: () => h('div', {dir: 'rtl'}, [render()])})
        : render();
  });
}
function details(event: CalendarEvent) {
  return h('div', {'data-event-details': event.id, style: {display: 'flex', flexDirection: 'column', gap: '4px'}}, [
    h(Text, {type: 'label', weight: 'bold'}, {default: () => event.title}),
    h(Text, {type: 'supporting', color: 'secondary'}, {default: () => `${event.category ?? 'No category'} · ${event.id}`}),
  ]);
}

const week = () => createScheduleWeeklyView({minHour: 7, maxHour: 19});
const fixture = {date: FIXTURE_DATE, focus: FIXTURE_DATE, timezone: FIXTURE_TIMEZONE};
const monthEvents = shallowRef<readonly CalendarEvent[]>(busyMonthEvents);
type DebugWindow = Window & {scheduleMonthOverflowStory?: {removeEvent: (id: string) => void}};
function monthStory(name: string, opensEvents: boolean) {
  return story(name, () => {
    const date = ref(FIXTURE_DATE);
    const view = createScheduleMonthlyView(opensEvents ? {
      renderPopover: event => event.id === 'holiday' ? null : details(event),
    } : {});
    const handle = {removeEvent(id: string) {monthEvents.value = monthEvents.value.filter(event => event.id !== id);}};
    onMounted(() => {(window as DebugWindow).scheduleMonthOverflowStory = handle;});
    onBeforeUnmount(() => {
      const win = window as DebugWindow;
      if (win.scheduleMonthOverflowStory === handle) delete win.scheduleMonthOverflowStory;
    });
    return () => schedule({
      view, date: date.value, focusDate: FIXTURE_DATE, timezoneID: FIXTURE_TIMEZONE,
      events: monthEvents.value, categories, onChangeDate: value => {date.value = value;},
    });
  });
}

const stories: readonly Fixture[] = [
  example('Monthly', createScheduleMonthlyView),
  example('Weekly', week, {focus: null}),
  example('WeeklyFixedHeight', week, {focus: null, fixedHeight: true}),
  example('Day', createScheduleDayView),
  example('List', createScheduleListView),
  example('RightToLeftLocale', createScheduleListView, {rtl: true}),
  story('AsyncLoader', () => controlled(week(), {
    events: async (start, end) => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return createAsyncEvents(start, end);
    },
  })),
  example('OverlappingEvents', () => createScheduleWeeklyView({minHour: 8, maxHour: 18}), {...fixture, events: overlappingEvents}),
  example('EventPopover', () => createScheduleWeeklyView({
    minHour: 8, maxHour: 18, renderPopover: event => event.id === 'quarter' ? null : details(event),
  }), {...fixture, events: overlappingEvents}),
  story('SkippedMidnight', () => {
    const zones = SKIPPED_MIDNIGHT_ZONES.map(zone => {
      const zoneEvents = [createEventFromISO({
        id: `${zone.timezoneID}-first-hour`, title: 'First hour', category: 'Focus',
        start: zone.firstHour, end: new Date(Date.parse(zone.firstHour) + 3_600_000).toISOString(),
      })];
      const settings = {timezone: zone.timezoneID, date: zone.date, focus: zone.date, events: zoneEvents};
      return {
        ...zone,
        week: controlled(createScheduleWeeklyView({minHour: 0, maxHour: 4}), settings),
        day: controlled(createScheduleDayView({minHour: 0, maxHour: 4}), settings),
      };
    });
    return () => h('div', {style: {display: 'grid', gap: '24px'}}, zones.map(zone =>
      h('section', {key: zone.timezoneID, 'aria-label': zone.timezoneID, 'data-zone': zone.timezoneID, style: {display: 'grid', gap: '8px'}}, [
        h(Text, {type: 'label', weight: 'bold'}, {default: () => zone.timezoneID}), zone.week(), zone.day(),
      ])));
  }),
  example('EventEndingAtMidnight', () => createScheduleWeeklyView({minHour: 16, maxHour: 24}), {...fixture, events: midnightEvents}),
  monthStory('MonthOverflow', false),
  monthStory('MonthEventPopover', true),
  story('ViewSelectorPlugin', () => {
    const views = [
      {label: 'Month', view: createScheduleMonthlyView()},
      {label: 'Week', view: week()},
      {label: 'Day', view: createScheduleDayView({minHour: 8, maxHour: 18})},
      {label: 'List', view: createScheduleListView()},
    ] as const;
    type View = (typeof views)[number]['view'];
    const view = shallowRef<View>(views[1].view);
    const date = ref(focusDate);
    const plugins: SchedulePlugin[] = [useSchedulePaginationPlugin(), useScheduleViewSelectorPlugin<View>(views, {
      onChangeView: next => {view.value = next;},
    })];
    return () => schedule({
      view: view.value as ScheduleView,
      date: date.value, onChangeDate: next => {date.value = next;}, events, categories, focusDate, timezoneID: STORY_TIMEZONE, plugins,
    });
  }),
  example('LongTimedEvents', () => createScheduleWeeklyView({
    renderPopover: event => h(Text, {type: 'label', weight: 'bold'}, {default: () => event.title}),
  }), {...fixture, events: longSpanEvents}),
];

export default stories;
