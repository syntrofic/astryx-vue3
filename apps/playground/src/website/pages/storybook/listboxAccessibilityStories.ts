// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';
import {MultiSelector} from '@syntrofic/core/MultiSelector';
import {Selector, type SelectorOptionData, type SelectorOptionType} from '@syntrofic/core/Selector';
import type {Fixture} from './storyCatalog';

const flatOptions: SelectorOptionType[] = [
  {value: 'apple', label: 'Apple'},
  {value: 'banana', label: 'Banana'},
  {value: 'cherry', label: 'Cherry', disabled: true},
];
const groupedOptions: SelectorOptionType[] = [
  {type: 'section', title: 'Citrus', options: [
    {value: 'orange', label: 'Orange'}, {value: 'lemon', label: 'Lemon'},
  ]},
  {type: 'divider'},
  {type: 'section', title: 'Berries', options: [{value: 'blueberry', label: 'Blueberry', disabled: true}]},
];

interface Scenario {
  name: string;
  id: string;
  values: string[];
  grouped?: boolean;
  search?: boolean;
  rtl?: boolean;
  sheet?: boolean;
  loading?: boolean;
  selectAll?: boolean;
}
function fixture(prefix: 'Single' | 'Multiple', scenario: Scenario): Fixture {
  const name = prefix + scenario.name;
  const id = `${prefix.toLowerCase()}-${scenario.id}`;
  const renderOption = scenario.rtl ? (option: SelectorOptionData) => h('span', `${option.label} details`) : undefined;
  const props = {
    label: 'Fruit', options: scenario.grouped ? groupedOptions : flatOptions,
    isDefaultOpen: true, isLabelHidden: scenario.rtl, hasSearch: scenario.search,
    isLoading: scenario.loading, presentation: scenario.sheet ? 'bottom-sheet' as const : undefined,
    renderOption, onChange: () => {},
  };
  return {name, view: defineComponent({
    name: `ListboxAccessibility${name}`,
    setup() {
      return () => h('div', {dir: scenario.rtl ? 'rtl' : 'ltr', 'data-listbox-scenario': id}, [
        prefix === 'Single' ? h(Selector, {...props, value: scenario.values[0]}) :
          h(MultiSelector, {...props, value: scenario.values, hasSelectAll: scenario.selectAll}),
      ]);
    },
  })};
}
function scenarios(multiple: boolean): Scenario[] {
  return [
    {name: 'Unset', id: 'unset', values: []},
    {name: 'Selected', id: 'selected', values: multiple ? ['apple', 'banana'] : ['apple']},
    {name: 'DisabledSelected', id: 'disabled-selected', values: ['cherry']},
    {name: 'Grouped', id: 'grouped', values: ['orange'], grouped: true},
    {name: 'Filtered', id: 'filtered', values: ['orange'], grouped: true, search: true},
    {name: 'CustomRtl', id: 'custom-rtl', values: ['banana'], rtl: true},
    {name: 'Sheet', id: 'sheet', values: ['apple'], sheet: true},
    {name: 'SheetSearch', id: 'sheet-search', values: ['banana'], sheet: true, search: true},
    {name: 'Loading', id: 'loading', values: ['apple'], loading: true},
  ];
}
const stories: readonly Fixture[] = [
  ...scenarios(false).map(scenario => fixture('Single', scenario)),
  ...scenarios(true).map(scenario => fixture('Multiple', scenario)),
  fixture('Multiple', {name: 'SelectAllNone', id: 'select-all-none', values: [], selectAll: true}),
  fixture('Multiple', {name: 'SelectAllPartial', id: 'select-all-partial', values: ['apple'], selectAll: true}),
  fixture('Multiple', {name: 'SelectAllAll', id: 'select-all-all', values: ['apple', 'banana'], selectAll: true}),
];
export default stories;
