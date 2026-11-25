// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onScopeDispose, ref, type VNodeChild} from 'vue';
import {Typeahead, TypeaheadItem, type SearchableItem, type SearchSource, type TypeaheadProps, type TypeaheadValue} from '@syntrofic/core/Typeahead';
import {SearchIcon} from '../../../templates/shared/templateIcons';
import {fruits, fruitSource, longFruit, longFruitSource, peopleSource, scrolledSource, shortListSource, slowFruitSource} from './typeaheadStoryData';
import {incrementalPlay} from './typeaheadStoryPlay';
import type {Fixture} from './storyCatalog';
import {replaySearchKeyboard} from './searchKeyboardStoryReplay';

const base = {label: 'Fruit', placeholder: 'Search fruits...'};
function story(name: string, setup: (args: Record<string, unknown>) => () => VNodeChild, props?: Record<string, unknown>, title?: string): Fixture {
  return {
    name, title, props, argOptions: {size: ['sm', 'md', 'lg']},
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        const render = setup(attrs);
        return () => h('div', {style: {width: '320px'}}, [render()]);
      },
    }),
  };
}
function field(initial: TypeaheadValue = null, lock = false) {
  const value = ref<TypeaheadValue>(initial);
  return (options: Partial<TypeaheadProps> = {}) => h(Typeahead, {
    label: 'Fruit',
    searchSource: fruitSource,
    ...options,
    value: value.value,
    onChange: (next: TypeaheadValue) => { if (!lock) value.value = next; },
  });
}

const typeaheadControls = {
  placeholder: undefined, description: '', status: undefined, disabledMessage: undefined, isDisabled: false, isRequired: false,
  isOptional: false, hasEntriesOnFocus: false, hasClear: true, maxMenuItems: 10, minQueryLength: 1, size: 'md',
} satisfies Partial<TypeaheadProps>;

function single(name: string, args: Record<string, unknown>, options: Partial<TypeaheadProps> = {}, title?: string): Fixture {
  const defaults = {...typeaheadControls, ...args};
  const fixture = story(name, attrs => {
    const render = field();
    return () => render({...defaults, ...attrs, ...options});
  }, defaults, title);
  // The shared controls serialize status separately as json.status.
  return {...fixture, fullscreenArgs: ['label', ...Object.keys(typeaheadControls).filter(key => key !== 'status')]};
}

const SizeVariants = story('SizeVariants', () => {
  const small = field();
  const medium = field();
  const large = field();
  return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
    small({label: 'Small (28px)', placeholder: 'Small size', size: 'sm'}),
    medium({label: 'Medium (32px)', placeholder: 'Medium size (default)', size: 'md'}),
    large({label: 'Large (36px)', placeholder: 'Large size', size: 'lg'}),
  ]);
});

const StatusVariantComparison = story('StatusVariantComparison', () => {
  const attached = field();
  const detached = field();
  const tooltip = field();
  const status = {type: 'error', message: 'Please make a selection'} as const;
  return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px', width: '300px'}}, [
    attached({label: 'Attached (default)', status}),
    detached({label: 'Detached', status, statusVariant: 'detached'}),
    tooltip({label: 'Tooltip', status, statusVariant: 'tooltip'}),
  ]);
});
const Loading = story('Loading', () => {
  const render = field();
  return () => h('div', {style: {width: '320px'}}, [
    render({placeholder: 'Type to search…', searchSource: slowFruitSource, hasClear: true, debounceMs: 0}),
  ]);
}, undefined, 'Loading (async source)');

function incremental(
  name: string, title: string, makeSource: () => SearchSource, mode: Parameters<typeof incrementalPlay>[0],
  bottomSpace?: number, maxMenuItems?: number,
): Fixture {
  const placement = bottomSpace === undefined ? undefined : {paddingBlockStart: `calc(100vh - ${bottomSpace}px)`};
  return {
    ...story(name, () => {
      const render = field();
      const source = makeSource();
      onScopeDispose(() => source.cancel?.());
      return () => {
        const content = render({label: 'Assign to', placeholder: 'Search people', searchSource: source, debounceMs: 0, maxMenuItems});
        return placement ? h('div', {style: placement}, [content]) : content;
      };
    }, undefined, title),
    layout: placement ? 'fullscreen' : undefined,
    play: incrementalPlay(mode),
  };
}

