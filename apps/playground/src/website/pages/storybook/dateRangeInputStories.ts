// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue compositions adapted from Astryx v0.7.17 Core/DateRangeInput stories.

import {defineComponent, h, shallowRef} from 'vue';
import {DateRangeInput, type DateRange, type DateRangeInputProps, type DateRangePreset} from '@syntrofic/core/DateRangeInput';
import {InternationalizationProvider, type CalendarSystem} from '@syntrofic/core/i18n';
import {Text} from '@syntrofic/core/Text';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import type {Fixture, StoryViewportOption} from './storyCatalog';
import {calendarDialog} from './calendarStoryReplay';
import {storyButton, waitForStoryElement} from './storyInteractions';
import {authoredRangeFields, column, dateFieldsStory, dateFieldStory, dateFieldStylingStory, rangeFieldMappings} from './dateFieldStoryHelpers';

function daysAgo(days: number): DateRange['start'] {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10) as DateRange['start'];
}

function monthStart(): DateRange['start'] {
  const date = new Date();
  date.setDate(1);
  return date.toISOString().slice(0, 10) as DateRange['start'];
}

const recentRange = (): DateRange => ({start: daysAgo(7), end: daysAgo(0)});
const march: DateRange = {start: '2026-03-10', end: '2026-03-20'};
const presetRanges: readonly DateRangePreset[] = [
  ...[1, 3, 7, 14, 30].map(days => ({
    label: `Last ${days} ${days === 1 ? 'day' : 'days'}`,
    getRange: () => ({start: daysAgo(days), end: daysAgo(0)}),
  })),
  {label: 'This month', getRange: () => ({start: monthStart(), end: daysAgo(0)})},
];
const missingRange = {type: 'error', message: 'Please select a date range'} as const;
const rangeControls = {
  isLabelHidden: false, placeholder: undefined, description: undefined, disabledMessage: undefined,
  isOptional: false, isRequired: false, isDisabled: false, size: 'md', hasClear: true, numberOfMonths: 2,
} satisfies Partial<DateRangeInputProps>;

const story = (name: string, props: DateRangeInputProps, play?: Fixture['play']): Fixture => ({
  ...dateFieldStory(name, {...rangeControls, value: null, ...props}, play),
  argMappings: rangeFieldMappings,
  fullscreenArgs: ['label', ...Object.keys(rangeControls), ...authoredRangeFields(props)],
});

const iconTheme = defineTheme({
  name: 'date-range-input-icon-demo',
  components: {
    'input-clear-icon': {
      base: {
        width: '12px', height: '12px', fontSize: '12px', color: 'var(--color-icon-secondary)',
        ':hover': {color: 'var(--color-accent)'},
      },
    },
    'date-range-input-toggle-icon': {
      base: {width: '14px', height: '14px', fontSize: '14px', color: 'var(--color-accent)'},
    },
  },
});

const ThemedIcons = defineComponent({
  name: 'DateRangeInputThemedIcons',
  emits: {action: (_name: string, _value: DateRange | null) => true},
  setup(_, {emit}) {
    const value = shallowRef<DateRange | null>(recentRange());
    return () => h(Theme, {theme: iconTheme, mode: 'light'}, {default: () =>
      h('div', {style: {width: '320px'}}, [h(DateRangeInput, {
        label: 'Icons themed (12px clear w/ hover, 14px accent toggle)', value: value.value, hasClear: true,
        onChange: (next: DateRange | null) => {
          value.value = next;
          emit('action', 'Change', next);
        },
      })]),
    });
  },
});

const calendarFields = [
  {id: 'en-persian', locale: 'en', calendar: 'persian', label: 'Stay', dir: 'ltr'},
  {id: 'fa-persian', locale: 'fa-IR', calendar: 'persian', label: 'اقامت', dir: 'rtl'},
  {id: 'he-hebrew', locale: 'he', calendar: 'hebrew', label: 'שהייה', dir: 'rtl'},
  {id: 'th-buddhist', locale: 'th-TH', calendar: 'buddhist', label: 'การเข้าพัก', dir: 'ltr'},
] satisfies readonly {id: string; locale: string; calendar: CalendarSystem; label: string; dir: 'ltr' | 'rtl'}[];

