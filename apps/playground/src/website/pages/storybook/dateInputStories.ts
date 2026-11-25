// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, nextTick, ref, type CSSProperties, type VNode} from 'vue';
import type {ISODateString} from '@syntrofic/core/Calendar';
import {DateInput, type DateInputProps} from '@syntrofic/core/DateInput';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {InputGroup, InputGroupText} from '@syntrofic/core/InputGroup';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {calendarDialog, replayClearedCalendar} from './calendarStoryReplay';
import {authoredRangeFields, pickerSurfaceControls, rangeFieldMappings} from './dateFieldStoryHelpers';

type RecordChange = (value: ISODateString | undefined) => void;
type FieldProps = DateInputProps & Record<string, unknown>;

function field(props: FieldProps, value: ISODateString | undefined, change: RecordChange) {
  return h(DateInput, {...props, value, onChange: change});
}

function stack(children: VNode[], gap = 16, style: CSSProperties = {}) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: `${gap}px`, ...style}}, children);
}

function text(label: string, type: 'label' | 'supporting' = 'supporting') {
  return h(Text, {type}, {default: () => label});
}

function composed(name: string, setup: (record: RecordChange) => () => VNode, title?: string): Fixture {
  return {
    name,
    title,
    view: defineComponent({
      name,
      emits: ['action'],
      setup(_props, {emit}) {
        return setup(next => emit('action', 'Date changed', next));
      },
    }),
  };
}

interface FieldStoryOptions {
  value?: ISODateString;
  title?: string;
  layout?: (control: VNode) => VNode;
  reportDayFirst?: boolean;
  play?: Fixture['play'];
}

const dateControls = {
  isLabelHidden: false, placeholder: undefined, description: undefined, disabledMessage: undefined,
  isOptional: false, isRequired: false, isDisabled: false, size: 'md',
  numberOfMonths: 1, weekStartsOn: 0, format: 'date_long',
} satisfies Partial<DateInputProps>;
const surfaceControls = pickerSurfaceControls();

function single(name: string, props: FieldProps, options: FieldStoryOptions = {}): Fixture {
  const defaults = {...dateControls, ...props, value: options.value ?? props.value ?? ''};
  return {
    name,
    title: options.title,
    props: {...defaults, presentation: props.presentation ?? 'default', nativePicker: props.nativePicker ?? 'default'},
    argOptions: surfaceControls.argOptions,
    argMappings: {...surfaceControls.argMappings, ...rangeFieldMappings},
    fullscreenArgs: ['label', 'value', ...Object.keys(dateControls), ...authoredRangeFields(props)],
    play: options.play,
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit}) {
        const reported = ref<string[]>([]);
        function change(next: ISODateString | undefined) {
          if (options.reportDayFirst) reported.value.push(String(next));
          emit('action', 'Date changed', next ?? '', 'value');
        }
        return () => {
          const value = attrs.value;
          const isoDate = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
            ? value as ISODateString : undefined;
          const control = field({...defaults, ...attrs}, isoDate, change);
          if (options.reportDayFirst) {
            return h(InternationalizationProvider, {locale: 'en-GB'}, {default: () => [
              control,
              h(Text, {'data-testid': 'reported'}, {default: () => reported.value.join(', ')}),
            ]});
          }
          return options.layout?.(control) ?? control;
        };
      },
    }),
  };
}

interface LocalizedDate {
  id?: string;
  locale: string;
  dir: 'ltr' | 'rtl';
  date: FieldProps;
  value?: ISODateString;
}

const calendarFields: readonly LocalizedDate[] = [
  {locale: 'fa-IR', dir: 'rtl', date: {calendar: 'persian', label: 'تاریخ شروع'}},
  {locale: 'he', dir: 'rtl', date: {calendar: 'hebrew', label: 'תאריך התחלה'}},
  {locale: 'ja-JP', dir: 'ltr', date: {calendar: 'japanese', label: '開始日'}},
  {locale: 'th-TH', dir: 'ltr', date: {calendar: 'buddhist', label: 'วันที่เริ่มต้น', min: '2020-01-01', max: '2030-12-31'}},
  {locale: 'en', dir: 'ltr', date: {calendar: 'hebrew', label: 'Start date (Hebrew calendar)'}},
];

