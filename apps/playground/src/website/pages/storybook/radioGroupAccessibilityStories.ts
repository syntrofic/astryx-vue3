// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {DropdownMenu, DropdownMenuRadioGroup, DropdownMenuRadioItem} from '@syntrofic/core/DropdownMenu';
import {Pagination} from '@syntrofic/core/Pagination';
import {RadioList, RadioListItem, type RadioListProps} from '@syntrofic/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';
import type {Fixture} from './storyCatalog';

interface RadioOptions extends Pick<RadioListProps, 'orientation' | 'description' | 'isRequired' | 'isDisabled' | 'disabledMessage'> {
  initial?: string;
  direction?: 'ltr' | 'rtl';
  isInvalid?: boolean;
  isExpressDisabled?: boolean;
}

function radioList(action: OverlayStoryAction, {
  initial = 'standard', orientation = 'horizontal', direction = 'ltr', isInvalid, isExpressDisabled, ...options
}: RadioOptions = {}) {
  const value = ref(initial);
  return () => h('div', {dir: direction}, [h(RadioList, {
    ...options, label: 'Delivery speed', value: value.value, orientation,
    status: isInvalid ? {type: 'error', message: 'Please select an option.'} : undefined,
    onChange: next => { value.value = next; action('Change', next); },
  }, {default: () => [
    h(RadioListItem, {label: 'Standard', value: 'standard',
      description: options.description ? 'Arrives in three to five days' : undefined}),
    h(RadioListItem, {label: 'Express', value: 'express', isDisabled: isExpressDisabled}),
    h(RadioListItem, {label: 'Overnight', value: 'overnight'}),
  ]})]);
}

interface SegmentedOptions {
  initial?: string;
  direction?: 'ltr' | 'rtl';
  isDisabled?: boolean;
  disabledMessage?: string;
  isGridDisabled?: boolean;
  hideSelectedLabel?: boolean;
}

function segmentedControl(action: OverlayStoryAction, {
  initial = 'list', direction = 'ltr', isGridDisabled, hideSelectedLabel, ...options
}: SegmentedOptions = {}) {
  const value = ref(initial);
  return () => h('div', {dir: direction}, [h(SegmentedControl, {
    ...options, label: 'View mode', value: value.value,
    onChange: next => { value.value = next; action('Change', next); },
  }, {default: () => [
    h(SegmentedControlItem, {label: 'List', value: 'list', isLabelHidden: hideSelectedLabel,
      icon: hideSelectedLabel ? h('span', {'aria-hidden': 'true'}, '≡') : undefined}),
    h(SegmentedControlItem, {label: 'Grid', value: 'grid', isDisabled: isGridDisabled}),
    h(SegmentedControlItem, {label: 'Table', value: 'table'}),
  ]})]);
}

interface MenuOptions {
  initial?: string;
  described?: boolean;
  isOldestDisabled?: boolean;
}

function menuRadio(action: OverlayStoryAction, {initial = 'newest', described, isOldestDisabled}: MenuOptions = {}) {
  const value = ref(initial || undefined);
  return () => h(DropdownMenu, {button: {label: 'Sort options'}}, {default: () =>
    h(DropdownMenuRadioGroup, {
      label: 'Sort by', value: value.value, hasCloseOnSelect: false,
      onChange: next => { value.value = next; action('Change', next); },
    }, {default: () => [
      h(DropdownMenuRadioItem, {label: 'Newest', value: 'newest'}),
      h(DropdownMenuRadioItem, {label: 'Oldest', value: 'oldest', isDisabled: isOldestDisabled,
        description: described ? 'Oldest items first' : undefined}),
      h(DropdownMenuRadioItem, {label: 'Most viewed', value: 'popular'}),
    ]}),
  });
}

function paginationDots(action: OverlayStoryAction) {
  const page = ref(1);
  return () => h(Pagination, {
    page: page.value, totalPages: 3, variant: 'dots',
    onChange: next => { page.value = next; action('Change', next); },
  });
}

function bindingStory(name: string, binding: string, id: string, setup: Parameters<typeof overlayStory>[1]) {
  return overlayStory(name, setup, {title: `${binding} — ${id}`});
}

const radioDisabledReason = {
  orientation: 'vertical', isDisabled: true, disabledMessage: 'Managed by your administrator',
} as const;
const segmentedDisabledReason = {isDisabled: true, disabledMessage: 'Choose a project to switch views'};
const deliveryDescription = 'Choose a delivery speed.';

