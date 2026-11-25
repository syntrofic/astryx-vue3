// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';
import {Divider, Text, VStack} from '@syntrofic/core';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import {TransferList, type TransferListProps} from '@syntrofic/lab';
import TransferListColumnSettings from './transferListColumnSettings.vue';
import type {Fixture} from './storyCatalog';
import {BASIC_OPTIONS, LARGE_POOL_OPTIONS, LOCKED_OPTIONS, bulk, initial, isMovable, large,
  locked, transferFixture, unordered, useTransferStory} from './transferListStoryData';

const neutralTheme = defineTheme({name: "transfer-list-story-neutral"});

function example(props: Omit<TransferListProps, 'value' | 'reorderable'>, defaults: readonly string[], reorder?: boolean | ((key: string) => boolean)) {
  return defineComponent({
    setup() {
      const {value, onChange, reorderable} = useTransferStory(defaults, reorder);
      return () => h(TransferList, {...props, value: value.value, onChange, reorderable});
    },
  });
}
const defaults = {label: 'Visible fields', options: BASIC_OPTIONS, selectedLabel: 'Visible fields', availableLabel: 'Available fields'};
const standardDemo = example({...defaults, ...bulk,
  description: 'Move fields between the panels. The selected order is the display order.',
}, initial, true);
const lockedDemo = example({
  ...bulk, label: 'Record fields', options: LOCKED_OPTIONS, selectedLabel: 'Shown', availableLabel: 'Hidden',
  description: 'Transfer and reorder are constrained independently, so a field can be locked in place without being locked in the list.',
}, locked, isMovable);
const unorderedDemo = example({
  ...bulk, label: 'Included filters', options: BASIC_OPTIONS, selectedLabel: 'Included', availableLabel: 'Not included',
  description: 'With reordering off the selected panel loses its drag handles and keyboard reorder.',
}, unordered);
const searchableDemo = example({
  ...bulk, label: 'Report fields', options: LARGE_POOL_OPTIONS, selectedLabel: 'In report', availableLabel: 'Available',
  description: 'One search field filters both panels across a pool of 200 grouped options.',
  hasSearch: true, searchPlaceholder: 'Search 200 fields',
}, large, true);
const emptyDemo = example({
  ...defaults, ...bulk, description: 'Nothing is selected yet, so the selected panel carries its own empty copy.',
  selectedEmptyText: 'No fields are visible yet. Add one from the right.', availableEmptyText: 'Every field is already visible.',
}, []);
const noResultsDemo = example({
  label: 'Report fields', options: BASIC_OPTIONS, selectedLabel: 'In report', availableLabel: 'Available',
  description: 'A query that matches nothing replaces both panels with the no-results copy.',
  hasSearch: true, searchLabel: 'Search report fields', searchPlaceholder: 'Try a term that matches nothing',
  noResultsText: 'No field matches that search.',
}, ['name']);
const empty = defineComponent({setup: () => () => h(VStack, {gap: 4}, {
  default: () => [h(emptyDemo), h(Divider), h(noResultsDemo)],
})});
const matrix = defineComponent({
  setup() {
    function pane(mode: 'light' | 'dark', title: string, nested = false) {
      return h(Theme, {theme: neutralTheme, mode}, {
        default: () => h('div', {style: {
          display: 'grid', gap: 'var(--spacing-3)', padding: 'var(--spacing-4)', border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-container)', background: 'var(--color-background-body)',
        }}, [
          h(Text, {weight: 'bold'}, {default: () => title}),
          h(nested ? lockedDemo : standardDemo),
          mode === 'dark' ? pane('light', 'Light nested inside dark', true) : null,
        ]),
      });
    }
    return () => h(VStack, {gap: 4}, {default: () => [pane('light', 'Light'), pane('dark', 'Dark')]});
  },
});

const style = {width: 'min(760px, calc(100vw - 64px))'};
const stories: readonly Fixture[] = [
  transferFixture('Default', standardDemo, style),
  transferFixture('Locked', lockedDemo, style),
  transferFixture('Unordered', unorderedDemo, style),
  transferFixture('Searchable', searchableDemo, style),
  transferFixture('Empty', empty, style),
  transferFixture('ThemeMatrix', matrix, style),
  transferFixture('TableColumnSettings', TransferListColumnSettings, {width: 'min(1100px, calc(100vw - 64px))', minHeight: '480px'}, 'Advanced: Table column settings'),
];
export default stories;
