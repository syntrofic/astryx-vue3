// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Dialog, DialogHeader, FieldLabel, FormLayout, Icon, Layout, LayoutContent, Text, TextInput, VStack, type FieldLabelProps} from '@syntrofic/core';
import {fieldRadioGroup, fieldStory} from './fieldStoryHelpers';
import type {Fixture} from './storyCatalog';

const keepOpen = () => {};
function search(label: string, labelTooltip: string) {
  return h(TextInput, {label, value: '', isLabelHidden: true, labelTooltip, placeholder: label, onChange: keepOpen});
}

const HiddenLabelInfo = fieldStory('HiddenLabelInfo', () => () =>
  h(VStack, {gap: 6}, {default: () => [
    h(Text, {type: 'body'}, () => 'Directory'),
    search('Search people', 'Searches names and teams.'),
    h(FormLayout, {direction: 'horizontal-labels'}, {default: () => search('Search teams', 'Searches team names.')}),
  ]}),
);

const HiddenLabelInfoInDialog = fieldStory('HiddenLabelInfoInDialog', () => () =>
  h(Dialog, {isOpen: true, onOpenChange: keepOpen, maxHeight: '50vh'}, {default: () =>
    h(Layout, null, {
      header: () => h(DialogHeader, {title: 'Files', onOpenChange: keepOpen}),
      content: () => h(LayoutContent, null, {default: () => [
        search('Search files', 'Searches file names only.'),
        ...Array.from({length: 12}, (_, index) =>
          h(Text, {type: 'body', as: 'p', display: 'block', key: index}, () => `File ${index + 1}`),
        ),
      ]}),
    }),
  }),
);

const groupStyle = {display: 'grid', gap: '6px'};
const States = fieldStory('States', () => {
  function group(props: FieldLabelProps, input: Record<string, unknown> = {}) {
    return h('div', {style: groupStyle}, [
      h(FieldLabel, props),
      h('input', {id: props.inputID, 'aria-describedby': props.descriptionID, ...input}),
    ]);
  }
  return () => h('div', {style: {display: 'grid', gap: '24px', maxWidth: '480px'}}, [
    group({label: 'Email', inputID: 'field-label-default'}, {defaultValue: 'hello@example.com'}),
    group({
      label: 'Workspace', inputID: 'field-label-description',
      description: 'Shown in navigation and invitations.', descriptionID: 'field-label-description-help',
    }),
    group({label: 'Owner', inputID: 'field-label-required', isRequired: true, labelIcon: h(Icon, {icon: 'info'})}, {required: true}),
    group({
      label: 'Nickname', inputID: 'field-label-optional', isOptional: true,
      labelTooltip: 'This name is shown to collaborators.',
    }),
    group({label: 'Archived field', inputID: 'field-label-disabled', isDisabled: true}, {disabled: true}),
    h('div', {style: groupStyle}, [
      h(FieldLabel, {label: 'Visibility', inputID: 'field-label-group', labelID: 'field-label-group-label', isGroupLabel: true}),
      fieldRadioGroup('field-label-group', 'field-label-group-label', 'visibility'),
    ]),
    group({
      label: 'Search', inputID: 'field-label-hidden', description: 'Search every workspace.',
      descriptionID: 'field-label-hidden-help', isLabelHidden: true,
    }, {placeholder: 'Search every workspace'}),
  ]);
});

const stories: readonly Fixture[] = [HiddenLabelInfo, HiddenLabelInfoInDialog, States];
export default stories;