const presentationFields: readonly LocalizedDate[] = [
  {...calendarFields[0]!, id: 'fa-persian'},
  {id: 'en-persian-native', locale: 'en', dir: 'ltr', date: {
    calendar: 'persian', label: 'Start date (Persian, presentation="native")', presentation: 'native',
  }},
  {id: 'en-hebrew-leap', locale: 'en', dir: 'ltr', value: '2024-02-15', date: {
    calendar: 'hebrew', label: 'Start date (Hebrew, a leap year)', min: '2020-01-01', max: '2030-12-31',
  }},
  {id: 'ja-japanese', locale: 'ja-JP', dir: 'ltr', date: {
    calendar: 'japanese', label: '開始日', min: '2015-01-01', max: '2030-12-31',
  }},
  {id: 'en-ethiopic-pagume', locale: 'en', dir: 'ltr', value: '2026-09-08', date: {
    calendar: 'ethiopic', label: 'Start date (Ethiopic, the thirteenth month)',
  }},
  {id: 'en-gregory', locale: 'en', dir: 'ltr', date: {calendar: 'gregory', label: 'Start date (Gregorian)'}},
];

function localized(name: string, rows: readonly LocalizedDate[]): Fixture {
  return composed(name, record => {
    const values = rows.map(row => ref<ISODateString | undefined>(row.value ?? '2026-11-02'));
    return () => stack(rows.map(({id, locale, dir, date}, index) => {
      const value = values[index]!;
      const key = id ?? `${locale}-${date.calendar}`;
      return h(InternationalizationProvider, {key, locale}, {default: () => h('div', {
        dir, lang: locale, 'data-calendar-field': key,
        style: {display: 'flex', flexDirection: 'column', gap: '4px'},
      }, [
        field({...date, width: 320}, value.value, next => {
          value.value = next;
          record(next);
        }),
        h(Text, {type: 'supporting', color: 'secondary'}, {default: () =>
          h('code', {'data-value': true}, `value: ${value.value ?? '—'}`),
        }),
      ])});
    }), 24);
  });
}

function shared(name: string, fields: readonly FieldProps[], title?: string, play?: Fixture['play']): Fixture {
  const fixture = composed(name, record => {
    const value = ref<ISODateString | undefined>('2026-03-21');
    return () => stack(fields.map(props => field({...props, key: props.label}, value.value, next => {
      value.value = next;
      record(next);
    })));
  }, title);
  return {...fixture, play};
}

function independent(name: string, fields: readonly FieldProps[], gap = 16, style?: CSSProperties): Fixture {
  return composed(name, record => {
    const values = fields.map(props => ref(props.value));
    return () => stack(fields.map((props, index) => {
      const value = values[index]!;
      return field({...props, key: props.label}, value.value, next => {
        value.value = next;
        record(next);
      });
    }), gap, style);
  });
}

const dateCombobox = (canvas: HTMLElement) => canvas.querySelector<HTMLInputElement>('input[role="combobox"]');

const openAudit: Fixture['play'] = async (canvas, signal) => {
  const input = dateCombobox(canvas);
  const view = canvas.ownerDocument.defaultView;
  if (!input || !view) throw new Error('DateInput audit fixture is missing its combobox');
  input.click();
  await new Promise<void>(resolve => view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())));
  if (signal.aborted) return;
  if (input.getAttribute('aria-expanded') !== 'true') {
    throw new Error('DateInput audit fixture did not open its calendar');
  }
  if (!calendarDialog(input)) throw new Error('DateInput audit fixture rendered no Calendar dialog');
};

const clearedSelection = replayClearedCalendar({
  getInput: dateCombobox,
  clearLabel: 'Clear Event date',
  date: '2026-04-15',
});

const clearIconTheme = defineTheme({
  name: 'input-clear-icon-demo',
  components: {'input-clear-icon': {base: {
    width: '12px', height: '12px', fontSize: '12px', color: 'var(--color-icon-secondary)',
    ':hover': {color: 'var(--color-accent)'},
  }}},
});
const toggleIconTheme = defineTheme({
  name: 'date-input-toggle-icon-demo',
  components: {'date-input-toggle-icon': {
    base: {width: '14px', height: '14px', fontSize: '14px', color: 'var(--color-icon-secondary)'},
    'state:expanded': {color: 'var(--color-accent)'},
  }},
});

function stylingParts() {
  const controlStyle = {outline: '2px dashed #c800ff', outlineOffset: '3px'};
  const containerStyle = {backgroundColor: 'rgba(0, 150, 255, 0.16)', padding: '8px', borderRadius: '8px'};
  function input(props: Partial<DateInputProps> = {}) {
    return h(DateInput, {label: 'Due date', controlStyle, ...props});
  }
  function row(id: string, label: string, field: VNode) {
    return h('div', {'data-parts-row': id, style: {display: 'grid', gap: '4px'}}, [text(label), field]);
  }
  function form(props?: Partial<DateInputProps>) {
    return h(FormLayout, {direction: 'horizontal-labels'}, {default: () => input(props)});
  }
  function group(props?: Partial<DateInputProps>) {
    return h(InputGroup, {label: 'Due date group'}, {default: () => [
      h(InputGroupText, {}, {default: () => 'At'}), input({...props, isLabelHidden: true}),
    ]});
  }
  return h('div', {style: {display: 'grid', gap: '24px', maxWidth: '360px'}}, [
    h('div', {style: {display: 'grid', gap: '12px'}}, [
      text('controlStyle', 'label'),
      row('control-popover', 'presentation="popover"', input({presentation: 'popover'})),
      row('control-native', 'presentation="native"', input({presentation: 'native'})),
      row('control-bottom-sheet', 'presentation="bottom-sheet"', input({presentation: 'bottom-sheet'})),
      row('control-form-layout', 'horizontal-labels FormLayout', form()),
      row('control-input-group', 'InputGroup', group()),
    ]),
    h('div', {style: {display: 'grid', gap: '12px'}}, [
      text('containerStyle and controlStyle', 'label'),
      row('container-popover', 'presentation="popover"', input({presentation: 'popover', containerStyle})),
      row('container-form-layout', 'horizontal-labels FormLayout', form({containerStyle})),
      row('container-input-group', 'InputGroup', group({containerStyle})),
    ]),
  ]);
}

