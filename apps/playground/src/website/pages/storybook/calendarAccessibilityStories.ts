// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {calendarSelection, calendarStory} from './calendarStorySupport';
import type {Fixture} from './storyCatalog';

const focusDate = '2026-01-14';
const frame = {padding: '16px'};

function single(name: string, rtl = false, hasWeekNumbers = false) {
  return calendarStory(name, action => {
    const calendar = calendarSelection('2026-01-20', action);
    return () => h('div', {dir: rtl ? 'rtl' : 'ltr', style: frame}, [
      calendar.render({mode: 'single', numberOfMonths: 1, focusDate, hasWeekNumbers}),
    ]);
  });
}

const stories: readonly Fixture[] = [
  single('SingleSelected'),
  single('SingleRtl', true),
  single('SingleWeekNumbers', false, true),
  calendarStory('RangeTwoMonths', action => {
    const calendar = calendarSelection({start: '2026-01-20', end: '2026-01-22'}, action);
    return () => h('div', {dir: 'ltr', style: frame}, [
      calendar.render({mode: 'range', numberOfMonths: 2, focusDate}),
    ]);
  }),
];

export default stories;
