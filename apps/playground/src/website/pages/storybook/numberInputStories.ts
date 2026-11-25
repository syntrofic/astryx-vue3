// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type CSSProperties, type VNodeChild} from 'vue';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import type {Fixture} from './storyCatalog';
import {storyButton, waitForStoryElement} from './storyInteractions';
import {CurrencyDollarIcon, HashtagIcon} from './numberInputStoryIcons';

type Action = (label: string, value: unknown) => void;
type Value = number | null;
type NumberInputProps = InstanceType<typeof NumberInput>['$props'];
const column: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px'};
const standard: CSSProperties = {...column, maxWidth: '300px'};
const dollars = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
const german = new Intl.NumberFormat('de-DE');

const playNumberSteppers: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const input = await waitForStoryElement(canvas, signal, () => canvas.querySelector<HTMLInputElement>('[role="spinbutton"]'));
  const view = input.ownerDocument.defaultView;
  if (!view) throw new Error('Expected a NumberInput canvas window');
  const increment = storyButton(canvas, 'Increment Quantity');
  const decrement = storyButton(canvas, 'Decrement Quantity');
  if (view.matchMedia('(pointer: coarse)').matches) {
    if ([increment, decrement].some(button => button?.getClientRects().length)) {
      throw new Error('Expected steppers to stay hidden on a coarse pointer');
    }
  } else {
    if (!increment?.getClientRects().length || !decrement?.getClientRects().length) {
      throw new Error('Expected both number steppers to be visible');
    }
    increment.click();
    await waitForStoryElement(canvas, signal, () => input.value === '3' ? input : undefined);
    decrement.click();
    await waitForStoryElement(canvas, signal, () => input.value === '2' ? input : undefined);
  }

  const press = (key: string) => input.dispatchEvent(new view.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  input.focus();
  press('ArrowUp');
  await waitForStoryElement(canvas, signal, () => input.value === '3' ? input : undefined);
  press('ArrowDown');
  await waitForStoryElement(canvas, signal, () => input.value === '2' ? input : undefined);
  input.value = '7';
  input.dispatchEvent(new view.Event('input', {bubbles: true}));
  press('Enter');
  await waitForStoryElement(canvas, signal, () =>
    input.getAttribute('aria-valuenow') === '7' && input.getAttribute('inputmode') === 'decimal' ? input : undefined,
  );
};

const playWheelBehavior: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const inputs = await waitForStoryElement(canvas, signal, () => {
    const result = canvas.querySelectorAll<HTMLInputElement>('[role="spinbutton"]');
    return result.length === 2 ? result : undefined;
  });
  const enabled = inputs[0]!;
  const disabled = inputs[1]!;
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('Expected a NumberInput canvas window');
  const wheel = (input: HTMLInputElement) => {
    input.focus();
    const event = new view.WheelEvent('wheel', {bubbles: true, cancelable: true, deltaY: -100});
    input.dispatchEvent(event);
    return event.defaultPrevented;
  };
  if (!wheel(enabled)) throw new Error('Expected the enabled field to consume the wheel gesture');
  await waitForStoryElement(canvas, signal, () => enabled.value === '3' ? enabled : undefined);
  if (wheel(disabled) || disabled.value !== '2') {
    throw new Error('Expected the field with wheel stepping disabled to leave the wheel gesture alone');
  }
};

const numberInputControls = {
  value: null, size: 'md', placeholder: undefined, description: undefined,
  isLabelHidden: false, isOptional: false, isRequired: false, isDisabled: false, isReadOnly: false,
  disabledMessage: undefined, labelTooltip: undefined, status: undefined,
  min: undefined, max: undefined, step: undefined, units: undefined, autoComplete: undefined,
  isWheelEnabled: true, hasNumberSteppers: false, isIntegerOnly: false,
} satisfies Partial<NumberInputProps>;

function fixture(name: string, props: NumberInputProps, play?: Fixture['play']): Fixture {
  return {
    name,
    props: {...numberInputControls, ...props},
    fullscreenArgs: ['label', ...Object.keys(numberInputControls)],
    controlled: {onChange: 'value'},
    play,
  };
}

function story(name: string, setup: (action: Action) => () => VNodeChild, play?: Fixture['play']): Fixture {
  return {
    name, play,
    view: defineComponent({
      name: `NumberInput${name}`,
      emits: {action: (_label: string, _value: unknown) => true},
      setup(_props, {emit}) {
        return setup((label, value) => emit('action', label, value));
      },
    }),
  };
}

