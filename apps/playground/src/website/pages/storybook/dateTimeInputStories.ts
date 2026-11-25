// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue compositions adapted from Astryx v0.7.17 Core/DateTimeInput stories.

import {defineComponent, h, shallowRef, type VNode, type VNodeChild} from 'vue';
import {DateTimeInput, type DateTimeInputProps, type ISODateTimeString} from '@syntrofic/core/DateTimeInput';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import {Text} from '@syntrofic/core/Text';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {authoredRangeFields, column, dateFieldsStory, dateFieldStory, dateFieldStylingStory, hourFormatControls,
  pickerSurfaceControls, rangeFieldMappings} from './dateFieldStoryHelpers';
import {replayClearedCalendar} from './calendarStoryReplay';

type DateTimeArgs = Omit<DateTimeInputProps, 'value' | 'min' | 'max'> & {
  value?: string;
  min?: string;
  max?: string;
};
const dateTimeControls = {
  value: undefined, size: 'md', placeholder: undefined, description: undefined, disabledMessage: undefined,
  isLabelHidden: false, isOptional: false, isRequired: false, isDisabled: false,
  hasSeconds: false, hasClear: false, numberOfMonths: 1, timeIncrement: 1,
} satisfies Partial<DateTimeArgs>;
const surfaceControls = pickerSurfaceControls();
const story = (name: string, props: DateTimeArgs, play?: Fixture['play']): Fixture => ({
  ...dateFieldStory(name, {
    ...dateTimeControls, ...props, hourFormat: props.hourFormat ?? 'locale',
    presentation: props.presentation ?? 'default', nativePicker: props.nativePicker ?? 'default',
  }, play),
  argOptions: {...hourFormatControls.argOptions, ...surfaceControls.argOptions},
  argMappings: {...hourFormatControls.argMappings, ...surfaceControls.argMappings, ...rangeFieldMappings},
  fullscreenArgs: ['label', ...Object.keys(dateTimeControls), ...authoredRangeFields(props),
    ...(props.timeOptionInterval === undefined ? [] : ['timeOptionInterval'])],
});
const afternoon = '2026-03-15T14:30';
const morning = '2026-03-15T09:00';
const businessHours = {min: morning, max: '2026-03-15T17:00'};
const sizeLayout = {...column, maxWidth: '460px'};

function wrappedField(
  name: string, props: DateTimeArgs, wrap: (field: VNode, value: string | undefined) => VNodeChild,
): Fixture {
  return {
    name,
    view: defineComponent({
      name: `${name}DateTimeStory`,
      emits: {action: (_label: string, _value: string | undefined) => true},
      setup(_, {emit}) {
        const value = shallowRef(props.value);
        return () => wrap(h(DateTimeInput, {
          ...props,
          min: props.min as ISODateTimeString | undefined,
          max: props.max as ISODateTimeString | undefined,
          value: value.value as ISODateTimeString | undefined,
          onChange: (next: string | undefined) => {
            value.value = next;
            emit('action', 'Change', next);
          },
        }), value.value);
      },
    }),
  };
}

const NarrowContainer = defineComponent({
  name: 'DateTimeInputNarrowContainerStory',
  inheritAttrs: false,
  emits: {action: (_label: string, _value: string | undefined, _field: string) => true},
  setup(_, {attrs, emit}) {
    return () => h('div', {style: {width: '320px', maxWidth: '100%'}}, [h(DateTimeInput, {
      ...(attrs as unknown as DateTimeInputProps),
      onChange: (value: string | undefined) => emit('action', 'Change', value, 'value'),
    })]);
  },
});

const clearedSelection = replayClearedCalendar({
  getInput: canvas => canvas.querySelector<HTMLInputElement>('input[aria-haspopup="dialog"]'),
  clearLabel: 'Clear Meeting time',
  date: '2026-03-20',
});

const segmentTheme = defineTheme({
  name: 'date-time-input-segments-demo',
  components: {
    'date-time-input-date-segment': {base: {borderColor: 'var(--color-accent)'}},
    'date-time-input-time-segment': {base: {backgroundColor: 'var(--color-background-muted)'}},
  },
});
const popoverPart = {name: 'popover', caption: 'presentation="popover"', presentation: 'popover'};
const formPart = {name: 'form-layout', caption: 'horizontal-labels FormLayout', context: 'form'} as const;

