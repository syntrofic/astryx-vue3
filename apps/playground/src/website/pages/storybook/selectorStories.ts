// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, watch, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {RadioIndicator} from '@syntrofic/core/Indicator';
import {InputGroup, InputGroupText} from '@syntrofic/core/InputGroup';
import {VStack} from '@syntrofic/core/Layout';
import {Selector, SelectorOption, type SelectorOptionData, type SelectorOptionType, type SelectorResolvedProps} from '@syntrofic/core/Selector';
import {TextInput} from '@syntrofic/core/TextInput';
import {Theme, defineTheme, useTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {BellIcon, CogIcon, GlobeAltIcon, LockClosedIcon, UserIcon} from './selectorStoryIcons';

const basicFruit = ['Apple', 'Banana', 'Orange'];
const fruit = [...basicFruit, 'Mango', 'Pineapple'];
const choices = ['Apple', 'Banana', 'Cherry'];
const dates = [...choices, 'Date'];
const fruitPlaceholder = 'Select a fruit...';
const objectFruit = [{value: 'apple', label: 'Apple'}, {value: 'banana', label: 'Banana'}];
const platforms = [{value: 'all', label: 'All platforms'}, {value: 'ios', label: 'iOS'}, {value: 'android', label: 'Android'}];
const error = {type: 'error', message: 'Please select a fruit'} as const;
const noop = () => {};

type Field = SelectorResolvedProps & Record<string, unknown>;
type Selection = string | null | undefined;
type RecordSelection = (value: Selection) => void;

function control(props: Field, record: RecordSelection, controlledValue?: () => Selection) {
  const value = ref<Selection>(props.value);
  if (controlledValue) watch(controlledValue, next => { value.value = next; });
  return (overrides: Record<string, unknown> = {}) => h(Selector, {
    ...props, ...overrides, value: value.value,
    onChange(next: Selection) { value.value = next; record(next); },
  });
}

function story(name: string, setup: (record: RecordSelection) => () => VNode, options: Partial<Fixture> = {}): Fixture {
  return {
    name,
    view: defineComponent({
      name,
      emits: ['action'],
      setup(_props, {emit}) { return setup(value => emit('action', 'Selection changed', value)); },
    }),
    ...options,
  };
}

function single(name: string, props: Field, wrap?: (child: VNode) => VNode): Fixture {
  // These fixed stories forward their Storybook args to the Selector.
  const controls = selectorArgStories.has(name);
  return {
    name,
    props: controls ? {
      value: undefined,
      description: undefined,
      disabledMessage: undefined,
      isDisabled: false,
      isReadOnly: false,
      isLabelHidden: false,
      isOptional: false,
      isRequired: false,
      size: 'md',
      variant: 'input',
      presentation: 'popover',
      placement: 'auto',
      ...props,
    } : {...props},
    fullscreenArgs: controls ? ['value', 'description', 'disabledMessage', 'isDisabled', 'isReadOnly',
      'isLabelHidden', 'isOptional', 'isRequired'] : undefined,
    argOptions: controls ? {placement: ['auto', 'above', 'below', 'start', 'end']} : undefined,
    argMappings: controls ? {placement: value => value === 'auto' ? undefined : value} : undefined,
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit}) {
        const selected = () => attrs.value as Selection;
        const render = control({...props, ...attrs},
          value => emit('action', 'Selection changed', value, controls ? 'value' : undefined),
          controls ? selected : undefined,
        );
        return () => {
          const child = render(attrs);
          return wrap?.(child) ?? child;
        };
      },
    }),
  };
}

function column(children: VNodeChild[], width?: number, gap = 16, styles: CSSProperties = {}) {
  return h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: `${gap}px`, width: width && `${width}px`, ...styles},
  }, children);
}

function many(name: string, props: Field[], width?: number, gap?: number): Fixture {
  return story(name, record => {
    const fields = props.map(field => control(field, record));
    return () => column(fields.map(render => render()), width, gap);
  });
}

function group(label: string, children: VNodeChild[], isLabelHidden = false) {
  return h(InputGroup, {label, isLabelHidden}, {default: () => children});
}

function groupText(label: string) {
  return h(InputGroupText, {}, {default: () => label});
}