const CalendarSystems = defineComponent({
  name: 'DateRangeInputCalendarSystems',
  emits: {action: (_name: string, _value: DateRange | null) => true},
  setup(_, {emit}) {
    const values = calendarFields.map(() => shallowRef<DateRange | null>({start: '2026-10-30', end: '2026-11-02'}));
    return () => h('div', {style: {...column, gap: '24px'}}, calendarFields.map((field, index) => {
      const value = values[index];
      return h(InternationalizationProvider, {key: field.id, locale: field.locale}, {default: () => h('div', {
        dir: field.dir, lang: field.locale, 'data-calendar-field': field.id, style: {...column, gap: '4px'},
      }, [
        h(DateRangeInput, {
          label: field.label, calendar: field.calendar, width: 360, value: value.value,
          onChange: (next: DateRange | null) => {
            value.value = next;
            emit('action', field.label, next);
          },
        }),
        h(Text, {type: 'supporting', color: 'secondary'}, () => h('code', {'data-value': ''},
          `value: ${value.value == null ? '—' : `${value.value.start} – ${value.value.end}`}`,
        )),
      ])});
    }));
  },
});

const parts = [
  {name: 'standalone', caption: 'Standalone'},
  {name: 'form-layout', caption: 'horizontal-labels FormLayout', context: 'form'},
] as const;

const disabledPresetReplay: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const toggle = await waitForStoryElement(canvas, signal, () => storyButton(canvas, 'Open calendar'));
  toggle.click();
  await waitForStoryElement(canvas, signal, () => {
    const field = canvas.querySelector<HTMLElement>('button[aria-haspopup="dialog"][aria-expanded="true"]');
    const dialog = calendarDialog(field);
    const constrainedPreset = Array.from(dialog?.querySelectorAll('button[aria-disabled="true"]') ?? [])
      .find(button => button.textContent?.trim() === 'Last 3 days');
    return constrainedPreset ? dialog : undefined;
  });
};

const rangeReflowViewports = [
  {id: 'rangePhone', label: 'Phone (390 × 844)', width: 390, height: 844},
  {id: 'rangeShortPhone', label: 'Short phone (390 × 664)', width: 390, height: 664},
  {id: 'rangeSideBySide', label: 'One month (440 × 800)', width: 440, height: 800},
  {id: 'rangeDesktop', label: 'Desktop (1024 × 768)', width: 1024, height: 768},
] satisfies readonly StoryViewportOption[];

function fitsInside(inner: DOMRect, outer: DOMRect) {
  return inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 &&
    inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5;
}

const replayPresetReflow: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('Expected a calendar canvas window');
  const trigger = await waitForStoryElement(canvas, signal, () =>
    canvas.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]'),
  );
  trigger.click();
  const dialog = await waitForStoryElement(canvas, signal, () => calendarDialog(trigger));
  const presets = await waitForStoryElement(canvas, signal, () =>
    Array.from(dialog.querySelectorAll<HTMLElement>('[role="group"]'))
      .find(group => /preset/i.test(group.getAttribute('aria-label') ?? '') && group.getClientRects().length),
  );
  const grids = Array.from(dialog.querySelectorAll<HTMLElement>('[role="grid"]')).filter(grid => grid.getClientRects().length);
  const [firstGrid] = grids;
  if (!firstGrid) throw new Error('Expected a calendar grid');
  const matchesViewport = rangeReflowViewports.find(option => option.width === view.innerWidth && option.height === view.innerHeight);
  if (!matchesViewport) return;

  if (matchesViewport.id === 'rangeShortPhone') {
    const lastGrid = grids.at(-1)!;
    lastGrid.scrollIntoView({block: 'end', behavior: 'instant'});
    await waitForStoryElement(canvas, signal, () => {
      const bounds = dialog.getBoundingClientRect();
      return bounds.top >= 0 && bounds.bottom <= 664 && fitsInside(lastGrid.getBoundingClientRect(), bounds)
        ? lastGrid : undefined;
    });
    return;
  }

  const bounds = dialog.getBoundingClientRect();
  const presetBounds = presets.getBoundingClientRect();
  if (matchesViewport.id === 'rangePhone') {
    for (const grid of grids) {
      const gridBounds = grid.getBoundingClientRect();
      if (!fitsInside(gridBounds, bounds) || presetBounds.bottom > gridBounds.top + 0.5) {
        throw new Error('Expected the presets above the calendar and each month inside the picker');
      }
    }
    const next = Array.from(dialog.querySelectorAll('button')).find(button =>
      /next/i.test(button.getAttribute('aria-label') ?? ''),
    );
    if (!next || !fitsInside(next.getBoundingClientRect(), bounds)) {
      throw new Error('Expected Next month to stay inside the picker');
    }
    return;
  }

  const firstBounds = firstGrid.getBoundingClientRect();
  if (!fitsInside(firstBounds, bounds) || presetBounds.right > firstBounds.left + 0.5 ||
    (matchesViewport.id === 'rangeDesktop' && presetBounds.top >= firstBounds.top)) {
    throw new Error('Expected the presets and calendar to fit side by side');
  }
  const overflowing = [dialog, ...dialog.querySelectorAll('*')].some(element => {
    const style = view.getComputedStyle(element);
    return /auto|scroll/.test(style.overflowX + style.overflowY) &&
      (element.scrollHeight > element.clientHeight + 0.5 || element.scrollWidth > element.clientWidth + 0.5);
  });
  if (overflowing) throw new Error('Expected the side-by-side picker to fit without scrolling');
};