const januaryDate = '2026-01-25';
const aprilDate = '2026-04-06';
const datePlaceholder = 'Select a date';
const unavailable = {type: 'error', message: 'This date is not available'} as const;

const replayInvalidDate: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const input = await waitForStoryElement(canvas, signal, () =>
    canvas.querySelector<HTMLInputElement>('input[role="combobox"], input[type="date"]'),
  );
  // The upstream case uses the popover text field, not the native picker.
  if (input.type !== 'text' || input.readOnly) return;
  const view = input.ownerDocument.defaultView;
  if (!view) throw new Error('Expected a window for the date input replay');
  input.focus();
  for (const key of 'tomorrowish') {
    if (signal.aborted) return;
    input.value += key;
    input.dispatchEvent(new view.Event('input', {bubbles: true}));
    await nextTick();
    if (input.getAttribute('aria-invalid') === 'true') throw new Error('The date was rejected before commit');
  }
  input.dispatchEvent(new view.KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
  await waitForStoryElement(canvas, signal, () => {
    const description = (input.getAttribute('aria-describedby') ?? '').split(/\s+/).map(id =>
      input.ownerDocument.getElementById(id)?.textContent ?? '',
    ).join(' ');
    return input.value === 'tomorrowish' && input.getAttribute('aria-invalid') === 'true' &&
      description.includes('Invalid date') ? input : undefined;
  });
};

const replayCalendarFocus: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const fields = await waitForStoryElement(canvas, signal, () => {
    const inputs = canvas.querySelectorAll<HTMLInputElement>('input[role="combobox"], input[type="date"]');
    return inputs.length >= 3 ? Array.from(inputs) : undefined;
  });
  const [first, second, third] = fields;
  if (!first || !second || !third || first.type !== 'text' || first.readOnly) return;
  const opened = () => first.getAttribute('aria-expanded') === 'true' ? first : undefined;
  first.focus();
  first.click();
  await waitForStoryElement(canvas, signal, opened);
  first.click();
  await waitForStoryElement(canvas, signal, opened);

  second.focus();
  second.click();
  await waitForStoryElement(canvas, signal, () =>
    first.getAttribute('aria-expanded') === 'false' && canvas.ownerDocument.activeElement === second ? second : undefined,
  );
  first.focus();
  first.click();
  await waitForStoryElement(canvas, signal, opened);
  third.focus();
  await waitForStoryElement(canvas, signal, () =>
    first.getAttribute('aria-expanded') === 'false' && canvas.ownerDocument.activeElement === third ? third : undefined,
  );
};