function sections(searchable: boolean): SelectorOptionType[] {
  const entries = (values: string[]) => values.map(label => ({label, value: label.toLowerCase()}));
  return [
    ...(searchable ? [] : objectFruit),
    {type: 'section', title: 'Citrus', options: entries(searchable ? ['Orange', 'Lemon', 'Lime', 'Grapefruit'] : ['Orange', 'Lemon', 'Lime'])},
    {type: 'section', title: 'Tropical', options: entries(searchable ? ['Mango', 'Pineapple', 'Papaya', 'Guava'] : ['Mango', 'Pineapple'])},
  ];
}

const users = [
  {value: 'user1', label: 'Alice Johnson', email: 'alice@example.com'},
  {value: 'user2', label: 'Bob Smith', email: 'bob@example.com'},
  {value: 'user3', label: 'Carol White', email: 'carol@example.com'},
];

const visibility = [
  {value: 'private', label: 'Private', icon: LockClosedIcon, description: 'Only members can access this space and its content.'},
  {value: 'public', label: 'Public', icon: GlobeAltIcon, description: 'Anyone at the company can find and join this space.'},
];

function renderVisibility(option: SelectorOptionData, description = false) {
  return h(SelectorOption, {
    label: option.label ?? option.value,
    icon: option.icon,
    description: description ? option.description : undefined,
  });
}

const sizeOrder = ['sm', 'md', 'lg'] as const;
const compact = defineTheme({
  name: 'selector-compact-sizing',
  tokens: {'--spacing-5': '10px', '--size-element-sm': '24px', '--size-element-md': '28px', '--size-element-lg': '32px'},
});
const wide = defineTheme({
  name: 'selector-wide-spacing-sizing',
  typography: {scale: {base: 18, ratio: 1.414}},
  tokens: {'--spacing-5': '40px', '--size-element-sm': '40px', '--size-element-md': '48px', '--size-element-lg': '56px'},
});
const largeText = defineTheme({name: 'selector-large-text-sizing', tokens: {'--spacing-5': '40px', '--text-label-size': '32px'}});
const wideDefault = defineTheme({name: 'selector-wide-spacing-default-sizes', tokens: {'--spacing-5': '40px'}});
const multiline = (option: SelectorOptionData) => h('div', [h('div', option.label), h('div', 'Second line')]);
const iconTheme = defineTheme({
  name: 'selector-icon-demo',
  components: {
    'input-clear-icon': {base: {width: '12px', height: '12px', fontSize: '12px', color: 'var(--color-icon-secondary)', ':hover': {color: 'var(--color-accent)'}}},
    'selector-indicator-icon': {
      base: {width: '14px', height: '14px', fontSize: '14px', color: 'var(--color-icon-secondary)'},
      'state:expanded': {color: 'var(--color-accent)'},
    },
  },
});
const radio = defineTheme({name: 'radio-selection-demo', indicators: {check: RadioIndicator}});

function themeFor(theme: ReturnType<typeof defineTheme>, children: VNodeChild, mode?: 'light' | 'dark') {
  return h(Theme, {theme, mode}, {default: () => children});
}