const stories: readonly Fixture[] = [
  story('Default', {label: 'Date range'}),
  story('WithValue', {label: 'Report period', value: march}),
  story('WithPresets', {label: 'Date range', presets: presetRanges}),
  {
    ...story('WithPresetsAndValue', {label: 'Analytics period', presets: presetRanges, value: recentRange()}, replayPresetReflow),
    viewportOptions: rangeReflowViewports,
  },
  story('WithDisabledPresets', {label: 'Constrained analytics period', presets: presetRanges, maxRangeSpan: 1},
    disabledPresetReplay),
  story('WithDescription', {label: 'Coverage period', description: 'Select the start and end dates for the report'}),
  story('WithMinMax', {label: 'Booking dates', min: '2026-03-01', max: '2026-06-30', description: 'Available: Mar 1 – Jun 30, 2026'}),
  story('MaxRangeSpan', {label: 'Reporting period', maxRangeSpan: 7, description: 'Pick a start date, then any end within a 7-day window'}),
  story('RangeSpanBounds', {label: 'Stay', minRangeSpan: 2, maxRangeSpan: 30, description: 'At least 2 and at most 30 days'}),
  story('Optional', {label: 'Filter by date', isOptional: true}),
  story('Required', {label: 'Coverage period', isRequired: true}),
  story('Disabled', {label: 'Locked range', value: march, isDisabled: true}),
  story('DisabledWithMessage', {label: 'Reporting period', isDisabled: true, disabledMessage: 'You need the Editor role to change this'}),
  dateFieldsStory<DateRangeInputProps>('SizeVariants', DateRangeInput, [
    {label: 'Small (28px)', value: null, size: 'sm'},
    {label: 'Medium (32px)', value: null, size: 'md'},
    {label: 'Large (36px)', value: null, size: 'lg'},
  ], {...column, maxWidth: '340px'}),
  story('SingleMonth', {label: 'Date range', numberOfMonths: 1}),
  story('WithErrorStatus', {label: 'Date range', status: missingRange}),
  story('WithWarningStatus', {label: 'Date range', value: {start: '2026-03-01', end: '2026-06-30'}, status: {type: 'warning', message: 'Range exceeds 90 days'}}),
  story('NoClear', {label: 'Required range', value: march, hasClear: false}),
  dateFieldsStory<DateRangeInputProps>('AllVariations', DateRangeInput, [
    {label: 'Default', value: null},
    {label: 'With value', value: march},
    {label: 'With presets', value: null, presets: presetRanges},
    {label: 'Disabled', value: march, isDisabled: true},
    {label: 'With error', value: null, status: {type: 'error', message: 'Date range is required'}},
  ], {...column, maxWidth: '340px'}),
  dateFieldsStory<DateRangeInputProps>('StatusVariantComparison', DateRangeInput, [
    {label: 'Attached (default)', value: null, status: missingRange},
    {label: 'Detached', value: null, status: missingRange, statusVariant: 'detached'},
  ], {...column, width: '320px', gap: '24px'}),
  {name: 'ThemedIcons', view: ThemedIcons},
  dateFieldStylingStory(DateRangeInput, {label: 'Stay', value: null}, parts, parts),
  {name: 'CalendarSystems', view: CalendarSystems},
];

export default stories;