function fields(name: string, inputs: readonly NumberInputProps[], style = standard): Fixture {
  return story(name, action => {
    const values = ref(inputs.map(input => input.value ?? null));
    return () => h('div', {style}, inputs.map((input, index) => h(NumberInput, {
      ...input,
      key: input.label,
      value: values.value[index],
      onChange: (next: Value) => {
        values.value[index] = next;
        action(input.label, next);
      },
    })));
  });
}

function pasteExample(action: Action) {
  const english = ref<Value>(null);
  const germanValue = ref<Value>(null);
  const render = (label: string, description: string, id: string, value: typeof english,
    formatValue?: (value: number) => string) => h('div', [
    h(NumberInput, {
      label, description, value: value.value, formatValue,
      placeholder: 'Paste a formatted number', hasClear: true,
      onChange: (next: Value) => { value.value = next; action(label, next); },
    }),
    h('p', {'data-testid': id}, `Committed: ${String(value.value)}`),
  ]);
  return () => h('div', {style: {...column, gap: '24px'}}, [
    render('Impressions (en-US)', 'Paste 1,234,234,234 or $1,234.56, then blur', 'en-committed', english),
    h(InternationalizationProvider, {locale: 'de-DE'}, {default: () =>
      render('Impressionen (de-DE)', 'Paste 1.234.234.234 or 1,5', 'de-committed', germanValue, value => german.format(value)),
    }),
  ]);
}

const eventHandlers: Fixture = {
  name: 'WithEventHandlers',
  props: {label: 'Interactive', placeholder: 'Type and press Enter', description: 'Events are logged below'},
  view: defineComponent({
    name: 'NumberInputWithEventHandlers',
    props: {label: {type: String, required: true}, placeholder: String, description: String},
    emits: {action: (_label: string, _value: unknown) => true},
    setup(props, {emit}) {
      const value = ref<Value>(null);
      const events = ref<{id: number; text: string}[]>([]);
      let nextId = 0;
      function add(text: string, eventValue?: Value) {
        events.value = [...events.value.slice(-4), {id: nextId++, text}];
        emit('action', text, eventValue);
      }
      return () => h('div', {style: {maxWidth: '300px'}}, [
        h(NumberInput, {
          ...props, value: value.value,
          onChange: (next: Value) => { value.value = next; add(`onChange: ${next}`, next); },
          onFocus: () => add('onFocus'), onBlur: () => add('onBlur'), onEnter: () => add('onEnter'),
        }),
        h('div', {style: {marginTop: '16px', fontSize: '12px', color: 'var(--color-text-secondary)'}}, [
          h('strong', 'Events:'),
          h('ul', {style: {margin: '4px 0', paddingLeft: '20px'}}, events.value.map(event =>
            h('li', {key: event.id}, event.text),
          )),
        ]),
      ]);
    },
  }),
};

