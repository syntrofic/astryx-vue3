// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type CSSProperties, type VNode} from 'vue';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import {Text, type TextProps} from '@syntrofic/core/Text';
import {Timestamp, type TimestampFormat, type TimestampProps, type TimestampTooltipEntry} from '@syntrofic/core/Timestamp';
import type {Fixture} from './storyCatalog';

const date = '2026-02-19T17:00:00Z';
const secondsInDay = 86_400;
const relativeOffsets = [-5, -120, -3600, -secondsInDay, -259200, -90 * secondsInDay, -730 * secondsInDay];
const systemFormats = ['system_date', 'system_date_time', 'system_time'] as const;

function story(name: string, render: () => VNode, title?: string): Fixture {
  return {name, title, view: defineComponent({name, setup: () => render})};
}

const timestampControls = {
  format: 'auto', type: 'supporting', color: 'secondary',
  hasTooltip: true, isTimezoneShown: false, isLive: false,
} satisfies Partial<TimestampProps>;

function args(name: string, props: TimestampProps): Fixture {
  return {
    name, props: {...timestampControls, ...props}, view: Timestamp,
    fullscreenArgs: ['value', ...Object.keys(timestampControls),
      ...(props.size ? ['size'] : []), ...(props.weight ? ['weight'] : [])],
  };
}

function timestamp(props: Partial<TimestampProps> = {}) {
  return h(Timestamp, {value: date, ...props});
}

function text(content: string, props: TextProps = {type: 'supporting', color: 'secondary'}) {
  return h(Text, props, {default: () => content});
}

function column(children: VNode[], style: CSSProperties = {}) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '8px', ...style}}, children);
}

function relative(offsets: readonly number[], format: 'relative' | 'relative_short') {
  const now = Date.now() / 1000;
  return column(offsets.map(offset => timestamp({value: now + offset, format})), {alignItems: 'flex-start'});
}

const thresholdRows = [
  ['Present clamp · 5 seconds ago', -5],
  ['Past seconds begin · 10 seconds ago', -10],
  ['Past minutes begin · 60 seconds ago', -60],
  ['Past hours begin · 1 hour ago', -3600],
  ['Past days begin · 1 day ago', -secondsInDay],
  ['Past months begin · 30 days ago', -30 * secondsInDay],
  ['Past years begin · 365 days ago', -365 * secondsInDay],
  ['Future skew clamp · 30 seconds', 30],
  ['Future seconds begin · 31 seconds', 31],
  ['Future minutes begin · 60 seconds', 60],
  ['Future hours begin · 1 hour', 3600],
  ['Future days begin · 1 day', secondsInDay],
  ['Future months begin · 30 days', 30 * secondsInDay],
  ['Future years begin · 365 days', 365 * secondsInDay],
] as const;

function thresholds(locale: string) {
  const now = Date.now() / 1000;
  return h(InternationalizationProvider, {locale}, {default: () => h('div', {style: {width: '680px'}}, [
    text('Relative-time transition points', {type: 'large', weight: 'bold'}),
    text(`Provider locale: ${locale}`, {type: 'supporting', color: 'secondary', display: 'block'}),
    h('div', {style: {
      display: 'grid', gridTemplateColumns: 'minmax(280px, 1fr) minmax(160px, auto)',
      gap: '10px 32px', marginTop: '20px',
    }}, thresholdRows.map(([label, offset]) => h('div', {key: label, style: {display: 'contents'}}, [
      text(label),
      timestamp({value: now + offset, format: 'relative', hasTooltip: false, type: 'body', color: 'primary'}),
    ]))),
  ])});
}

const local = {label: 'Local'};
const utc = {timezoneID: 'UTC', label: 'UTC'};
const tokyo = {timezoneID: 'Asia/Tokyo', format: 'date_time', label: 'Tokyo'} as const;
const systemUtc = {timezoneID: 'UTC', format: 'system_date_time', label: 'ISO (UTC)'} as const;

interface CardExample {
  label: string;
  format: TimestampFormat;
  entries: readonly TimestampTooltipEntry[];
}

function cards(examples: readonly CardExample[]) {
  return column(examples.map(({label, format, entries}) => h('div', {key: label}, [
    text(label), h('div', [timestamp({format, tooltipEntries: entries})]),
  ])), {gap: '32px'});
}

function labelled(label: string, props: Partial<TimestampProps>) {
  return h('div', {key: label}, [text(label, {type: 'label', color: 'secondary'}), timestamp(props)]);
}