const fixtures: readonly Fixture[] = [
  single('Default', {label: 'Date', placeholder: datePlaceholder}, {play: replayInvalidDate}),
  single('WithValue', {label: 'Event date'}, {value: januaryDate}),
  single('DayFirstLocale', {label: 'Start date'}, {reportDayFirst: true}),
  single('MondayFirstWeek', {label: 'Date', placeholder: datePlaceholder, weekStartsOn: 'mon'}, {
    title: 'Week starts on Monday',
  }),
  shared('Formats', [
    {label: "Default (format='date_long')"},
    {label: "format='date'", format: 'date'},
    {label: "format='date_weekday'", format: 'date_weekday'},
    {label: "format='system_date'", format: 'system_date'},
    {label: 'Custom function', format: iso =>
      new Intl.DateTimeFormat('en-GB', {dateStyle: 'full'}).format(new Date(iso + 'T00:00')),
    },
  ], undefined, replayCalendarFocus),
  localized('CalendarSystems', calendarFields),
  localized('CalendarSystemPresentations', presentationFields),
  shared('NativePickerModes', [
    {
      label: "presentation='adaptive-native' (default)",
      description: 'Native picker on a coarse pointer; Astryx picker otherwise',
      presentation: 'adaptive-native',
    },
    {
      label: "presentation='native'",
      description: 'Native picker wherever the browser supports it',
      presentation: 'native',
    },
    {
      label: "presentation='adaptive-bottom-sheet'",
      description: 'Astryx picker on every pointer type',
      presentation: 'adaptive-bottom-sheet',
    },
  ], 'Native picker modes'),
  single('WithDescription', {
    label: 'Birthday', description: 'Enter your date of birth', placeholder: 'Select your birthday',
  }),
  single('WithHiddenLabel', {label: 'Date', isLabelHidden: true, placeholder: datePlaceholder}),
  single('Optional', {label: 'Preferred date', isOptional: true, placeholder: 'Select a date (optional)'}),
  single('Required', {label: 'Start date', isRequired: true, placeholder: 'Select a start date'}),
  single('Disabled', {label: 'Locked date', isDisabled: true}, {value: januaryDate}),
  single('DisabledWithMessage', {
    label: 'Event date', isDisabled: true, disabledMessage: 'You need the Editor role to change this',
  }),
  single('SmallSize', {label: 'Date', size: 'sm', placeholder: datePlaceholder}),
  single('WithMinMax', {
    label: 'Booking date', min: '2026-01-15', max: '2026-02-15',
    description: 'Available dates: Jan 15 - Feb 15, 2026', placeholder: 'Select a booking date',
  }),
  single('WithMaxDateInLayout', {
    label: 'End date', max: new Date().toISOString().slice(0, 10) as ISODateString,
    description: 'Max is today; open the calendar to verify the label does not turn grey when nav buttons are disabled',
    placeholder: 'Select an end date',
  }, {
    layout: control => h(Layout, {
      height: 'auto', content: h(LayoutContent, {}, {default: () => control}),
    }),
  }),
  single('TwoMonthCalendar', {label: 'Travel date', numberOfMonths: 2, placeholder: 'Select a travel date'}),
  single('WithErrorStatus', {label: 'Event date', status: unavailable}, {value: januaryDate}),
  single('WithWarningStatus', {
    label: 'Meeting date', status: {type: 'warning', message: 'This is a holiday - are you sure?'},
  }, {value: '2026-01-01'}),
  single('WithSuccessStatus', {
    label: 'Appointment date', status: {type: 'success', message: 'Date is available'},
  }, {value: '2026-02-10'}),
  single('OpenCalendarAudit', {label: 'Appointment date', presentation: 'popover'}, {
    value: januaryDate, play: openAudit,
  }),
  independent('AllVariations', [
    {label: 'Default', placeholder: datePlaceholder},
    {label: 'With value', value: januaryDate},
    {label: 'With description', description: 'Pick your preferred date', placeholder: datePlaceholder},
    {label: 'Optional field', isOptional: true, placeholder: 'Select a date (optional)'},
    {label: 'Required field', isRequired: true, placeholder: datePlaceholder},
    {label: 'Disabled', isDisabled: true, value: '2026-03-10'},
    {label: 'With error', value: januaryDate, status: {type: 'error', message: 'Invalid date selection'}},
  ], 16, {maxWidth: '300px'}),
  single('Clearable', {label: 'Event date', placeholder: datePlaceholder, hasClear: true}, {value: aprilDate}),
  single('ClearedCalendarSelection', {
    label: 'Event date', hasClear: true, min: '2026-04-01', max: '2026-04-30', presentation: 'popover',
  }, {value: aprilDate, play: clearedSelection}),
  single('ClearableWithStatus', {
    label: 'Deadline', hasClear: true, status: {type: 'error', message: 'Date is in the past'},
  }, {value: aprilDate}),
  independent('StatusVariantComparison', [
    {label: 'Attached (default)', value: januaryDate, status: unavailable},
    {label: 'Detached', value: januaryDate, status: unavailable, statusVariant: 'detached'},
  ], 24, {width: '280px'}),
  single('ThemedClearIcon', {label: 'Clear icon themed (12px, accent on hover)', hasClear: true}, {
    value: januaryDate,
    layout: control => h(Theme, {theme: clearIconTheme, mode: 'light'}, {default: () => control}),
  }),
  single('ThemedCalendarToggleIcon', {label: 'Calendar toggle icon themed (14px, accent when open)'}, {
    value: januaryDate,
    layout: control => h(Theme, {theme: toggleIconTheme, mode: 'light'}, {default: () => control}),
  }),
  composed('StylingParts', () => stylingParts),
  single('BottomSheetWideRange', {
    label: 'Date of birth', presentation: 'bottom-sheet', min: '1900-01-01', max: '2099-12-31',
  }, {value: '2026-03-15'}),
  single('BottomSheetNarrowRange', {
    label: 'Date of birth', presentation: 'bottom-sheet', min: '2026-01-01', max: '2027-12-31',
  }, {value: '2026-03-15'}),
];

export default fixtures;
