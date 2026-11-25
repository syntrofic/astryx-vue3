// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/BaseTypeahead in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, nextTick, ref, useId, type PropType, type VNode} from 'vue';
import {
  BaseTypeahead, Button, createStaticSource, HStack, Icon, RadioList, RadioListItem, Text, Tokenizer, Typeahead, VStack,
  type BaseTypeaheadHandle, type BaseTypeaheadMenu, type BaseTypeaheadProps, type SearchableItem, type SearchSource,
} from '@syntrofic/core';
import {FunnelIcon} from './toolbarStoryIcons';
import type {Fixture} from './storyCatalog';
import {openTypeaheadListbox, typeStoryQuery} from './typeaheadStoryPlay';
import './baseTypeaheadStory.css';

const items: SearchableItem[] = [
  {id: 'react', label: 'React', auxiliaryData: {group: 'Libraries'}},
  {id: 'vue', label: 'Vue', auxiliaryData: {group: 'Libraries'}},
  {id: 'angular', label: 'Angular', auxiliaryData: {group: 'Frameworks'}},
  {id: 'svelte', label: 'Svelte', auxiliaryData: {group: 'Frameworks'}},
  {id: 'long', label: 'A deliberately long framework result that must stay inside the menu', auxiliaryData: {group: 'Frameworks'}},
];
const source = createStaticSource(items);
const emptySource = createStaticSource([]);
const pendingSource: SearchSource = {
  search: () => new Promise(() => {}),
  bootstrap: () => new Promise(() => {}),
};
const delayedSource: SearchSource = {
  search: async query => {
    await new Promise<void>(resolve => setTimeout(resolve, 1000));
    return source.search(query);
  },
  bootstrap: () => [],
};
type Configuration = Partial<Omit<BaseTypeaheadProps, 'value' | 'onChange'>>;
const Demo = defineComponent({
  props: {label: {type: String, default: 'Framework'}, options: Object as PropType<Configuration>, narrow: Boolean},
  setup(props) {
    const selected = ref<SearchableItem | string | null>(null);
    const anchor = ref<HTMLElement | null>(null);
    const generatedId = `base-typeahead-${useId()}`;
    return () => {
      const inputId = props.options?.inputId ?? generatedId;
      const labelId = `${inputId}-label`;
      return h('div', {class: 'base-typeahead-story-group'}, [
        h('label', {class: 'base-typeahead-story-label', id: labelId, for: inputId}, props.label),
        h('div', {ref: anchor, 'data-base-typeahead-anchor': 'true',
          class: ['base-typeahead-story-field', {'base-typeahead-story-field--narrow': props.narrow}]}, [
          h(BaseTypeahead, {
            searchSource: source,
            ...props.options,
            inputId,
            ariaLabelledBy: props.options?.ariaLabelledBy ?? labelId,
            menuAnchor: anchor.value,
            value: selected.value,
            onChange: (next: SearchableItem | string | null) => {selected.value = next;},
          }),
        ]),
      ]);
    };
  },
});
const PendingOverlap = defineComponent({
  setup() {
    const selected = ref<SearchableItem | string | null>(null);
    const tokens = ref<SearchableItem[]>([]);
    return () => h('div', {class: 'base-typeahead-story-stage'}, [
      h(Demo, {label: 'Bare framework', options: {searchSource: delayedSource}}),
      h(Typeahead, {label: 'Single framework', searchSource: delayedSource, value: selected.value,
        onChange: (next: SearchableItem | string | null) => {selected.value = next;}}),
      h(Tokenizer, {label: 'Framework tokens', searchSource: delayedSource, value: tokens.value,
        onChange: (next: SearchableItem[]) => {tokens.value = next;}}),
    ]);
  },
});