const stories: readonly Fixture[] = [
  fixture('Default', {label: 'Quantity', placeholder: 'Enter quantity'}),
  story('PasteFormattedNumber', pasteExample),
  fixture('WithDescription', {label: 'Age', description: 'Enter your age in years', placeholder: 'Enter your age'}),
  fixture('WithMinMax', {label: 'Rating', placeholder: '1-5', min: 1, max: 5, description: 'Rate from 1 to 5'}),
  fixture('WithStep', {label: 'Price', placeholder: '0.00', min: 0, step: 0.01, startIcon: CurrencyDollarIcon}),
  fixture('FormattedDisplay', {
    label: 'Monthly revenue', value: 1234.56, min: 0, step: 0.01,
    description: 'Focus the input to edit the raw numeric value', formatValue: value => dollars.format(value),
  }),
  fixture('WithNumberSteppers', {label: 'Quantity', value: 2, min: 0, max: 10, hasNumberSteppers: true}, playNumberSteppers),
  story('WheelBehavior', action => {
    const enabled = ref<Value>(2);
    const disabled = ref<Value>(2);
    return () => h('div', {style: {width: '360px', height: '260px', overflowY: 'auto', padding: '16px', border: '1px solid #ccd3db'}}, [
      h('div', {style: {height: '140px'}}, 'Scroll down to the focused examples.'),
      h('div', {style: column}, [
        h(NumberInput, {
          label: 'Wheel stepping enabled (default)', description: 'Focus, then use the wheel to change the value',
          value: enabled.value, onChange: (next: Value) => { enabled.value = next; action('Enabled value', next); },
        }),
        h(NumberInput, {
          label: 'Wheel stepping disabled', description: 'Focused wheel gestures continue scrolling',
          value: disabled.value, isWheelEnabled: false,
          onChange: (next: Value) => { disabled.value = next; action('Disabled value', next); },
        }),
      ]),
      h('div', {style: {height: '180px'}}),
    ]);
  }, playWheelBehavior),
  fixture('WithUnits', {label: 'Discount', value: 50, placeholder: 'Enter discount', min: 0, max: 100, units: '%'}),
  fixture('WithUnitsGB', {label: 'Storage', value: 128, placeholder: 'Enter storage', min: 0, units: 'GB'}),
  fixture('IntegerOnly', {label: 'Count', isIntegerOnly: true, placeholder: 'Enter count', description: 'Only accepts whole numbers'}),
  fixture('WithValue', {label: 'Quantity', value: 42}),
  fields('AllVariations', [
    {label: 'Visible label', placeholder: 'Enter number...'},
    {label: 'With description', description: 'Helpful description text', placeholder: 'Enter number...'},
    {label: 'Hidden label', isLabelHidden: true, placeholder: 'Hidden label input'},
    {label: 'With value', value: 100},
    {label: 'Optional field', isOptional: true, placeholder: 'Optional...'},
    {label: 'Required field', isRequired: true, placeholder: 'Required...'},
    {label: 'With min/max', description: 'Enter a value between 1 and 10', min: 1, max: 10, placeholder: '1-10'},
    {label: 'Disabled field', isDisabled: true, value: 50},
    {label: 'With units', value: 75, units: '%'},
  ]),
  fixture('OptionalField', {label: 'Phone Extension', isOptional: true, placeholder: 'Enter extension'}),
  fixture('RequiredField', {label: 'Quantity', isRequired: true, placeholder: 'Enter quantity'}),
  fixture('ReadOnly', {label: 'Allocated storage (GB)', isReadOnly: true, value: 1024}),
  fixture('Disabled', {label: 'Locked Amount', isDisabled: true, value: 100}),
  fixture('DisabledWithMessage', {
    label: 'Quantity', isDisabled: true, disabledMessage: 'Editing is locked while the order is processing', value: 100,
  }),
  fixture('WithStartIcon', {label: 'Count', placeholder: 'Enter count...', startIcon: HashtagIcon}),
  fields('SizeVariants', [
    {label: 'Small (28px)', placeholder: 'Small size', size: 'sm'},
    {label: 'Medium (32px)', placeholder: 'Medium size (default)', size: 'md'},
    {label: 'Large (36px)', placeholder: 'Large size', size: 'lg'},
  ]),
  fixture('ErrorStatus', {
    label: 'Age', placeholder: 'Enter your age', value: -5, min: 0,
    status: {type: 'error', message: 'Age must be a positive number'},
  }),
  fixture('WarningStatus', {
    label: 'Age', placeholder: 'Enter your age', value: 150, status: {type: 'warning', message: 'This value seems unusually high'},
  }),
  fixture('SuccessStatus', {
    label: 'Age', placeholder: 'Enter your age', value: 25, status: {type: 'success', message: 'Valid age'},
  }),
  fields('StatusVariations', [
    {label: 'Error with message', value: -5, status: {type: 'error', message: 'Must be positive'}},
    {label: 'Warning with message', value: 150, status: {type: 'warning', message: 'Value seems high'}},
    {label: 'Success with message', value: 25, status: {type: 'success', message: 'Looks good'}},
    {label: 'Error without message', value: 0, status: {type: 'error'}},
  ]),
  fixture('WithTooltip', {label: 'API Rate Limit', placeholder: 'Enter rate limit', labelTooltip: 'Maximum number of API requests per minute'}),
  fixture('DecimalInput', {
    label: 'Price', placeholder: '0.00', min: 0, step: 0.01, startIcon: CurrencyDollarIcon, description: 'Enter amount in dollars',
  }),
  eventHandlers,
  fixture('Clearable', {label: 'Quantity', placeholder: 'Enter a number', value: 42, hasClear: true}),
  fixture('ClearableWithUnits', {label: 'Progress', units: '%', min: 0, max: 100, value: 75, hasClear: true}),
  fields('StatusVariantComparison', [
    {label: 'Attached (default)', value: -5, status: {type: 'error', message: 'Must be a positive number'}},
    {label: 'Detached', value: -5, status: {type: 'error', message: 'Must be a positive number'}, statusVariant: 'detached'},
  ], {...column, gap: '24px', width: '280px'}),
];

export default stories;
