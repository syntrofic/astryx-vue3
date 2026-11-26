// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {CheckboxInput, type CheckboxInputProps, type CheckboxInputValue} from '@syntrofic/core/CheckboxInput';
import {CheckboxList, CheckboxListItem, type CheckboxListItemProps} from '@syntrofic/core/CheckboxList';
import {DropdownMenu, DropdownMenuCheckboxItem, type DropdownMenuCheckboxItemProps} from '@syntrofic/core/DropdownMenu';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {List} from '@syntrofic/core/List';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import type {Fixture} from './storyCatalog';

type Binding = 'CheckboxInput' | 'CheckboxListItem' | 'DropdownMenuCheckboxItem' | 'SelectableCard';
type Action = (value: boolean | string[]) => void;

function story(name: string, id: string, binding: Binding, setup: (action: Action) => () => VNodeChild): Fixture {
  return {
    name,
    title: `${binding} — ${id}`,
    view: defineComponent({
      name: `CheckboxA11y${name}`,
      emits: {action: (_label: string, _value: boolean | string[]) => true},
      setup(_props, {emit}) {
        return setup(value => emit('action', 'Selection changed', value));
      },
    }),
  };
}

function input(
  name: string, id: string, props: CheckboxInputProps,
  {handlerless = false, requiredForm = false} = {},
) {
  return story(name, `input-${id}`, 'CheckboxInput', action => {
    const value = ref<CheckboxInputValue>(props.value ?? false);
    const render = () => h(CheckboxInput, {
      ...props, value: value.value,
      onChange: handlerless ? undefined : (next: boolean) => { value.value = next; action(next); },
    });
    return requiredForm ? () => h(FormLayout, {defaultOptionality: 'required'}, {default: render}) : render;
  });
}

const visibleLabel = (text: string) => h('span', {'data-a11y-visible-label': ''}, text);

function standalone(
  name: string, id: string, label: string,
  options: Omit<CheckboxListItemProps, 'label' | 'onCheck'> = {},
  {plain = false, omitAria = false, handlerless = false} = {},
) {
  return story(name, `list-item-${id}`, 'CheckboxListItem', action => {
    const value = ref<CheckboxInputValue>(options.isChecked ?? false);
    return () => h(List, {}, {default: () => h(CheckboxListItem, {
      ...options,
      label: plain ? label : undefined,
      ariaLabel: plain || omitAria ? undefined : label,
      'data-a11y-visible-label': plain ? '' : undefined,
      isChecked: value.value,
      onCheck: handlerless ? undefined : (next: boolean) => { value.value = next; action(next); },
    }, plain ? undefined : {default: () => visibleLabel(label)})});
  });
}

function collection(name: string, id: string, mode: 'normal' | 'readonly' | 'disabled' = 'normal') {
  return story(name, `list-item-${id}`, 'CheckboxListItem', action => {
    const value = ref(['email']);
    return () => h(CheckboxList, {
      label: 'Notification methods', value: value.value,
      isDisabled: mode === 'disabled', isReadOnly: mode === 'readonly',
      disabledMessage: mode === 'disabled' ? 'Managed by your administrator' : undefined,
      onChange: mode === 'readonly' ? undefined : (next: string[]) => {
        if (mode === 'normal') { value.value = next; action(next); }
      },
    }, {default: () => mode === 'readonly'
      ? h(CheckboxListItem, {'data-a11y-visible-label': '', label: 'Email', value: 'email'})
      : h(CheckboxListItem, {ariaLabel: 'Email', value: 'email'}, {default: () => visibleLabel('Email')})});
  });
}

function menu(
  name: string, id: string, options: Partial<DropdownMenuCheckboxItemProps> = {}, handlerless = false,
) {
  return story(name, `menu-item-${id}`, 'DropdownMenuCheckboxItem', action => {
    const value = ref(options.value ?? false);
    return () => h(DropdownMenu, {button: {label: 'View options'}}, {default: () => h(DropdownMenuCheckboxItem, {
      ...options, label: 'Show archived', value: value.value,
      onChange: handlerless ? undefined : (next: boolean) => { value.value = next; action(next); },
    })});
  });
}