const fixtures: readonly Fixture[] = [
  bindingStory('RadioListGroupSelectedLtr', 'RadioList', 'radio-list-group-selected-ltr', radioList),
  bindingStory('RadioListGroupSelectedRtl', 'RadioList', 'radio-list-group-selected-rtl', action =>
    radioList(action, {direction: 'rtl'})),
  bindingStory('RadioListGroupSelectedVertical', 'RadioList', 'radio-list-group-selected-vertical', action =>
    radioList(action, {orientation: 'vertical'})),
  bindingStory('RadioListGroupNoneSelected', 'RadioList', 'radio-list-group-none-selected', action =>
    radioList(action, {initial: '', orientation: 'vertical'})),
  bindingStory('RadioListGroupRequiredInvalidDescribed', 'RadioList', 'radio-list-group-required-invalid-described', action =>
    radioList(action, {initial: '', orientation: 'vertical', description: deliveryDescription, isRequired: true, isInvalid: true})),
  bindingStory('RadioListGroupDisabledWithMessage', 'RadioList', 'radio-list-group-disabled-with-message', action =>
    radioList(action, radioDisabledReason)),
  bindingStory('RadioListOptionUnselectedDescribed', 'RadioListItem', 'radio-list-option-unselected-described', action =>
    radioList(action, {initial: 'express', description: deliveryDescription})),
  bindingStory('RadioListOptionSelected', 'RadioListItem', 'radio-list-option-selected', radioList),
  bindingStory('RadioListOptionDisabled', 'RadioListItem', 'radio-list-option-disabled', action =>
    radioList(action, {isExpressDisabled: true})),
  bindingStory('RadioListOptionGroupDisabled', 'RadioListItem', 'radio-list-option-group-disabled', action =>
    radioList(action, {isDisabled: true, orientation: 'vertical'})),
  bindingStory('RadioListOptionDisabledWithMessage', 'RadioListItem', 'radio-list-option-disabled-with-message', action =>
    radioList(action, radioDisabledReason)),
  bindingStory('SegmentedGroupSelectedLtr', 'SegmentedControl', 'segmented-group-selected-ltr', segmentedControl),
  bindingStory('SegmentedGroupSelectedRtl', 'SegmentedControl', 'segmented-group-selected-rtl', action =>
    segmentedControl(action, {direction: 'rtl'})),
  bindingStory('SegmentedGroupNoneSelected', 'SegmentedControl', 'segmented-group-none-selected', action =>
    segmentedControl(action, {initial: 'not-an-option'})),
  bindingStory('SegmentedGroupDisabled', 'SegmentedControl', 'segmented-group-disabled', action =>
    segmentedControl(action, {isDisabled: true})),
  bindingStory('SegmentedGroupDisabledWithMessage', 'SegmentedControl', 'segmented-group-disabled-with-message', action =>
    segmentedControl(action, segmentedDisabledReason)),
  bindingStory('SegmentedOptionUnselected', 'SegmentedControlItem', 'segmented-option-unselected', segmentedControl),
  bindingStory('SegmentedOptionSelectedHiddenLabel', 'SegmentedControlItem', 'segmented-option-selected-hidden-label', action =>
    segmentedControl(action, {hideSelectedLabel: true})),
  bindingStory('SegmentedOptionDisabled', 'SegmentedControlItem', 'segmented-option-disabled', action =>
    segmentedControl(action, {isGridDisabled: true})),
  bindingStory('SegmentedOptionGroupDisabled', 'SegmentedControlItem', 'segmented-option-group-disabled', action =>
    segmentedControl(action, {isDisabled: true})),
  bindingStory('SegmentedOptionGroupDisabledWithMessage', 'SegmentedControlItem', 'segmented-option-group-disabled-with-message', action =>
    segmentedControl(action, segmentedDisabledReason)),
  bindingStory('PaginationDotsGroup', 'Pagination dots', 'pagination-dots-group', paginationDots),
  bindingStory('PaginationDotUnselected', 'Pagination dot', 'pagination-dot-unselected', paginationDots),
  bindingStory('PaginationDotSelected', 'Pagination dot', 'pagination-dot-selected', paginationDots),
  bindingStory('MenuGroupSelected', 'DropdownMenuRadioGroup', 'menu-group-selected', menuRadio),
  bindingStory('MenuGroupNoneSelected', 'DropdownMenuRadioGroup', 'menu-group-none-selected', action =>
    menuRadio(action, {initial: ''})),
  bindingStory('MenuOptionUnselectedDescribed', 'DropdownMenuRadioItem', 'menu-option-unselected-described', action =>
    menuRadio(action, {described: true})),
  bindingStory('MenuOptionSelected', 'DropdownMenuRadioItem', 'menu-option-selected', menuRadio),
  bindingStory('MenuOptionDisabled', 'DropdownMenuRadioItem', 'menu-option-disabled', action =>
    menuRadio(action, {isOldestDisabled: true})),
];

export default fixtures;