function sizeVariants(record: RecordSelection) {
  const controls = sizeOrder.map((size, index) => {
    const label = ['Small', 'Medium', 'Large'][index]!;
    return control({label, size, options: basicFruit, placeholder: `${label} size (${28 + index * 4}px)`}, record);
  });
  return () => column([
    ...controls.map(render => render()),
    themeFor(compact, sizeOrder.map(size => h('div', {key: size, style: {display: 'grid', gap: '8px'}}, [
      ...(['plain', 'start', 'option', 'status', 'tooltip', 'clear', 'loading', 'custom', 'readonly'] as const).map(state =>
        h(Selector, {
          key: state, label: `Compact ${size} ${state}`, size,
          options: [{value: 'apple', label: 'Apple', icon: state === 'option' ? UserIcon : undefined}],
          value: 'apple', onChange: noop, startIcon: state === 'start' ? UserIcon : undefined,
          status: state === 'status' || state === 'tooltip' ? {type: 'warning', message: 'Check selection'} : undefined,
          statusVariant: state === 'tooltip' ? 'tooltip' : 'attached',
          hasClear: state === 'clear', isLoading: state === 'loading', isReadOnly: state === 'readonly',
          renderValue: state === 'custom' ? (option: SelectorOptionData) => h('span', option.label) : undefined,
        }),
      ),
      h(Selector, {label: `Compact ${size} multiline`, 'data-testid': 'compact-multiline', size, options: ['Apple'], value: 'Apple', onChange: noop, renderValue: multiline}),
    ]))),
    themeFor(wide, sizeOrder.map(size => h('div', {key: size, style: {display: 'grid', gap: '8px'}}, [
      ...(['plain', 'clear'] as const).map(state => h(Selector, {
        key: state, label: `Wide spacing ${size} ${state}`, size, options: ['Apple'], value: 'Apple', hasClear: state === 'clear', onChange: noop,
      })),
      h(Selector, {label: `Wide spacing ${size} multiline`, 'data-testid': 'wide-multiline', size, options: ['Apple'], value: 'Apple', onChange: noop, renderValue: multiline}),
    ]))),
    themeFor(largeText, h(Selector, {label: 'Large text small', 'data-testid': 'large-text', size: 'sm', value: 'Ågypj', options: ['Ågypj'], onChange: noop})),
    themeFor(wideDefault, [
      h(Selector, {label: 'Wide spacing default small', size: 'sm', options: ['Apple'], value: 'Apple', onChange: noop}),
      h(Selector, {
        label: 'Wide spacing large custom value', 'data-testid': 'large-custom', size: 'sm', options: ['Ågypj'],
        value: 'Ågypj', onChange: noop, renderValue: (option: SelectorOptionData) => h('div', {style: {fontSize: '32px', lineHeight: 1.25}}, option.label),
      }),
    ]),
  ], 250);
}

function keyboardStory(name: string, extra: string[] = []) {
  return story(name, record => {
    const text = ref('');
    const render = control({label: 'Fruit', options: [...dates, 'Elderberry', 'Fig', ...extra], value: 'Banana'}, record);
    return () => column([
      h(TextInput, {label: 'Name', value: text.value, onChange: (next: string) => { text.value = next; }}),
      h('div', {style: {height: '64px'}}),
      render(),
    ], undefined, 16, {padding: '96px 24px 0'});
  }, {layout: 'fullscreen'});
}

function insideContainer(name: string, tabindex: number) {
  return story(name, record => {
    const notes = ref('');
    const render = control({label: 'Fruit', options: choices, placement: 'below'}, record);
    return () => h('div', {tabindex, 'data-testid': 'focusable-container', style: {padding: '32px'}}, [
      h(VStack, {gap: 4}, {default: () => [
        h(TextInput, {label: 'Notes', value: notes.value, onChange: (next: string) => { notes.value = next; }}),
        h('button', {type: 'button', tabindex: -1}, 'Next tab'),
        render(),
      ]}),
    ]);
  });
}

interface IndicatorExample {
  id: string;
  direction: 'ltr' | 'rtl';
  position: 'start' | 'end';
  presentation: 'popover' | 'bottom-sheet';
  radio: boolean;
  width: '12rem' | '24rem';
}

const indicatorLabels = {
  selected: 'Selected option with a deliberately long readable label',
  unselected: 'Unselected option with a deliberately long readable label',
};

