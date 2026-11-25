// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type VNodeChild} from 'vue';
import {type DateRange, type ISODateString} from '@syntrofic/core/Calendar';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import {calendarSelection, calendarStory, type CalendarOptions, type Selection} from './calendarStorySupport';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const january = '2026-01-01';
const range: DateRange = {start: '2026-01-10', end: '2026-01-20'};
const weekdays = [(date: Date) => date.getDay() !== 0 && date.getDay() !== 6];

function example(
  name: string,
  options: CalendarOptions,
  initial: Selection = null,
  wrap?: (calendar: VNodeChild) => VNodeChild,
): Fixture {
  return calendarStory(name, action => {
    const calendar = calendarSelection(initial, action);
    return () => wrap ? wrap(calendar.render(options)) : calendar.render(options);
  });
}

const rtl = (calendar: VNodeChild) => h('div', {dir: 'rtl'}, [calendar]);
const markerTheme = defineTheme({
  name: 'calendar-marker-demo',
  components: {
    'calendar-day': {
      selected: {backgroundColor: 'var(--color-success)'},
      'marker:today-only': {boxShadow: 'inset 0 0 0 2px var(--color-accent)'},
      'marker:today-in-range': {boxShadow: 'inset 0 0 0 2px var(--color-warning)'},
    },
  },
});
const navRingTheme = defineTheme({
  name: 'calendar-nav-ring',
  components: {
    'calendar-nav': {
      base: {color: 'var(--color-accent)', borderRadius: 'var(--radius-inner)'},
      'nav:next': {backgroundColor: 'var(--color-accent-muted)'},
    },
    'calendar-day': {
      selected: {backgroundColor: 'var(--color-success)', boxShadow: 'inset 0 0 0 2px var(--color-on-accent)'},
    },
  },
});

function displayedValue(title: string, calendar: VNodeChild, value: string) {
  return h('div', [
    h('h3', {style: {marginBottom: '8px'}}, title),
    calendar,
    h('p', {style: {marginTop: '8px', fontSize: '14px', color: 'var(--color-text-secondary)'}}, value),
  ]);
}

const replayCalendarTextSize: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Expected a Calendar canvas window');
  await doc.fonts.ready;
  const calendar = await waitForStoryElement(canvas, signal, () =>
    canvas.querySelector<HTMLElement>('.astryx-calendar'),
  );
  const days = Array.from(calendar.querySelectorAll<HTMLElement>('[role="grid"] button'));
  const headers = Array.from(calendar.querySelectorAll<HTMLElement>('[role="columnheader"]'));
  if (!days.length || headers.length !== 7) throw new Error('Expected one month with seven weekday headings');

  const textBounds = (element: Element) => {
    const range = doc.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };
  const saved = new Map<HTMLElement, {fontSize: string; lineHeight: string}>();
  function setTextSize(element: HTMLElement, fontSize: number, lineHeight?: number) {
    if (!saved.has(element)) saved.set(element, {
      fontSize: element.style.fontSize,
      lineHeight: element.style.lineHeight,
    });
    element.style.fontSize = `${fontSize}px`;
    if (lineHeight !== undefined && Number.isFinite(lineHeight)) element.style.lineHeight = `${lineHeight}px`;
  }
  function restore() {
    for (const [element, style] of saved) Object.assign(element.style, style);
    saved.clear();
  }
  function checkWeekdayBounds() {
    const names = headers.map(header => {
      const box = header.getBoundingClientRect();
      const name = textBounds(header);
      if (name.left < box.left - 0.5 || name.right > box.right + 0.5) {
        throw new Error('An enlarged weekday label overflowed its own column');
      }
      return name;
    }).sort((a, b) => a.left - b.left);
    if (names.some((name, index) => index > 0 && name.left < names[index - 1]!.right)) {
      throw new Error('Enlarged weekday labels overlapped');
    }
  }

  for (const day of days) {
    const min = Math.round(parseFloat(view.getComputedStyle(day).minHeight));
    const {height, width} = day.getBoundingClientRect();
    if (Math.round(height) !== min || Math.round(width) !== min) {
      throw new Error('Expected a square day button at its default element size');
    }
  }
  for (const header of headers) {
    const min = Math.round(parseFloat(view.getComputedStyle(header).minWidth));
    if (Math.round(header.getBoundingClientRect().width) !== min) {
      throw new Error('Expected the default weekday to keep its element width');
    }
  }
  try {
    for (const day of days) setTextSize(day, 40, 54);
    for (const day of days) {
      const text = textBounds(day);
      const bounds = day.getBoundingClientRect();
      if (bounds.top - text.top > 1 || text.bottom - bounds.bottom > 1) {
        throw new Error('An enlarged day number overflowed its button');
      }
    }
    restore();
    for (const header of headers) setTextSize(header, 24);
    checkWeekdayBounds();
    restore();

    if (view.innerWidth === 390) {
      const nodes = [calendar, ...calendar.querySelectorAll<HTMLElement>('*')];
      const sizes = nodes.map(element => {
        const style = view.getComputedStyle(element);
        return [element, parseFloat(style.fontSize), parseFloat(style.lineHeight)] as const;
      });
      for (const [element, fontSize, lineHeight] of sizes) setTextSize(element, fontSize * 2, lineHeight * 2);
      if (calendar.getBoundingClientRect().left < 0 ||
          nodes.some(node => node.getBoundingClientRect().right > 390.5) ||
          calendar.scrollWidth > calendar.clientWidth || doc.documentElement.scrollWidth > 390) {
        throw new Error('Expected the calendar to fit at twice its text size');
      }
      checkWeekdayBounds();
    }
  } finally {
    restore();
  }
};