const SelectedValueInAContentSizedParent = story('SelectedValueInAContentSizedParent', () => {
  const selected = field(longFruit);
  const empty = field();
  return () => h('div', {style: {display: 'flex', alignItems: 'flex-start', gap: '16px'}}, [
    selected({label: 'Selected', searchSource: longFruitSource, hasClear: true}),
    empty({label: 'Empty', placeholder: 'Type to search…', searchSource: longFruitSource, hasClear: true}),
  ]);
}, undefined, 'Selected value in a content-sized parent');

function renderItem(item: SearchableItem) {
  return h(TypeaheadItem, {item, description: 'Fruit', icon: h(SearchIcon, {width: 16, height: 16, 'aria-hidden': true})});
}
const stories: readonly Fixture[] = [
  {...single('Default', base), play: replaySearchKeyboard('combobox')},
  single('WithBootstrap', {...base, hasEntriesOnFocus: true}, {}, 'With Bootstrap Results'),
  single('ItemWithIcon', {...base, hasEntriesOnFocus: true}, {renderItem}, 'Parts / TypeaheadItem with icon'),
  single('Required', {...base, isRequired: true}),
  single('Optional', {...base, isOptional: true}),
  single('WithDescription', {...base, description: 'Pick your favorite fruit from the list'}),
  single('WithError', {...base, status: {type: 'error', message: 'Please select a fruit'}}),
  single('WithWarning', {...base, status: {type: 'warning', message: 'This fruit may be out of season'}}),
  single('WithSuccess', {...base, status: {type: 'success', message: 'Great choice!'}}),
  single('Disabled', {...base, isDisabled: true}),
  single('DisabledWithMessage', {...base, isDisabled: true, disabledMessage: 'You need the Editor role to change this'}),
  single('NoClear', {...base, hasClear: false}, {}, 'Without Clear Button'),
  single('LimitedResults', {...base, hasEntriesOnFocus: true, maxMenuItems: 3}, {}, 'Max 3 Results'),
  single('MinQueryLength', {
    ...base, label: 'Fruit (type 3 characters)', description: 'The search runs once three characters are typed.', minQueryLength: 3,
  }, {}, 'Minimum Query Length'),
  SizeVariants,
  single('WithStartIcon', {...base, hasEntriesOnFocus: true}, {startIcon: SearchIcon}, 'With Start Icon'),
  StatusVariantComparison,
  Loading,
  incremental('IncrementalResults', 'Incremental results (local first, server appended)', peopleSource, 'append'),
  incremental('IncrementalResultsAboveField', 'Incremental results above the field', peopleSource, 'above', 140),
  incremental('IncrementalResultsScrolled', 'Incremental results in a scrolled list', scrolledSource, 'scrolled', undefined, 30),
  incremental('IncrementalResultsBelowFieldOverflow', 'Incremental results below the field, outgrowing the room', shortListSource, 'below', 280),
  incremental('IncrementalResultsRestingPointer', 'Incremental results under a resting pointer', peopleSource, 'resting'),
  SelectedValueInAContentSizedParent,
  story('LogicalOrder', () => {
    const render = field(longFruit);
    return () => h('div', {style: {width: '320px'}}, [render({searchSource: longFruitSource, hasClear: true})]);
  }, undefined, 'Logical order'),
  story('RtlEndLane', () => {
    const render = field(fruits[0]!, true);
    return () => h('div', {style: {width: '320px'}}, [render({hasClear: true})]);
  }, undefined, 'RTL end lane (selected + clear)'),
];
export default stories;