function indicator(name: string, config: IndicatorExample): Fixture {
  const surfaceTarget = config.presentation === 'popover' ? 'selector-popup' : 'bottom-sheet';
  const theme = defineTheme({
    name: `selector-ast004-${config.id}`,
    components: {[surfaceTarget]: {base: {width: config.width, maxWidth: config.width}}},
    ...(config.radio ? {indicators: {check: RadioIndicator}} : {}),
  });
  return story(name, () => {
    const currentTheme = useTheme();
    return () => themeFor(theme, h('div', {
      dir: config.direction, 'data-ast004-indicator-space': config.id, style: {width: config.width},
    }, [h(Selector, {
      label: 'Project with long option labels',
      options: [
        {value: 'selected', label: indicatorLabels.selected},
        {value: 'unselected', label: indicatorLabels.unselected},
      ],
      value: 'selected',
      onChange: noop,
      indicatorPosition: config.position,
      presentation: config.presentation,
      placement: 'below',
      width: '100%',
      isDefaultOpen: true,
    })]), currentTheme.mode === 'dark' ? 'dark' : 'light');
  }, {defaultDirection: config.direction, play: async (canvas, signal) => {
    const view = canvas.ownerDocument.defaultView;
    if (!view) return;
    const document = canvas.ownerDocument;
    const wrapper = canvas.querySelector(`[data-ast004-indicator-space="${config.id}"]`);
    if (!wrapper) throw new Error(`Selector indicator frame did not render: ${config.id}`);
    const findListbox = () => {
      const trigger = wrapper.querySelector('[aria-controls][aria-expanded="true"]');
      const id = trigger?.getAttribute('aria-controls');
      const surface = id ? document.getElementById(id) : null;
      return surface && (surface.matches('[role="listbox"]') ? surface : surface.querySelector('[role="listbox"]'));
    };
    const start = view.performance.now();
    while (!signal.aborted && view.performance.now() - start < 2500) {
      if (!findListbox()) {
        await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
        continue;
      }

      await document.fonts.ready;
      await new Promise<void>(resolve =>
        view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())),
      );
      if (signal.aborted) return;
      const listbox = findListbox();
      const selected = listbox?.querySelector('[role="option"][aria-selected="true"]');
      const unselected = listbox?.querySelector('[role="option"][aria-selected="false"]');
      if (!listbox || !selected || !unselected) {
        throw new Error(`Selector indicator options did not render: ${config.id}`);
      }
      checkIndicator(config, selected, unselected);
      if (config.presentation === 'popover') {
        const popup = listbox.closest('.astryx-selector-popup');
        if (!popup?.closest('[popover]')?.matches(':popover-open')) {
          throw new Error(`Selector indicator popover did not open: ${config.id}`);
        }
      } else if (!listbox.closest('dialog')?.matches(':modal')) {
        throw new Error(`Selector indicator bottom sheet did not become modal: ${config.id}`);
      }
      return;
    }
    if (!signal.aborted) throw new Error(`Selector indicator example did not open: ${config.id}`);
  }});
}


function checkIndicator(config: IndicatorExample, selected: Element, unselected: Element) {
  const view = selected.ownerDocument.defaultView;
  if (!view) return;
  const mark = (row: Element) => row.querySelector('.astryx-selector__option-mark');
  const content = (row: Element) => row.querySelector('.astryx-selector__option-content');
  const selectedMarker = mark(selected);
  const unselectedMarker = mark(unselected);
  const selectedLabel = content(selected);
  const unselectedLabel = content(unselected);
  if (!selectedMarker || !unselectedMarker || !selectedLabel || !unselectedLabel) {
    throw new Error('Selector indicator example is missing its option columns');
  }
  if (!selectedLabel.textContent?.includes(indicatorLabels.selected) ||
      !unselectedLabel.textContent?.includes(indicatorLabels.unselected)) {
    throw new Error(`Selector indicator replay is missing option labels: ${config.id}`);
  }
  const selectedMark = selectedMarker.getBoundingClientRect();
  const unselectedMark = unselectedMarker.getBoundingClientRect();
  const selectedContent = selectedLabel.getBoundingClientRect();
  const unselectedContent = unselectedLabel.getBoundingClientRect();
  const atInlineStart = config.direction === 'rtl'
    ? selectedMark.left >= selectedContent.right
    : selectedMark.right <= selectedContent.left;
  const markerWidthsMatch = config.radio
    ? unselectedMark.width > 0 && Math.abs(selectedContent.width - unselectedContent.width) <= 1
    : view.getComputedStyle(unselectedMarker).display === 'none' &&
      unselectedMark.width === 0 && unselectedContent.width > selectedContent.width;
  if (view.getComputedStyle(selected).direction !== config.direction ||
      atInlineStart !== (config.position === 'start') || selectedMark.width <= 0 ||
      !markerWidthsMatch || selectedContent.width <= 0 || unselectedContent.width <= 0) {
    throw new Error(`Selector indicator spacing differs for ${config.id}`);
  }
}

