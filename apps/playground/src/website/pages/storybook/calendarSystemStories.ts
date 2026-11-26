// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type CSSProperties} from 'vue';
import {Calendar, type CalendarSystem, type ISODateString} from '@syntrofic/core/Calendar';
import {InternationalizationProvider, getLocaleDirection, type Locale} from '@syntrofic/core/i18n';
import {PowerSearch, type PowerSearchConfig, type PowerSearchFilter} from '@syntrofic/core/PowerSearch';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {calendarSelection, calendarStory} from './calendarStorySupport';
import type {Fixture} from './storyCatalog';

interface CalendarCase {
  title: string;
  locale: Locale;
  calendar?: CalendarSystem;
  componentCalendar?: CalendarSystem;
  value: ISODateString;
  numberOfMonths?: 1 | 2;
  weekStartsOn?: 'sun' | 'mon' | 'sat';
}

const panel: CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', alignItems: 'flex-start',
};
const selected = '2026-10-30';
const instant = '2026-10-30T12:00:00Z';
const formats = ['date', 'date_long', 'date_weekday', 'date_time', 'system_date_time'] as const;

function example(name: string, data: CalendarCase): Fixture {
  return calendarStory(name, action => {
    const calendar = calendarSelection(data.value, action);
    return () => h(InternationalizationProvider, {locale: data.locale, calendar: data.calendar}, {default: () =>
      h('section', {'aria-label': data.title, style: panel}, [
        h(Heading, {level: 2}, () => data.title),
        h('div', {dir: getLocaleDirection(data.locale)}, [
          calendar.render({
            calendar: data.componentCalendar,
            numberOfMonths: data.numberOfMonths,
            weekStartsOn: data.weekStartsOn,
          }),
        ]),
        h(Text, {}, () => ['value: ', h('code', {'data-testid': 'value'}, String(calendar.value.value ?? ''))]),
      ]),
    });
  });
}

const formatterConfig: PowerSearchConfig = {
  name: 'Dates',
  fields: [{
    key: 'created', label: 'Created', defaultOperator: 'after',
    operators: [{key: 'after', label: 'after', value: {type: 'date_absolute'}}],
  }],
};
const formatterFilters: PowerSearchFilter[] = [{
  field: 'created', operator: 'after',
  value: {type: 'date_absolute', unixSeconds: Date.parse(instant) / 1000},
}];

function formattedDates(title: string, locale: Locale) {
  return h(InternationalizationProvider, {locale, calendar: 'persian'}, {default: () =>
    h('section', {'aria-label': title, dir: getLocaleDirection(locale), style: panel}, [
      h(Heading, {level: 2}, () => title),
      ...formats.map(format => h(Text, {key: format}, () => [
        h('code', format), ': ',
        h(Timestamp, {value: instant, format, 'data-testid': `timestamp-${format}`}),
      ])),
      h('div', {style: {width: '360px'}}, [
        h(PowerSearch, {config: formatterConfig, filters: formatterFilters, timezoneID: 'UTC', onChange: () => {}}),
      ]),
      h(Calendar, {value: selected}),
    ]),
  });
}

const stories: readonly Fixture[] = [
  example('PersianFarsi', {
    title: 'Persian, fa-IR', locale: 'fa-IR', calendar: 'persian', value: selected, weekStartsOn: 'sat',
  }),
  example('PersianEnglish', {
    title: 'Persian calendar, English', locale: 'en', calendar: 'persian', value: selected, weekStartsOn: 'sat',
  }),
  example('LocaleKeywordStaysGregorian', {
    title: 'fa-IR-u-ca-persian, no calendar', locale: 'fa-IR-u-ca-persian', value: selected, weekStartsOn: 'sat',
  }),
  example('LocaleAloneStaysGregorian', {
    title: 'fa-IR, no calendar', locale: 'fa-IR', value: selected, weekStartsOn: 'sat',
  }),
  example('ComponentCalendarOverProvider', {
    title: 'Gregorian Calendar in a Persian provider', locale: 'fa-IR', calendar: 'persian',
    componentCalendar: 'gregory', value: selected, weekStartsOn: 'sat',
  }),
  example('HebrewLeapYear', {
    title: 'Hebrew leap year', locale: 'en', calendar: 'hebrew', value: '2024-03-01', numberOfMonths: 2,
  }),
  example('JapaneseEraChange', {
    title: 'Japanese era change', locale: 'ja-JP', calendar: 'japanese', value: '2019-04-30', numberOfMonths: 2,
  }),
  example('ChineseLeapMonth', {
    title: 'Chinese leap second month', locale: 'zh-CN', calendar: 'chinese',
    value: '2023-03-01', numberOfMonths: 2, weekStartsOn: 'mon',
  }),
  example('EthiopicThirteenthMonth', {
    title: 'Ethiopic thirteenth month', locale: 'am-ET', calendar: 'ethiopic', value: '2026-09-08', numberOfMonths: 2,
  }),
  example('IslamicUmmAlQura', {
    title: 'Islamic (Umm al-Qura), ar-SA', locale: 'ar-SA', calendar: 'islamic-umalqura',
    value: selected, weekStartsOn: 'sat',
  }),
  example('BuddhistThai', {
    title: 'Buddhist, th-TH', locale: 'th-TH', calendar: 'buddhist', value: selected,
  }),
  example('Iso8601', {
    title: 'ISO 8601, English', locale: 'en', calendar: 'iso8601', value: selected, weekStartsOn: 'mon',
  }),
  calendarStory('FormattedDatesPersian', () => () => h('div', {
    style: {display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)', alignItems: 'flex-start'},
  }, [
    formattedDates('Persian calendar, English', 'en'),
    formattedDates('Persian, fa-IR', 'fa-IR'),
  ])),
];

export default stories.map(story => ({
  ...story,
  rtlAudit: {D1: {applicable: false, reason: 'The calendar sets its own writing direction from the locale being demonstrated.'}},
}));
