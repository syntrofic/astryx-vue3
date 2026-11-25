// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Storybook v0.7.17 and the shared text-input binding inventory (MIT).
import {defineComponent, h, ref} from 'vue';
import {InputGroup, InputGroupText, TextArea, TextInput, type TextAreaProps, type TextInputProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

function binding(name: string, id: string, props: TextInputProps, initial?: string, inGroup?: boolean): Fixture;
function binding(name: string, id: string, props: TextAreaProps, initial?: string): Fixture;
function binding(name: string, id: string, props: TextInputProps | TextAreaProps, initial = '', inGroup = false): Fixture {
  const isTextarea = id.startsWith('textarea-');
  return {
    name,
    title: `${isTextarea ? 'TextArea' : 'TextInput'} — ${id}`,
    view: defineComponent({
      name,
      setup() {
        const value = ref(initial);
        function setValue(next: string) {
          value.value = next;
        }
        function input() {
          return h(TextInput, {...(props as TextInputProps), 'data-a11y-text-input-subject': '', value: value.value, onChange: setValue});
        }
        return () => {
          if (isTextarea) {
            return h(TextArea, {...(props as TextAreaProps), 'data-a11y-text-input-subject': '', value: value.value, onChange: setValue});
          }
          return inGroup ? h(InputGroup, {label: 'Price', description: 'Enter the amount in USD.'}, {
            default: () => [h(InputGroupText, null, {default: () => '$'}), input()],
          }) : input();
        };
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  binding('InputEmptyPlaceholder', 'input-empty-placeholder', {label: 'Name', placeholder: 'Enter your name'}),
  binding('InputValued', 'input-valued', {label: 'Name'}, 'Ada Lovelace'),
  binding('InputHiddenLabel', 'input-hidden-label', {label: 'Search', isLabelHidden: true, placeholder: 'Search'}),
  binding('InputDescribed', 'input-described', {label: 'Display name', description: 'Use the name shown on your profile.'}),
  binding('InputOptional', 'input-optional', {label: 'Nickname', isOptional: true}),
  binding('InputRequired', 'input-required', {label: 'Username', isRequired: true}),
  binding('InputError', 'input-error', {label: 'Email', status: {type: 'error', message: 'Enter a valid email address.'}}, 'invalid@'),
  binding('InputErrorWithoutMessage', 'input-error-without-message', {label: 'Email', status: {type: 'error'}}, 'invalid@'),
  binding('InputWarningDetached', 'input-warning-detached', {
    label: 'Username', status: {type: 'warning', message: 'This username may be taken.'}, statusVariant: 'detached',
  }, 'user123'),
  binding('InputSuccessTooltip', 'input-success-tooltip', {
    label: 'Username', status: {type: 'success', message: 'Username is available.'}, statusVariant: 'tooltip',
  }, 'validuser'),
  binding('InputDisabled', 'input-disabled', {label: 'Owner', isDisabled: true}, 'Locked'),
  binding('InputDisabledWithMessage', 'input-disabled-with-message', {
    label: 'Owner', isDisabled: true, disabledMessage: 'You need the Editor role to change this.',
  }, 'alice@example.com'),
  binding('InputReadOnly', 'input-read-only', {label: 'Account number', isReadOnly: true}, 'ACCT-4417-9920'),
  binding('InputPassword', 'input-password', {label: 'Password', type: 'password'}),
  binding('InputGroupDescribed', 'input-group-described', {label: 'Amount', isLabelHidden: true}, '', true),
  binding('TextareaEmptyPlaceholder', 'textarea-empty-placeholder', {label: 'Description', placeholder: 'Enter a description'}),
  binding('TextareaValued', 'textarea-valued', {label: 'Notes'}, 'Existing notes'),
  binding('TextareaHiddenLabel', 'textarea-hidden-label', {label: 'Comments', isLabelHidden: true, placeholder: 'Comment'}),
  binding('TextareaDescribed', 'textarea-described', {label: 'Description', description: 'Summarize the change.'}),
  binding('TextareaOptional', 'textarea-optional', {label: 'Additional notes', isOptional: true}),
  binding('TextareaRequired', 'textarea-required', {label: 'Feedback', isRequired: true}),
  binding('TextareaError', 'textarea-error', {
    label: 'Description', status: {type: 'error', message: 'Description must be at least 50 characters.'},
  }, 'Too short'),
  binding('TextareaErrorWithoutMessage', 'textarea-error-without-message', {label: 'Description', status: {type: 'error'}}, 'Invalid'),
  binding('TextareaWarningDetached', 'textarea-warning-detached', {
    label: 'Content', status: {type: 'warning', message: 'Content may need review.'}, statusVariant: 'detached',
  }, 'Review this text'),
  binding('TextareaSuccessTooltip', 'textarea-success-tooltip', {
    label: 'Description', status: {type: 'success', message: 'Description looks good.'}, statusVariant: 'tooltip',
  }, 'Complete description'),
  binding('TextareaDisabled', 'textarea-disabled', {label: 'Notes', isDisabled: true}, 'Locked notes'),
  binding('TextareaDisabledWithMessage', 'textarea-disabled-with-message', {
    label: 'Notes', isDisabled: true, disabledMessage: 'Notes are locked after submission.',
  }, 'Locked notes'),
  binding('TextareaReadOnly', 'textarea-read-only', {label: 'Import summary', isReadOnly: true}, 'Generated by the importer.'),
  binding('TextareaOverLimit', 'textarea-over-limit', {label: 'Summary', maxLength: 5}, 'abcdef'),
];
export default stories;