function systemRows() {
  return systemFormats.map(format => labelled(`${format}: `, {format, type: 'code'}));
}

const fixtures: readonly Fixture[] = [
  args('Default', {value: '2026-03-25T12:00:00Z'}),
  story('RelativeFormat', () => relative(relativeOffsets, 'relative')),
  story('RelativeShortFormat', () => relative(relativeOffsets, 'relative_short')),
  story('RelativeThresholdsEnglish', () => thresholds('en-US'), 'Relative thresholds · English'),
  args('DateFormat', {value: date, format: 'date'}),
  args('DateLongFormat', {value: date, format: 'date_long'}),
  args('DateWeekdayFormat', {value: date, format: 'date_weekday'}),
  args('DateTimeFormat', {value: date, format: 'date_time'}),
  args('DateTimeWithTimezone', {value: date, format: 'date_time', isTimezoneShown: true}),
  story('ExplicitTimeZone', () => column(['UTC', 'America/Los_Angeles', 'Asia/Tokyo'].map(
    timezoneID => timestamp({format: 'date_time', timezoneID, isTimezoneShown: true}),
  )), 'Explicit time zone'),
  args('TimeFormat', {value: date, format: 'time'}),
  story('TooltipTimezones', () => cards([
    {
      label: 'Local + UTC, default format — hover or tab to the timestamp, then copy any row',
      format: 'relative',
      entries: [local, utc],
    },
    {
      label: 'Three labelled zones — the widest case the card holds',
      format: 'date',
      entries: [
        {timezoneID: 'America/New_York', format: 'date_time', label: 'New York'},
        {timezoneID: 'Europe/London', format: 'date_time', label: 'London'},
        tokyo,
      ],
    },
    {
      label: 'One zone, two formats — friendly line plus a machine-precise line',
      format: 'date_time',
      entries: [{format: 'full'}, {format: 'system_date_time', label: 'ISO'}],
    },
    {
      label: 'UTC only — an audit log that never shows local time',
      format: 'date_time',
      entries: [utc],
    },
  ]), 'Hover card — configuration examples'),
  story('CopyableHoverCard', () => cards([
    {
      label: 'Local, UTC, another zone, and Unix seconds — hover or tab, then copy any row',
      format: 'relative',
      entries: [local, utc, tokyo, systemUtc],
    },
    {
      label: 'A single UTC entry — one copyable row, on an absolute format that has no hover card of its own',
      format: 'date_time',
      entries: [utc],
    },
  ]), 'Copyable hover card'),
  story('PerEntryCopyable', () => cards([
    {
      label: 'Mixed: human-readable rows are read-only; only the machine value opts into a copy button',
      format: 'relative',
      entries: [local, utc, {...systemUtc, isCopyable: true}],
    },
    {
      label: 'Fully read-only card — no row opts in, so there is no copy button and no trailing action column',
      format: 'relative',
      entries: [local, utc],
    },
    {
      label: 'Single read-only row with no label — the value sits flush at the leading edge',
      format: 'relative',
      entries: [{}],
    },
  ]), 'Per-entry copyable'),
  story('SystemFormats', () => column(systemRows())),
  story('AllFormats', () => column([
    labelled('relative: ', {value: Date.now() / 1000 - 3600, format: 'relative'}),
    ...(['date', 'date_long', 'date_weekday', 'date_time', 'time'] as const).map(
      format => labelled(`${format}: `, {format}),
    ),
    ...systemRows(),
  ])),
  args('LiveUpdating', {value: Date.now() / 1000 - 5, format: 'relative', isLive: true}),
  story('TextTypes', () => column([
    timestamp({format: 'date_time', type: 'supporting'}),
    timestamp({format: 'date_time', type: 'body'}),
    timestamp({format: 'date_time', type: 'large'}),
    timestamp({format: 'date_time', type: 'label', weight: 'semibold'}),
  ])),
  story('Colors', () => column((['primary', 'secondary', 'disabled', 'accent'] as const).map(
    color => timestamp({format: 'date_time', color}),
  ))),
  story('AutoFormat', () => column([
    labelled('Recent (relative): ', {value: Date.now() / 1000 - 3600, format: 'auto'}),
    labelled('Old (date_time): ', {value: '2025-01-01T12:00:00Z', format: 'auto'}),
  ])),
  story('FutureDates', () => relative([60, 3600, secondsInDay], 'relative')),
];

export default fixtures;