const stories: readonly Fixture[] = [
  story('Default', {label: 'Meeting time', placeholder: 'Select a date'}),
  {...story('NarrowContainer', {label: 'Meeting time', hasClear: true, value: afternoon}), view: NarrowContainer},
  story('WithValue', {label: 'Event time', value: afternoon}),
  dateFieldsStory<DateTimeArgs>('NativePickerModes', DateTimeInput, [
    {label: "presentation='adaptive-native' (default)", presentation: 'adaptive-native', value: afternoon,
      description: 'Native date and compatible time controls on a coarse primary pointer'},
    {label: "presentation='native'", presentation: 'native',
      description: 'Native date and compatible time controls on every pointer type'},
    {label: "presentation='adaptive-bottom-sheet'", presentation: 'adaptive-bottom-sheet',
      description: 'Astryx bottom sheet on coarse pointers; calendar popover on fine pointers'},
  ], column, true),
  story('TwentyFourHourFormat', {label: 'Appointment', value: afternoon, hourFormat: '24h'}),
  story('WithSeconds', {label: 'Log timestamp', value: '2026-03-15T14:30:45', hasSeconds: true}),
  story('WithDescription', {label: 'Deadline', description: 'When is this task due?', placeholder: 'Select deadline'}),
  story('WithClearButton', {label: 'Start time', value: morning, hasClear: true}),
  story('ClearedCalendarSelection', {
    label: 'Meeting time', value: morning, hasClear: true, min: '2026-03-01T00:00', max: '2026-03-31T23:59', presentation: 'popover',
  }, clearedSelection),
  story('WithMinMax', {label: 'Appointment', ...businessHours, description: 'Available: Mar 15, 9 AM - 5 PM'}),
  story('WithTimeIncrement', {label: 'Time slot', value: morning, timeIncrement: 15, description: 'Use arrow keys to change by 15 minutes'}),
  story('WithTimeOptions', {label: 'Meeting time', value: morning, timeOptionInterval: 30, description: 'Pick from half-hour slots, or type any time'}),
  story('WithHourlyTimeOptions', {label: 'Office hours', ...businessHours, value: '2026-03-15T13:00', timeOptionInterval: 60, description: 'Hourly slots, trimmed to 9 AM - 5 PM'}),
  story('Optional', {label: 'Preferred time', isOptional: true, placeholder: 'Select a date (optional)'}),
  story('Required', {label: 'Start time', isRequired: true}),
  story('Disabled', {label: 'Locked time', value: '2026-03-15T10:00', isDisabled: true}),
  story('DisabledWithMessage', {label: 'Meeting time', isDisabled: true, disabledMessage: 'You need the Editor role to change this'}),
  dateFieldsStory<DateTimeArgs>('SizeVariants', DateTimeInput, [
    {label: 'Small (28px)', placeholder: 'Small size', size: 'sm'},
    {label: 'Medium (32px)', placeholder: 'Medium size (default)', size: 'md'},
    {label: 'Large (36px)', placeholder: 'Large size', size: 'lg'},
  ], sizeLayout),
  story('TwoMonthCalendar', {label: 'Travel departure', numberOfMonths: 2, presentation: 'adaptive-bottom-sheet'}),
  story('WithErrorStatus', {label: 'Event time', value: afternoon, status: {type: 'error', message: 'This time slot is not available'}}),
  story('WithWarningStatus', {label: 'Meeting time', value: '2026-03-15T07:00', status: {type: 'warning', message: 'Early morning meeting - are you sure?'}}),
  story('WithSuccessStatus', {label: 'Scheduled time', value: '2026-03-15T10:00', status: {type: 'success', message: 'Time slot is available'}}),
  dateFieldsStory<DateTimeArgs>('AllVariations', DateTimeInput, [
    {label: 'Default', placeholder: 'Select a date'},
    {label: 'With value (12h)', value: afternoon},
    {label: '24-hour format', value: afternoon, hourFormat: '24h'},
    {label: 'With description', description: 'Pick your preferred datetime'},
    {label: 'Disabled', value: '2026-03-15T10:00', isDisabled: true},
    {label: 'With error', value: '2026-03-15T22:00', status: {type: 'error', message: 'Invalid datetime selection'}},
  ], sizeLayout),
  wrappedField('ThemedSegments', {
    label: 'Themed segments', description: 'Date segment gets an accent border; time segment a muted fill.',
  }, field => h(Theme, {theme: segmentTheme, mode: 'light'}, {default: () => field})),
  dateFieldStylingStory(DateTimeInput, {label: 'Starts'}, [
    popoverPart,
    {name: 'native', caption: 'presentation="native"', presentation: 'native'},
    {name: 'bottom-sheet', caption: 'presentation="bottom-sheet"', presentation: 'bottom-sheet'},
    formPart,
  ], [popoverPart, formPart]),
  wrappedField('CalendarSystems', {label: 'Appointment', value: '2026-11-02T09:30'}, (field, value) =>
    h(InternationalizationProvider, {locale: 'en', calendar: 'persian'}, {default: () => h('div', {
      'data-calendar-field': 'en-persian', style: {...column, gap: '4px'},
    }, [
      field,
      h(Text, {type: 'supporting', color: 'secondary'}, () => h('code', {'data-value': ''}, `value: ${value ?? '—'}`)),
    ])}),
  ),
];

export default stories;