const stories: readonly Fixture[] = [
  {
    ...example('Default', {mode: 'single'}),
    play: replayCalendarTextSize,
    viewportOptions: [{id: 'calendarTextSizePhone', label: 'Phone (390 × 844)', width: 390, height: 844}],
  },
  example('WithSelectedDate', {mode: 'single', focusDate: january}, '2026-01-15'),
  example('RangeSelection', {mode: 'range', focusDate: january}),
  example('RangeWithValue', {mode: 'range', focusDate: january}, range),
  example('RangeWithMaxSpan', {mode: 'range', focusDate: january, maxRangeSpan: 7}),
  example('RangeWithSpanBounds', {mode: 'range', focusDate: january, minRangeSpan: 2, maxRangeSpan: 14}),
  example('TwoMonths', {mode: 'single', focusDate: january, numberOfMonths: 2}),
  example('TwoMonthsRangeSelection', {mode: 'range', focusDate: january, numberOfMonths: 2}),
  example('TwoMonthsNarrowContainer', {mode: 'single', focusDate: january, numberOfMonths: 2}, null,
    calendar => h('div', {style: {width: '320px'}}, [calendar])),
  example('MinMaxBoundary', {mode: 'single', focusDate: january, min: '2026-01-10', max: '2026-03-20'}),
  calendarStory('WindowAwayFromToday', action => {
    const past = calendarSelection(null, action, 'Past selection changed');
    const future = calendarSelection(null, action, 'Future selection changed');
    const year = new Date().getFullYear();
    return () => h('div', {style: {display: 'flex', gap: '24px', flexWrap: 'wrap'}}, [
      past.render({mode: 'single', min: `${year - 3}-02-03` as ISODateString, max: `${year - 3}-05-19` as ISODateString}),
      future.render({mode: 'single', min: `${year + 3}-08-11` as ISODateString, max: `${year + 3}-11-24` as ISODateString}),
    ]);
  }, 'Min/max window away from today'),
  example('WithDateConstraints', {mode: 'single', focusDate: january, min: '2026-01-10', max: '2026-01-25'}),
  example('WeekdaysOnly', {mode: 'single', focusDate: january, dateConstraints: weekdays}),
  example('WithWeekNumbers', {mode: 'single', focusDate: january, hasWeekNumbers: true}),
  example('MondayStart', {mode: 'single', focusDate: january, weekStartsOn: 1}),
  example('RTL', {mode: 'single', focusDate: january}, null, rtl),
  example('RTLRange', {mode: 'range', focusDate: january}, range, rtl),
  calendarStory('AllVariations', action => {
    const single = calendarSelection(null, action, 'Single date changed');
    const span = calendarSelection(null, action, 'Range changed');
    const constrained = calendarSelection(null, action, 'Constrained date changed');
    return () => {
      const singleValue = single.value.value as ISODateString | null;
      const rangeValue = span.value.value as DateRange | null;
      const constrainedValue = constrained.value.value as ISODateString | null;
      return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '32px'}}, [
        displayedValue('Single Date Selection', single.render({mode: 'single', focusDate: january}),
          `Selected: ${singleValue ?? 'None'}`),
        displayedValue('Range Selection (Two Months)', span.render({mode: 'range', focusDate: january, numberOfMonths: 2}),
          `Range: ${rangeValue ? `${rangeValue.start} to ${rangeValue.end}` : 'None selected'}`),
        displayedValue('Weekdays Only with Week Numbers',
          constrained.render({mode: 'single', focusDate: january, hasWeekNumbers: true, dateConstraints: weekdays}),
          `Selected: ${constrainedValue ?? 'None'}`),
      ]);
    };
  }),
  example('ThemedSelectedAndTodayRing', {mode: 'range'}, null,
    calendar => h(Theme, {theme: markerTheme, mode: 'light'}, {default: () => calendar})),
  example('ThemedNavAndSelectedRing', {mode: 'single', focusDate: january}, '2026-01-15',
    calendar => h(Theme, {theme: navRingTheme, mode: 'light'}, {default: () => calendar})),
];

export default stories;
