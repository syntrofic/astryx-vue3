// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';
import {TransferListSelector, type TransferListSelectorProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {BASIC_OPTIONS, GROUPED_OPTIONS, LARGE_POOL_OPTIONS, bulk, initial, isMovable, large, locked, transferFixture,
  unordered, useTransferStory} from './transferListStoryData';

const style = {width: 'min(900px, calc(100vw - 64px))', minHeight: '480px'};
function story(name: string, props: Omit<TransferListSelectorProps, 'value' | 'onChange' | 'reorderable'>,
  initialValue: readonly string[], unit: string, reorder?: boolean | ((key: string) => boolean)) {
  const view = defineComponent({
    setup() {
      const {value, onChange, reorderable} = useTransferStory(initialValue, reorder);
      return () => h(TransferListSelector, {...bulk, ...props, value: value.value, onChange, reorderable,
        triggerLabel: `${value.value.length} ${unit}`,
      });
    },
  });
  return transferFixture(name, view, style);
}
const basic = {label: 'Visible fields', options: BASIC_OPTIONS, selectedLabel: 'Visible fields', availableLabel: 'Available fields'};
const stories: readonly Fixture[] = [
  story('Default', {...basic,
    description: 'Choose which fields appear. Changes take effect immediately, and drag reorder commits on release.',
  }, initial, 'visible fields', true),
  story('StagedChanges', {...basic, commitBehavior: 'staged',
    description: 'Review the complete field selection before applying it.',
  }, initial, 'visible fields', true),
  story('GroupedAndLocked', {
    label: 'Record fields', options: GROUPED_OPTIONS, selectedLabel: 'Shown', availableLabel: 'Hidden',
    description: 'Fields are grouped by purpose. Removal and reordering constraints can be applied independently.',
  }, locked, 'shown fields', isMovable),
  story('Unordered', {
    label: 'Included filters', options: BASIC_OPTIONS, selectedLabel: 'Included', availableLabel: 'Not included',
    description: 'Use an unordered transfer list when selection matters but display order does not.',
  }, unordered, 'included filters'),
  story('NarrowContainer', {
    label: 'Mobile field settings', options: BASIC_OPTIONS, selectedLabel: 'Visible', availableLabel: 'Available',
    width: 'min(360px, calc(100vw - 32px))', placement: 'below',
    description: 'The two panels stack when horizontal space is limited.',
  }, initial, 'visible fields'),
  story('LargePool', {
    label: 'Report fields', options: LARGE_POOL_OPTIONS, selectedLabel: 'In report', availableLabel: 'Available',
    description: 'Search a pool of 200 options while preserving the chosen display order.',
    hasSearch: true, searchPlaceholder: 'Search 200 fields',
  }, large, 'report fields'),
];
export default stories;