type Field = SearchableItem & {values: string[]};
type Filter = {field: Field; value: string};
const fields: Field[] = [
  {id: 'status', label: 'Status', values: ['Open', 'In review', 'Closed']},
  {id: 'priority', label: 'Priority', values: ['High', 'Medium', 'Low']},
  {id: 'owner', label: 'Owner', values: ['Me', 'My team', 'Anyone']},
];
const fieldSource = createStaticSource(fields);
const MenuDemo = defineComponent({
  setup() {
    const anchor = ref<HTMLElement | null>(null);
    const handle = ref<(BaseTypeaheadHandle & {isOpen: () => boolean}) | null>(null);
    const filters = ref<Filter[]>([]);
    const editing = ref<Filter | null>(null);
    const draft = ref('');
    function edit(filter: Filter) {
      editing.value = filter;
      draft.value = filter.value;
      handle.value?.open();
      void nextTick(() => {
        if (editing.value && !handle.value?.isOpen()) handle.value?.open();
      });
    }
    function note(value: string) {
      return h(Text, {type: 'supporting', color: 'secondary', xstyle: {
        paddingBlock: 'var(--spacing-1)', paddingInline: 'var(--spacing-3)',
      }}, {default: () => value});
    }
    function renderMenu(): BaseTypeaheadMenu {
      const filter = editing.value;
      if (!filter) {
        return {role: 'listbox', render: ({listbox, query}) => [
          note(query === '' ? 'Filter by' : `Fields matching “${query}”`),
          listbox, note('Arrow keys move, Enter picks'),
        ]};
      }
      return {role: 'dialog', label: `${filter.field.label} filter`, render: ({close}) => h(VStack, {
        gap: 3, xstyle: {padding: 'var(--spacing-3)', minWidth: '260px'},
      }, {default: () => [
        h(RadioList, {label: filter.field.label, value: draft.value, onChange: (value: string) => {draft.value = value;}}, {
          default: () => filter.field.values.map(value => h(RadioListItem, {key: value, label: value, value})),
        }),
        h(HStack, {gap: 2, hAlign: 'end'}, {default: () => [
          h(Button, {label: 'Cancel', variant: 'secondary', onClick: close}),
          h(Button, {label: 'Apply', variant: 'primary', onClick: () => {
            filters.value = [...filters.value.filter(current => current.field.id !== filter.field.id), {field: filter.field, value: draft.value}];
            close();
          }}),
        ]}),
      ]})};
    }
    return () => h(VStack, {gap: 3, xstyle: {width: '100%', maxWidth: '420px'}}, {default: () => [
      h('div', {ref: anchor, class: 'base-typeahead-story-field base-typeahead-story-menu-field', style: {gap: 'var(--spacing-2)'}}, [
        h(Icon, {icon: FunnelIcon, size: 'sm', color: 'secondary'}),
        h(BaseTypeahead, {
          ref: handle, 'aria-label': 'Add a filter', searchSource: fieldSource, value: null,
          placeholder: 'Add a filter…', hasEntriesOnFocus: true, debounceMs: 0, menuAnchor: anchor.value,
          menu: renderMenu(),
          onChange: (value: SearchableItem | string | null) => {
            const field = value && fields.find(item => item.id === (typeof value === 'string' ? value : value.id));
            if (field) edit(filters.value.find(filter => filter.field.id === field.id) ?? {field, value: field.values[0]!});
          },
          onOpenChange: (open: boolean) => {if (!open) editing.value = null;},
        }),
      ]),
      h(HStack, {gap: 2, wrap: 'wrap'}, {default: () => filters.value.length ? filters.value.map(filter =>
        h(Button, {key: filter.field.id, label: `${filter.field.label}: ${filter.value}`, variant: 'secondary', size: 'sm', onClick: () => edit(filter)}),
      ) : [h(Text, {type: 'supporting', color: 'secondary'}, {default: () => 'No filters'})]}),
    ]});
  },
});

function story(name: string, render: () => VNode, play?: Fixture['play']): Fixture {
  return {name, layout: 'centered', view: defineComponent({name, setup: () => render}), play};
}
function interaction(attr: 'aria-busy' | 'aria-expanded' = 'aria-expanded', query?: string, checkWidth = false): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const input = canvas.querySelector<HTMLInputElement>('[role="combobox"]');
    if (!input) throw new Error('Missing BaseTypeahead combobox');
    const view = input.ownerDocument.defaultView;
    if (!view) throw new Error('The BaseTypeahead replay requires a browser window');
    input.focus();
    input.click();
    if (query !== undefined) await typeStoryQuery(input, query, signal);
    const timeout = view.performance.now() + 3000;
    while (!signal.aborted && view.performance.now() < timeout) {
      if (input.getAttribute(attr) === 'true') {
        if (!checkWidth) return;
        const listbox = openTypeaheadListbox(input);
        const box = listbox?.getBoundingClientRect();
        if (box && listbox && box.left >= 16 && box.right <= view.innerWidth - 16
          && listbox.scrollWidth <= listbox.clientWidth
          && [...listbox.querySelectorAll<HTMLElement>('[role="option"]')].every(option => option.scrollWidth <= option.clientWidth)) return;
      }
      await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
    }
    if (!signal.aborted) throw new Error('BaseTypeahead did not reach the expected state');
  };
}
const stories: readonly Fixture[] = [
  story('Default', () => h(Demo, {options: {placeholder: 'Search frameworks…'}})),
  story('LogicalDropdownPlacement', () => h(Demo, {narrow: true, options: {hasEntriesOnFocus: true, menuWidth: 320, placeholder: 'Focus to open results…'}}), interaction()),
  story('Loading', () => h(Demo, {options: {searchSource: pendingSource, debounceMs: 0, placeholder: 'Type to start a pending search…'}}), interaction('aria-busy', 're')),
  story('EmptyResults', () => h(Demo, {options: {searchSource: emptySource, debounceMs: 0, emptySearchText: 'No matching frameworks'}}), interaction('aria-expanded', 'none')),
  story('EmptyThenPending', () => h(PendingOverlap)),
  story('CustomRenderer', () => h(Demo, {options: {hasEntriesOnFocus: true, renderItem: item =>
    h('span', {style: {display: 'flex', flexDirection: 'column', minWidth: 0}}, [
      h('span', {style: {color: 'var(--color-text-primary)', fontWeight: 500}}, item.label),
      h('span', {style: {color: 'var(--color-text-secondary)', fontSize: 'var(--text-supporting-size)'}},
        (item.auxiliaryData as {group?: string} | undefined)?.group),
    ])}}), interaction()),
  story('DisabledStates', () => h('div', {class: 'base-typeahead-story-stage'}, [
    h(Demo, {label: 'Native disabled', options: {isDisabled: true}}),
    h(Demo, {label: 'Focusable disabled', options: {isDisabled: true, isFocusableDisabled: true}}),
  ])),
  story('SizeVariants', () => h('div', {class: 'base-typeahead-story-stage'},
    (['sm', 'md', 'lg'] as const).map((size, index) => h(Demo, {key: size,
      label: ['Small', 'Medium', 'Large'][index], options: {size, hasEntriesOnFocus: true}})))),
  story('NarrowLongResult', () => h(Demo, {narrow: true, label: 'Framework in a narrow container', options: {hasEntriesOnFocus: true}}), interaction('aria-expanded', undefined, true)),
  story('Menu', () => h(MenuDemo)),
];
export default stories;