const checkSizes: Fixture['play'] = async (canvas, signal) => {
  const document = canvas.ownerDocument;
  await document.fonts.ready;
  const view = document.defaultView;
  if (!view || signal.aborted) return;
  const triggers = canvas.querySelectorAll<HTMLElement>('.astryx-selector');
  if (triggers.length !== 45) throw new Error('Selector sizing story is missing a trigger');
  for (const trigger of triggers) {
    const styles = view.getComputedStyle(trigger);
    const size = Number.parseFloat(styles.getPropertyValue(`--size-element-${trigger.dataset.size}`));
    const height = trigger.getBoundingClientRect().height;
    const testId = trigger.querySelector<HTMLElement>('[data-testid]')?.dataset.testid;
    if (testId === 'large-text' || testId === 'large-custom') {
      const walker = document.createTreeWalker(trigger, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node && !node.textContent?.includes('Ågypj')) node = walker.nextNode();
      let clip = node?.parentElement;
      while (clip && clip !== trigger && view.getComputedStyle(clip).overflowY === 'visible') {
        clip = clip.parentElement;
      }
      if (!node || !clip) throw new Error('Selector sizing story is missing the large label');
      const range = document.createRange();
      range.selectNodeContents(node);
      const labelBox = range.getBoundingClientRect();
      const clipBox = clip.getBoundingClientRect();
      if (height <= size || labelBox.top < clipBox.top - 0.5 || labelBox.bottom > clipBox.bottom + 0.5) {
        throw new Error(`Selector clips the label in ${testId}`);
      }
      continue;
    }
    const line = Number.parseFloat(styles.lineHeight);
    const borders = Number.parseFloat(styles.borderTopWidth) + Number.parseFloat(styles.borderBottomWidth);
    const expected = testId?.endsWith('-multiline') ? Math.max(size + line, 2 * line + borders) : size;
    if (!(Math.abs(height - expected) <= 0.1)) {
      throw new Error(`Selector ${trigger.dataset.size}/${testId ?? trigger.textContent}: expected ${expected}px, received ${height}px`);
    }
  }
};

const withVisibility = (label: string, props: Partial<Field> = {}): Field => ({
  label, options: visibility, value: 'private', ...props,
});
const rowStyle = {display: 'flex', alignItems: 'center', gap: '8px', width: 'max-content'};
const groupedPlatform = (label: string) => h(Selector, {
  label, options: platforms, value: 'all', onChange: noop, isLabelHidden: true, variant: 'secondary',
});
const forcedLight = (theme: ReturnType<typeof defineTheme>) => (child: VNode) => themeFor(theme, child, 'light');

const selectorArgStories = new Set([
  'Default', 'HiddenLabel', 'WithDescription', 'WithObjects', 'WithIcons',
  'WithSections', 'SearchableWithSections', 'Searchable', 'CustomRender',
  'Disabled', 'DisabledWithMessage', 'PreSelected', 'Clearable', 'ClearableWithStatus', 'PlacementAbove',
]);