function card(name: string, id: string, initial: boolean, isDisabled = false) {
  return story(name, `card-${id}`, 'SelectableCard', action => {
    const value = ref(initial);
    return () => h(SelectableCard, {
      'data-a11y-pointer-target': '', label: 'Analytics', isSelected: value.value, isDisabled,
      ...(isDisabled && {role: 'group', 'aria-disabled': true}),
      onChange: (next: boolean) => { value.value = next; action(next); },
    }, {default: () => visibleLabel('Analytics')});
  });
}

const stories: readonly Fixture[] = [
  input('InputUnchecked', 'unchecked', {label: 'Email notifications'}),
  input('InputChecked', 'checked', {label: 'Email notifications', value: true}),
  input('InputMixed', 'mixed', {label: 'Select all notifications', value: 'indeterminate'}),
  input('InputDescribed', 'described', {label: 'Share usage data', description: 'Help improve the product'}),
  input('InputHiddenLabel', 'hidden-label', {label: 'Select row', isLabelHidden: true}),
  input('InputDisabled', 'disabled', {label: 'Managed setting', isDisabled: true}),
  input('InputDisabledWithMessage', 'disabled-with-message', {
    label: 'Managed setting', isDisabled: true, disabledMessage: 'Managed by your administrator',
  }),
  input('InputLoading', 'loading', {label: 'Email notifications', isLoading: true}),
  input('InputReadOnly', 'read-only', {label: 'Policy acknowledged', value: true, isReadOnly: true}),
  input('InputHandlerlessReadOnly', 'handlerless-read-only', {label: 'Policy acknowledged', value: true}, {handlerless: true}),
  input('InputRequired', 'required', {label: 'Accept terms', isRequired: true}),
  input('InputUnderRequiredDefault', 'under-required-default', {label: 'Marketing consent'}, {requiredForm: true}),
  input('InputInvalid', 'invalid', {label: 'Accept terms', status: {type: 'error', message: 'You must accept the terms'}}),
  input('InputWarning', 'warning', {label: 'Enable sharing', status: {type: 'warning', message: 'This setting affects all workspaces'}}),
  input('InputSuccess', 'success', {label: 'Email notifications', value: true, status: {type: 'success', message: 'Preference saved'}}),

  standalone('ListItemUnchecked', 'unchecked', 'Email', {}, {plain: true}),
  collection('ListItemChecked', 'checked'),
  standalone('ListItemMixed', 'mixed', 'Select all', {isChecked: 'indeterminate'}),
  standalone('ListItemDescribed', 'described', 'Email', {description: 'Receive notifications by email'}),
  standalone('ListItemRichLabelVisibleName', 'rich-label-visible-name', 'Pro plan', {}, {omitAria: true}),
  standalone('ListItemDisabled', 'disabled', 'SMS', {isDisabled: true}),
  standalone('ListItemLoading', 'loading', 'Push notifications', {isLoading: true}),
  collection('ListItemReadOnly', 'read-only', 'readonly'),
  standalone('ListItemHandlerlessReadOnly', 'handlerless-read-only', 'Completed task',
    {isChecked: true}, {plain: true, handlerless: true}),
  collection('ListItemGroupDisabledWithMessage', 'group-disabled-with-message', 'disabled'),

  menu('MenuItemUnchecked', 'unchecked'),
  menu('MenuItemChecked', 'checked', {value: true}),
  menu('MenuItemDescribed', 'described', {description: 'Include unpublished items'}),
  menu('MenuItemHandlerlessInert', 'handlerless-inert', {}, true),
  menu('MenuItemDisabled', 'disabled', {isDisabled: true}),

  card('CardUnchecked', 'unchecked', false),
  card('CardChecked', 'checked', true),
  card('CardDisabled', 'disabled', false, true),
];

export default stories;
