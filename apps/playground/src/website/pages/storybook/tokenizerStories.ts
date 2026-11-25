// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {Button, Token, Tokenizer, type SearchableItem, type TokenizerProps} from '@syntrofic/core';
import {SearchIcon} from '../../../templates/shared/templateIcons';
import {emptySource, longToken, sheetTagSource, sheetTags, slowUserSource, users, userSource} from './tokenizerStoryData';
import {playTokenizerCaretPlacement} from './tokenizerStoryPlay';
import type {Fixture} from './storyCatalog';
import {replaySearchKeyboard} from './searchKeyboardStoryReplay';

const grid = {display: 'grid', gridTemplateColumns: 'minmax(0, 400px)'};
const stacked = {display: 'flex', flexDirection: 'column', gap: '16px'} as const;
const auditGrid = {display: 'grid', gap: '16px'};
const base = {label: 'Team Members', placeholder: 'Search people...'};
const preselected = [users[0]!, users[2]!];
const firstTwo = users.slice(0, 2);
const sheetBase = {label: 'Tags', placeholder: 'Add tags'};
const controls = {
  size: ['sm', 'md', 'lg'],
  tokenOverflowBehavior: ['none', 'unfocusedInline', 'unfocusedLayer'],
} as const;
const singleControls = {
  placeholder: undefined, disabledMessage: undefined, isDisabled: false, isRequired: false,
  isOptional: false, hasClear: false, maxEntries: undefined, size: 'md', tokenOverflowBehavior: 'none',
} satisfies Partial<TokenizerProps>;

function story(
  name: string, setup: (args: Record<string, unknown>) => () => VNodeChild,
  props?: Record<string, unknown>, title?: string, fixedControls: readonly string[] = [],
): Fixture {
  // Source fixtures may force individual props after spreading Args.
  const editable = ([key]: [string, unknown]) => !fixedControls.includes(key);
  const defaults = props && Object.fromEntries(Object.entries({...singleControls, ...props}).filter(editable));
  return {
    name, props: defaults, title,
    argOptions: defaults ? Object.fromEntries(Object.entries(controls).filter(editable)) : undefined,
    fullscreenArgs: defaults ? ['label', ...Object.keys(singleControls)].filter(key => !fixedControls.includes(key)) : undefined,
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        const render = setup(attrs);
        return () => h('div', {style: grid}, [render()]);
      },
    }),
  };
}

function field(initial: SearchableItem[] = [], locked = false) {
  const selected = ref([...initial]);
  return {
    selected,
    render(options: Partial<TokenizerProps> = {}) {
      return h(Tokenizer, {
        label: base.label, searchSource: userSource, ...options,
        value: selected.value,
        onChange: (items: SearchableItem[]) => { if (!locked) selected.value = items; },
      });
    },
  };
}

function single(
  name: string, props: Record<string, unknown>, initial: SearchableItem[] = [],
  options: Partial<TokenizerProps> = {}, title?: string, locked = false,
): Fixture {
  return story(name, args => {
    const tokenizer = field(initial, locked);
    return () => tokenizer.render({...args, ...options});
  }, props, title, Object.keys(options));
}

function overflow(name: string, behavior: 'unfocusedInline' | 'unfocusedLayer', description: string, title: string): Fixture {
  return story(name, args => {
    const tokenizer = field(users.slice(0, 6));
    return () => h('div', [
      tokenizer.render({...args, tokenOverflowBehavior: behavior}),
      h('p', {style: {marginTop: '8px'}}, description),
    ]);
  }, {label: 'Team Members', placeholder: 'Add more...'}, title, ['tokenOverflowBehavior']);
}

const OverflowLayerStates = story('OverflowLayerStates', () => {
  const reviewers = field();
  const owners = field(users.slice(0, 4), true);
  const approvers = field(users.slice(0, 4), true);
  return () => h('div', {style: stacked}, [
    reviewers.render({label: 'Reviewers', tokenOverflowBehavior: 'unfocusedLayer'}),
    owners.render({label: 'Owners', tokenOverflowBehavior: 'unfocusedLayer', isDisabled: true}),
    approvers.render({
      label: 'Approvers', tokenOverflowBehavior: 'unfocusedLayer', isDisabled: true,
      disabledMessage: 'You need edit access to change approvers',
    }),
  ]);
}, undefined, 'Overflow Layer States');