const fixtures: readonly Fixture[] = [
  single('Default', {label: 'Fruit', options: fruit, placeholder: fruitPlaceholder}),
  single('LongList', {label: 'Team', options: Array.from({length: 120}, (_, index) => `Team ${index + 1}`), presentation: 'popover'}),
  story('ReadOnly', () => () => h(Selector, {
    label: 'Assigned owner', options: ['Alice', 'Bob', 'Charlie'], value: 'Alice', onChange: noop,
    hasClear: true, hasSearch: true, htmlName: 'owner', isReadOnly: true,
  })),
  single('BottomSheetPresentation', {label: 'Team', options: ['Design', 'Engineering', 'Marketing', 'Operations'], presentation: 'bottom-sheet'}),
  single('HiddenLabel', {label: 'Fruit', options: fruit, placeholder: fruitPlaceholder, isLabelHidden: true}),
  single('WithDescription', {label: 'Fruit', options: fruit, placeholder: fruitPlaceholder, description: 'Choose your favorite fruit from the list'}),
  single('WithObjects', {label: 'Fruit', placeholder: fruitPlaceholder, options: [
    ...objectFruit, {value: 'orange', label: 'Orange', disabled: true}, {value: 'mango', label: 'Mango'},
  ]}),
  single('WithIcons', {label: 'Settings', placeholder: 'Select an option...', options: [
    {value: 'profile', label: 'Profile', icon: UserIcon},
    {value: 'settings', label: 'Settings', icon: CogIcon},
    {value: 'notifications', label: 'Notifications', icon: BellIcon},
  ]}),
  single('WithSections', {label: 'Fruit', options: sections(false), placeholder: fruitPlaceholder}),
  single('SearchableWithSections', {label: 'Fruit', options: sections(true), placeholder: fruitPlaceholder, hasSearch: true}),
  single('Searchable', {label: 'Fruit', placeholder: fruitPlaceholder, hasSearch: true, options: [
    'Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry', 'Grapefruit', 'Mango', 'Orange',
  ]}),
  many('EmptyStates', [
    {label: 'No options (default)', options: []},
    {label: 'No options (custom)', options: [], emptyText: 'No fruit in season yet'},
    {label: 'Search for xyz (custom)', options: choices, hasSearch: true, emptySearchText: 'Nothing matches that fruit'},
    {label: 'Loading (no message)', options: [], isLoading: true},
  ], 300),
  single('CustomRender', {
    label: 'User', options: users, placeholder: 'Select a user...',
    renderOption: user => h(SelectorOption, {
      label: user.label, icon: UserIcon, description: users.find(entry => entry.value === user.value)?.email,
    }),
  }),
  story('OptionDescriptions', record => {
    const bare = control(withVisibility('Visibility (default trigger)', {'data-testid': 'condensed'}), record);
    const singleLine = control(withVisibility('Visibility (renderValue, one line)', {'data-testid': 'one-line', renderValue: option => renderVisibility(option)}), record);
    const full = control(withVisibility('Visibility (renderValue)', {'data-testid': 'full', renderValue: option => renderVisibility(option, true)}), record);
    const grouped = control(withVisibility('Visibility (in a group)', {isLabelHidden: true, renderValue: option => renderVisibility(option, true)}), record);
    return () => h('div', {style: {display: 'grid', gap: '24px'}}, [
      bare(), singleLine(), full(), group('Visibility', [grouped(), h(Button, {label: 'Save'})]),
    ]);
  }),
  story('SizeVariants', sizeVariants, {play: checkSizes}),
  story('GhostVariant', record => {
    const view = control({label: 'View', isLabelHidden: true, variant: 'ghost', size: 'md', value: 'week',
      options: ['Day', 'Week', 'Month'].map(label => ({label, value: label.toLowerCase()})),
    }, record);
    const density = control({label: 'Density', isLabelHidden: true, variant: 'ghost', size: 'md', value: 'comfortable',
      options: ['Compact', 'Comfortable', 'Spacious'].map(label => ({label, value: label.toLowerCase()})),
      status: {type: 'warning', message: 'This setting affects all users'}, statusVariant: 'tooltip',
    }, record);
    return () => h('div', {style: rowStyle}, [h(Button, {label: 'Today', variant: 'ghost'}), view(), density(), h(Button, {label: 'Export', variant: 'ghost'})]);
  }),
  story('SecondaryVariant', record => {
    const platform = control({label: 'Platform', options: platforms, value: 'all', size: 'md', variant: 'secondary', isLabelHidden: true}, record);
    return () => h('div', {style: rowStyle}, [h(Button, {label: 'Share', variant: 'secondary'}), platform(), h(Button, {label: 'Export', variant: 'secondary'})]);
  }),
  story('SecondaryInInputGroup', () => () => h('div', {
    'data-secondary-input-group-matrix': true, style: {display: 'grid', gap: '16px', width: '320px'},
  }, [
    group('Secondary first', [groupedPlatform('Platform first'), groupText('.app')], true),
    group('Secondary middle', [groupText('@'), groupedPlatform('Platform middle'), groupText('.app')], true),
    group('Secondary last', [groupText('@'), groupedPlatform('Platform last')], true),
  ])),
  many('WithStatus', [
    {label: 'Error status', options: objectFruit, placeholder: fruitPlaceholder, status: error},
    {label: 'Warning status', options: objectFruit, value: 'banana', status: {type: 'warning', message: 'Banana is out of season'}},
    {label: 'Success status', options: objectFruit, value: 'apple', status: {type: 'success'}},
  ], 250),
  many('OptionalRequired', [
    {label: 'Optional field', options: basicFruit, isOptional: true, placeholder: fruitPlaceholder},
    {label: 'Required field', options: basicFruit, isRequired: true, placeholder: fruitPlaceholder},
  ], 250),
  single('Disabled', {label: 'Fruit', options: basicFruit, value: 'Apple', isDisabled: true, placeholder: fruitPlaceholder}),
  single('DisabledWithMessage', {label: 'Owner', options: ['Alice', 'Bob', 'Carol'], isDisabled: true,
    disabledMessage: 'You need the Editor role to change this', placeholder: 'Select an owner...',
  }),
  single('PreSelected', {label: 'Fruit', options: [...basicFruit, 'Mango'], value: 'Banana'}),
  keyboardStory('OverlayBesideKeyboard'),
  keyboardStory('FlippedOverlayBesideKeyboard', ['Grape', 'Honeydew', 'Kiwi']),
  many('AllVariations', [
    {label: 'Default', options: basicFruit, placeholder: 'Select...'},
    {label: 'Pre-selected', options: objectFruit, value: 'banana'},
    {label: 'With disabled option', options: [{value: 'apple', label: 'Apple', disabled: true}, objectFruit[1]!], placeholder: 'Select...'},
    {label: 'Disabled selector', options: ['Apple', 'Banana'], isDisabled: true, placeholder: 'Select...'},
  ], 250),
  single('Clearable', {label: 'Fruit', options: dates, value: 'Banana', hasClear: true, placeholder: fruitPlaceholder}),
  single('ClearableWithStatus', {label: 'Required fruit', options: choices, value: 'Banana', hasClear: true, status: {type: 'warning', message: 'Selection is recommended'}}),
  single('PlacementAbove', {label: 'Bottom toolbar selector', options: dates, value: 'Banana', placement: 'above'}),
  many('Placements', (['below', 'start', 'end'] as const).map(placement => ({label: `placement=${placement}`, options: dates, value: 'Banana', placement})), undefined, 32),
  many('StatusVariantComparison', [
    {label: 'Attached (default)', options: objectFruit, placeholder: fruitPlaceholder, status: error},
    {label: 'Detached', options: objectFruit, placeholder: fruitPlaceholder, status: error, statusVariant: 'detached'},
  ], 280, 24),
  single('ThemedIcons', {label: 'Icons themed (accent on hover/open)', options: choices, value: 'Banana', hasClear: true}, forcedLight(iconTheme)),
  single('RadioSelectionIndicator', {label: 'Single selection drawn as a radio', options: choices, value: 'Banana', isDefaultOpen: true}, forcedLight(radio)),
  single('DefaultSelectionIndicator', {label: 'Single selection drawn as a check (default)', options: choices, value: 'Banana', isDefaultOpen: true}),
  single('StartIndicatorPosition', {label: 'Mark at the start', options: choices, value: 'Banana', indicatorPosition: 'start', isDefaultOpen: true}),
  indicator('IndicatorSpacePopoverNarrowStart', {id: 'popover-narrow-start-default-ltr', presentation: 'popover', width: '12rem', position: 'start', direction: 'ltr', radio: false}),
  indicator('IndicatorSpacePopoverWideEndRTL', {id: 'popover-wide-end-radio-rtl', presentation: 'popover', width: '24rem', position: 'end', direction: 'rtl', radio: true}),
  indicator('IndicatorSpaceBottomSheetNarrowEndRTL', {id: 'bottom-sheet-narrow-end-default-rtl', presentation: 'bottom-sheet', width: '12rem', position: 'end', direction: 'rtl', radio: false}),
  indicator('IndicatorSpaceBottomSheetWideStart', {id: 'bottom-sheet-wide-start-radio-ltr', presentation: 'bottom-sheet', width: '24rem', position: 'start', direction: 'ltr', radio: true}),
  story('SearchableRequired', () => () => h(VStack, {gap: 4}, {default: () => [
    h(Selector, {label: 'Fruit', options: choices, hasSearch: true, isRequired: true}),
    h(FormLayout, {defaultOptionality: 'required'}, {default: () =>
      h(Selector, {label: 'Vegetable', options: choices, hasSearch: true}),
    }),
    h(Selector, {label: 'Herb', 'aria-label': 'Pick an herb', options: choices, hasSearch: true, isRequired: true}),
    group('Nut', [groupText('Kind'), h(Selector, {label: 'Nut kind', isLabelHidden: true, options: choices, hasSearch: true, isRequired: true})]),
  ]})),
  insideContainer('InsideFocusableContainer', -1),
  insideContainer('InsideTabStopContainer', 0),
];

export default fixtures;
