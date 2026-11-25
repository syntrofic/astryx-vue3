// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, shallowRef, type Component, type CSSProperties, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {DateInput} from '@syntrofic/core/DateInput';
import {Icon} from '@syntrofic/core/Icon';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import {InputGroup, InputGroupText, type InputGroupProps} from '@syntrofic/core/InputGroup';
import {MultiSelector} from '@syntrofic/core/MultiSelector';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Selector} from '@syntrofic/core/Selector';
import {TextInput, type TextInputProps} from '@syntrofic/core/TextInput';
import {TimeInput} from '@syntrofic/core/TimeInput';
import {Tokenizer} from '@syntrofic/core/Tokenizer';
import {Typeahead, type SearchableItem, type SearchSource} from '@syntrofic/core/Typeahead';
import {overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';
import type {Fixture} from './storyCatalog';

const fruits: SearchableItem[] = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry', 'Fig', 'Grape']
  .map((label, index) => ({id: String(index + 1), label}));
const fruitSource: SearchSource = {
  search: query => fruits.filter(fruit => fruit.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => fruits.slice(0, 5),
};
const teams = ['Design Systems', 'Infrastructure', 'Product'];
const visibility = ['Only me', 'Members', 'Anyone'];
const countryCodes = ['+1', '+44', '+81'];
const priceError = {type: 'error', message: 'Price is required'} as const;
const column: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px'};
const addon = (value: VNodeChild) => h(InputGroupText, {}, {default: () => value});
const group = (props: InputGroupProps, content: () => VNodeChild) => h(InputGroup, props, {default: content});

function field<T>(component: Component, label: string, initial: T, action: OverlayStoryAction, props: Record<string, unknown> = {}) {
  const value = shallowRef<T>(initial);
  function set(next: T) { value.value = next; action(label, next); }
  return {value, set, render: (extra?: Record<string, unknown>) => h(component, {
    label, isLabelHidden: true, ...props, ...extra, value: value.value, onChange: set,
  })};
}

const text = (label: string, placeholder: string, action: OverlayStoryAction, initial = '', props: Partial<TextInputProps> = {}) =>
  field(TextInput, label, initial, action, {placeholder, ...props});
const typeahead = (action: OverlayStoryAction) => field<SearchableItem | null>(Typeahead, 'Selection', null, action, {
  searchSource: fruitSource, placeholder: 'Search fruits...', hasEntriesOnFocus: true,
});
const tokenizer = (action: OverlayStoryAction, initial: SearchableItem[], props: Record<string, unknown> = {}) =>
  field(Tokenizer, 'Selections', initial, action, {searchSource: fruitSource, placeholder: 'Add fruits...', ...props});
const team = (action: OverlayStoryAction) => field<string | null>(Selector, 'Owner', null, action, {options: teams, placeholder: 'Choose owner'});
const audience = (action: OverlayStoryAction) => field<string | null>(Selector, 'Audience', 'Members', action, {options: visibility});

const groupControls = {
  isLabelHidden: false, description: undefined, isDisabled: false, size: 'md',
} satisfies Partial<InputGroupProps>;

function adjustableGroup(
  name: string, props: InputGroupProps, children: (action: OverlayStoryAction) => () => VNodeChild, wrapperStyle?: CSSProperties,
): Fixture {
  const defaults = {...groupControls, ...props};
  return {
    name, props: defaults, argOptions: {size: ['sm', 'md', 'lg']},
    fullscreenArgs: ['label', ...Object.keys(groupControls)],
    view: defineComponent({
      name: `${name}InputGroupStory`, inheritAttrs: false,
      emits: {action: (_label: string, _value: unknown) => true},
      setup(_, {emit, attrs}) {
        const render = children((label, value) => emit('action', label, value));
        return () => {
          const inputGroup = group({...defaults, ...attrs}, render);
          return wrapperStyle ? h('div', {style: wrapperStyle}, [inputGroup]) : inputGroup;
        };
      },
    }),
  };
}

function textGroup(name: string, props: InputGroupProps, label: string, placeholder: string, before?: string, after?: string): Fixture {
  return adjustableGroup(name, props, action => {
    const input = text(label, placeholder, action);
    return () => [before ? addon(before) : null, input.render(), after ? addon(after) : null];
  });
}

const endControlsReplay: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const document = canvas.ownerDocument;
  const view = document.defaultView;
  const row = canvas.querySelector<HTMLElement>('.astryx-tokenizer');
  const input = row?.querySelector<HTMLElement>('[role="combobox"]');
  const end = row?.querySelector<HTMLElement>('.astryx-badge');
  const clear = row?.querySelector<HTMLElement>('button[aria-label="Clear all"]');
  const tokens = Array.from(row?.querySelectorAll<HTMLElement>('.astryx-token') ?? []);
  if (!view || !row || !input || !end || !clear || tokens.length < 2) throw new Error('Missing grouped tokenizer end-control elements');
  const frame = () => new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
  await document.fonts.ready;
  row.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
  await frame();
  await frame();
  if (signal.aborted) return;
  const scroller = [row, ...row.querySelectorAll<HTMLElement>('*')].find(element => {
    const value = view.getComputedStyle(element).overflowX;
    return (value === 'auto' || value === 'scroll') && element.scrollWidth > element.clientWidth;
  });
  if (!scroller) throw new Error('The grouped tokens do not overflow');
  const endBounds = () => {
    const badge = end.getBoundingClientRect();
    const button = clear.getBoundingClientRect();
    return {left: Math.min(badge.left, button.left), right: Math.max(badge.right, button.right)};
  };
  function checkClearOfEndControls() {
    const bounds = endBounds();
    const clip = scroller!.getBoundingClientRect();
    for (const item of [...tokens, input!]) {
      const box = item.getBoundingClientRect();
      const left = Math.max(box.left, clip.left);
      const right = Math.min(box.right, clip.right);
      if (right > left && Math.min(right, bounds.right) - Math.max(left, bounds.left) > 0.5) {
        throw new Error('A visible token or combobox overlaps the controls');
      }
    }
    const hit = clear!.getBoundingClientRect();
    if (!clear!.contains(document.elementFromPoint(hit.left + hit.width / 2, hit.top + hit.height / 2))) {
      throw new Error('The clear button cannot be hit at its center');
    }
  }
  const tops = tokens.map(token => token.getBoundingClientRect().top);
  if (Math.max(...tops) - Math.min(...tops) > 0.5) throw new Error('Grouped tokens wrapped onto another row');
  checkClearOfEndControls();
  const before = endBounds();
  try {
    scroller.scrollLeft = (view.getComputedStyle(scroller).direction === 'rtl' ? -1 : 1) * scroller.scrollWidth;
    await frame();
    if (signal.aborted) return;
    if (!scroller.scrollLeft) throw new Error('The grouped tokens did not scroll');
    const after = endBounds();
    if (Math.max(Math.abs(after.left - before.left), Math.abs(after.right - before.right)) > 0.5) {
      throw new Error('The end controls moved with the token row');
    }
    checkClearOfEndControls();
  } finally {
    scroller.scrollLeft = 0;
  }
};

function overflowControls(name: string, rtl = false): Fixture {
  return overlayStory(name, action => {
    const input = tokenizer(action, fruits.slice(0, 6), {hasClear: true});
    const render = () => h('div', {dir: rtl ? 'rtl' : undefined, style: {...column, width: '320px'}}, [
      group({label: 'Favorite fruits'}, () => [addon('Tags'), input.render({endContent: h(Badge, {label: String(input.value.value.length)})})]),
    ]);
    return () => rtl ? h(InternationalizationProvider, {locale: 'en', dir: 'rtl'}, {default: render}) : render();
  }, {title: rtl ? 'With Tokenizer Overflow End Controls (RTL)' : undefined, play: endControlsReplay});
}

const stories: readonly Fixture[] = [
  textGroup('WithPrefix', {label: 'Price'}, 'Amount', '0.00', '$'),
  overlayStory('MixedDirection', () => () => h('div', {style: {...column, gap: '8px'}},
    ['https://', '.com', '+3', '@alice', 'iPhone جديد', 'example.com موقع'].map(value =>
      h(InputGroup, {key: value, label: `Prefix ${value}`}, {default: () => [
        addon(value), h(TextInput, {label: 'Value', value: '', isLabelHidden: true, onChange: () => {}}),
      ]})))),
  textGroup('WithSuffix', {label: 'Weight'}, 'Weight', '0', undefined, 'kg'),
  textGroup('WithPrefixAndSuffix', {label: 'Website'}, 'URL', 'example', 'https://', '.com'),
  adjustableGroup('WithIconPrefix', {label: 'Search', isLabelHidden: true}, action => {
    const input = text('Search', 'Search...', action);
    return () => [addon(h(Icon, {icon: 'search', size: 'sm', color: 'secondary'})), input.render()];
  }),
  adjustableGroup('WithTypeahead', {label: 'Favorite fruit', description: 'Select one fruit from the list'}, action => {
    const input = typeahead(action);
    return () => [addon('Fruit'), input.render()];
  }),
  adjustableGroup('WithTokenizer', {label: 'Favorite fruits', description: 'Pick up to three fruits'}, action => {
    const input = tokenizer(action, fruits.slice(0, 1), {maxEntries: 3, hasEntriesOnFocus: true});
    return () => [addon('Tags'), input.render()];
  }),
  overlayStory('WithTokenizerOverflow', action => {
    const many = tokenizer(action, fruits.slice(0, 6));
    const sized = tokenizer(action, fruits.slice(0, 2), {size: 'lg'});
    return () => h('div', {style: {...column, width: '320px'}}, [
      group({label: 'Favorite fruits'}, () => [addon('Tags'), many.render()]),
      group({label: 'Snack fruits', size: 'sm'}, () => [addon('Tags'), sized.render()]),
    ]);
  }),
  overflowControls('WithTokenizerOverflowEndControls'),
  overflowControls('WithTokenizerOverflowEndControlsRTL', true),
  overlayStory('WithTokenizerOverflowDisabled', () => () => h('div', {style: {...column, width: '320px'}}, [
    group({label: 'Favorite fruits'}, () => [addon('Tags'), h(Tokenizer, {label: 'Selections', isLabelHidden: true,
      searchSource: fruitSource, value: fruits.slice(0, 6), isDisabled: true, disabledMessage: 'Selections are locked for review', onChange: () => {}})]),
    group({label: 'Favorite fruit'}, () => [addon('Tags'), h(Tokenizer, {label: 'Selection', isLabelHidden: true,
      searchSource: fruitSource, value: fruits.slice(0, 1), isDisabled: true, onChange: () => {}})]),
  ])),
  adjustableGroup('WithNumberInput', {label: 'Budget'}, action => {
    const input = field<number | null | undefined>(NumberInput, 'Amount', undefined, action, {placeholder: '0.00'});
    return () => [addon('$'), input.render()];
  }),
  adjustableGroup('WithTimeInput', {label: 'Schedule', description: 'Use local time'}, action => {
    const input = field<string | undefined>(TimeInput, 'Start time', '09:00', action, {hourFormat: '24h', placeholder: '09:00'});
    return () => [addon('Starts'), input.render()];
  }),
  adjustableGroup('WithDateInput', {label: 'Deadline', description: 'Pick the due date'}, action => {
    const input = field<string | undefined>(DateInput, 'Date', undefined, action, {placeholder: 'Select date'});
    return () => [addon('Due'), input.render()];
  }),
  adjustableGroup('WithSelector', {label: 'Default owner'}, action => {
    const input = team(action);
    return () => [addon('Team'), input.render()];
  }),
  adjustableGroup('WithActionButton', {label: 'Visibility'}, action => {
    const input = audience(action);
    return () => [input.render(), h(Button, {label: 'Save', onClick: () => action('Save', input.value.value)})];
  }),
  overlayStory('ActionButtonCombinations', action => {
    const code = text('Code', 'Enter code', action);
    const query = text('Query', 'Search', action);
    const selection = audience(action);
    return () => h('div', {style: {...column, maxWidth: '520px'}}, [
      group({label: 'Prefix action', size: 'sm'}, () => [h(Button, {label: 'Paste', onClick: () => action('Paste')}), code.render()]),
      group({label: 'Text action', size: 'md'}, () => [query.render(), h(Button, {label: 'Search', variant: 'primary', onClick: () => action('Search', query.value.value)})]),
      group({label: 'Selector action', size: 'lg'}, () => [selection.render(), h(Button, {label: 'Save', tooltip: 'Save visibility', onClick: () => action('Save', selection.value.value)})]),
    ]);
  }),
  adjustableGroup('Disabled', {label: 'Website', description: 'The input and action inherit the group disabled state.', isDisabled: true}, action => {
    const input = field(TextInput, 'URL', 'example', action, {isLabelHidden: false, htmlName: 'website', disabledMessage: 'Website editing is unavailable'});
    return () => [input.render(), h(Button, {label: 'Clear', onClick: () => input.set('')})];
  }),
  adjustableGroup('WithMultiSelector', {label: 'Default owners', description: 'Select one or more teams'}, action => {
    const input = field<string[]>(MultiSelector, 'Owners', [], action, {options: teams, placeholder: 'Choose owners'});
    return () => [addon('Teams'), input.render()];
  }),
  textGroup('WithDescription', {label: 'Username', description: 'Your public display name'}, 'Username', 'username', '@'),
  textGroup('WithErrorStatus', {label: 'Price', status: priceError}, 'Amount', '0.00', '$'),
  textGroup('SmallSize', {label: 'Price', size: 'sm'}, 'Amount', '0.00', '$'),
  adjustableGroup('FullWidth', {label: 'Website URL'}, action => {
    const input = text('URL', 'example.com', action);
    return () => [addon('https://'), input.render()];
  }, {maxWidth: '500px'}),
  adjustableGroup('TwoInputs', {label: 'Email'}, action => {
    const address = text('Address', 'Address', action);
    const domain = text('Domain', 'Domain', action);
    return () => [address.render(), addon('@'), domain.render()];
  }),
  overlayStory('AllVariations', action => {
    const price = text('Amount', '0.00', action);
    const url = text('URL', 'example', action);
    const fruit = typeahead(action);
    const weight = text('Weight', '0', action);
    const required = text('Amount', '0.00', action);
    const owner = team(action);
    return () => h('div', {style: {...column, maxWidth: '400px'}}, [
      group({label: 'Price'}, () => [addon('$'), price.render()]),
      group({label: 'Website'}, () => [addon('https://'), url.render(), addon('.com')]),
      group({label: 'Favorite fruit'}, () => [addon('Fruit'), fruit.render()]),
      group({label: 'Weight'}, () => [weight.render(), addon('kg')]),
      group({label: 'Price', status: priceError}, () => [addon('$'), required.render()]),
      group({label: 'Default owner'}, () => [addon('Team'), owner.render()]),
    ]);
  }),
  adjustableGroup('AdjacentInputs', {label: 'Phone'}, action => {
    const code = field<string | null>(Selector, 'Country code', '+1', action, {options: countryCodes});
    const number = text('Number', '555 0100', action);
    return () => [code.render(), number.render()];
  }),
];

export default stories;