const Creatable = story('Creatable', args => {
  const fieldState = field();
  return () => h('div', [
    fieldState.render({...args, searchSource: emptySource, hasCreate: true, placeholder: 'Type a tag and press Enter...'}),
    h('p', {style: {marginTop: '8px', fontSize: '14px', color: 'var(--color-text-secondary)'}},
      `${fieldState.selected.value.length} tag${fieldState.selected.value.length === 1 ? '' : 's'} added`),
  ]);
}, {label: 'Tags'}, 'Creatable (Free Text)', ['placeholder']);

const SizeVariants = story('SizeVariants', () => {
  const small = field();
  const medium = field(preselected);
  const large = field();
  return () => h('div', {style: stacked}, [
    small.render({label: 'Small (28px)', placeholder: 'Small size', size: 'sm', hasClear: true}),
    medium.render({label: 'Medium (32px)', placeholder: 'Medium size (default)', size: 'md', hasClear: true}),
    large.render({label: 'Large (36px)', placeholder: 'Large size', size: 'lg', hasClear: true}),
  ]);
});

const StatusVariantComparison = story('StatusVariantComparison', () => {
  const attached = field();
  const detached = field();
  const tooltip = field();
  const status = {type: 'error', message: 'Select at least one member'} as const;
  return () => h('div', {style: {...stacked, gap: '24px'}}, [
    attached.render({label: 'Attached (default)', status}),
    detached.render({label: 'Detached', status, statusVariant: 'detached'}),
    tooltip.render({label: 'Tooltip', status, statusVariant: 'tooltip'}),
  ]);
});

const Loading = story('Loading', args => {
  const tokenizer = field(users.slice(0, 1));
  return () => tokenizer.render({
    ...args, searchSource: slowUserSource, hasClear: true,
    endContent: h('span', `${tokenizer.selected.value.length} selected`),
  });
}, base, 'Loading (async source, with clear and end content)', ['hasClear']);

function renderToken(item: SearchableItem, onRemove: () => void) {
  return h(Token, {label: item.label, onRemove});
}

const LongTokenEndLane = story('LongTokenEndLane', args => {
  const normal = field([longToken], true);
  const custom = field([longToken], true);
  return () => h('div', {style: auditGrid}, [
    normal.render({...args, hasClear: true, presentation: 'popover'}),
    custom.render({...args, label: 'Custom token', hasClear: true, presentation: 'popover', renderToken}),
  ]);
}, {label: 'Filters', placeholder: 'Add a filter...'}, 'Long token beside the end lane', ['hasClear']);

const CaretPlacement = story('CaretPlacement', args => {
  const wrapped = field(users.slice(0, 5));
  const full = field(firstTwo);
  return () => h('div', {style: auditGrid}, [
    wrapped.render(args),
    h('div', {'data-full-row-host': ''}, [full.render({...args, label: 'Reviewers'})]),
  ]);
}, {label: 'Team Members', placeholder: 'Add more...', hasClear: true, presentation: 'popover'}, 'Caret placement');

const SheetPresentationEndContent = story('SheetPresentationEndContent', () => {
  const tokenizer = field(sheetTags.slice(0, 4));
  const copies = ref(0);
  return () => h('div', {style: grid}, [tokenizer.render({
    label: 'Recipients', searchSource: sheetTagSource, debounceMs: 0, placeholder: 'Add recipients',
    presentation: 'bottom-sheet', renderToken,
    endContent: h(Button, {label: `Cc (${copies.value})`, variant: 'ghost', size: 'sm', onClick: () => { copies.value++; }}),
  })]);
}, undefined, 'Bottom sheet with end content and custom tokens');

const SheetPresentationStates = story('SheetPresentationStates', args => {
  const chosen = sheetTags.slice(0, 2);
  const disabled = field(chosen, true);
  const empty = field([], true);
  const limited = field(chosen);
  const common = {searchSource: sheetTagSource, presentation: 'bottom-sheet'} as const;
  return () => h('div', {style: auditGrid}, [
    disabled.render({...args, ...common, label: 'Disabled', isDisabled: true}),
    empty.render({...args, ...common, label: 'Disabled and empty', isDisabled: true}),
    limited.render({...args, ...common, label: 'At the limit', maxEntries: 2, debounceMs: 0}),
  ]);
}, {placeholder: 'Add tags'}, 'Bottom sheet states', ['label', 'maxEntries']);

const stories: readonly Fixture[] = [
  single('Default', base),
  single('WithPreselected', {label: 'Team Members', placeholder: 'Add more...'}, preselected, {}, 'Pre-selected Items'),
  single('WithClear', {...base, hasClear: true}, [], {}, 'With Clear All Button'),
  single('MaxEntries', {...base, maxEntries: 3}, [], {}, 'Max 3 Entries'),
  single('Required', {...base, isRequired: true}),
  single('WithDescription', {...base, description: 'Select up to 5 team members for this project'}),
  single('WithError', {...base, status: {type: 'error', message: 'At least one member is required'}}),
  single('WithWarning', {...base, status: {type: 'warning', message: 'Some members may not have access'}}),
  single('WithSuccess', {...base, status: {type: 'success', message: 'Team is ready!'}}),
  single('Disabled', {label: base.label, isDisabled: true}, firstTwo, {}, undefined, true),
  single('WithStartIcon', base, [], {startIcon: SearchIcon}, 'With Start Icon'),
  single('WithStartIconAndTokens', {label: base.label}, preselected, {startIcon: SearchIcon}, 'With Start Icon and Tokens'),
  single('WithEntriesOnFocus', {label: base.label, placeholder: 'Click to see suggestions...'}, [], {hasEntriesOnFocus: true}, 'With Entries On Focus'),
  overflow('OverflowInline', 'unfocusedInline', 'This text will shift down when the tokenizer expands on focus.', 'Overflow Inline'),
  overflow('OverflowLayer', 'unfocusedLayer', 'This text should not shift when the tokenizer expands on focus.', 'Overflow Layer'),
  OverflowLayerStates,
  story('WithEndContent', args => {
    const tokenizer = field(preselected);
    return () => tokenizer.render({...args, endContent: h(Button, {label: 'Apply', variant: 'primary', size: 'sm'})});
  }, {label: base.label}, 'With End Content'),
  Creatable,
  SizeVariants,
  single('CreatableWithSearch', {label: base.label}, [], {
    hasCreate: true, hasEntriesOnFocus: true, placeholder: 'Search or type a new name...',
  }, 'Creatable + Search'),
  single('DisabledWithMessage', {label: base.label, isDisabled: true, disabledMessage: 'You need edit access to change members'}, firstTwo, {}, undefined, true),
  StatusVariantComparison,
  Loading,
  single('LogicalOrder', {label: base.label, placeholder: 'Add more...', hasClear: true, presentation: 'popover'}, preselected, {}, 'Logical order'),
  single('RtlEndLane', base, users.slice(0, 1), {hasClear: true, presentation: 'popover'}, 'RTL end lane (token + clear)', true),
  LongTokenEndLane,
  {...CaretPlacement, play: playTokenizerCaretPlacement},
  single('SheetPresentation', sheetBase, sheetTags.slice(0, 2), {
    searchSource: sheetTagSource, hasCreate: true, maxMenuItems: 1000, debounceMs: 0, presentation: 'bottom-sheet',
  }, 'Bottom sheet'),
  single('AdaptivePresentation', sheetBase, sheetTags.slice(0, 5), {
    searchSource: sheetTagSource, maxMenuItems: 1000, debounceMs: 0, presentation: 'adaptive',
  }, 'Adaptive (default)'),
  {...SheetPresentationEndContent, viewport: {width: 414, height: 896}},
  {
    ...single('PopoverPresentation', {...base, presentation: 'popover'}, [], {}, 'Popover (every device)'),
    play: replaySearchKeyboard('combobox'),
  },
  SheetPresentationStates,
];

export default stories;
