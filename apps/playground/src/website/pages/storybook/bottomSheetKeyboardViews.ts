// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, reactive, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {Popover} from '@syntrofic/core/Popover';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {bottomSheetStory, sheetHeading, sheetSection, storySheet, supportingText} from './bottomSheetStorySupport';

const inputLabels = ['Title', 'Author', 'Email', 'Team', 'Project', 'Related task'];
const areas = [
  {label: 'Summary', rows: 4}, {label: 'Context', rows: 6}, {label: 'What changed?', rows: 4},
  {label: 'Suggested follow-up', rows: 4}, {label: 'Comment', rows: 8},
];

const CommentForm = defineComponent({
  name: 'BottomSheetMobileKeyboardCommentForm',
  emits: ['post'],
  setup(_, {emit}) {
    const values = reactive<Record<string, string>>({});
    const field = (label: string) => ({
      label, key: label, value: values[label] ?? '', onChange: (value: string) => { values[label] = value; },
    });
    return () => h(VStack, {gap: 4}, {default: () => [
      sheetHeading('Add a comment'),
      supportingText('Keep the Tall sheet fully expanded, then focus fields near the beginning, middle, and end. The outer sheet remains stationary while its body scrolls each control above the mobile keyboard. Drag it down to the half-height stop and the accommodation stops — only a fully expanded Tall sheet provides it — then drag back up and it resumes.'),
      supportingText('Move the sheet with its handle or close it with Post comment to verify that sheet travel and closing dismiss the keyboard.'),
      h(Divider),
      ...inputLabels.map(label => h(TextInput, {...field(label), type: label === 'Email' ? 'email' : 'text'})),
      ...areas.map(({label, rows}) => h(TextArea, {...field(label), rows})),
      h(Button, {label: 'Post comment', onClick: () => emit('post')}),
    ]});
  },
});

export const mobileKeyboardStory = bottomSheetStory('MobileKeyboard', action => {
  const sheet = storySheet(action);
  return () => [
    sheet.opener('Add a comment'),
    sheet.render({label: 'Add a comment', height: 'tall', snapPoints: [0.5]},
      () => h(Section, {padding: 4}, {default: () => h(CommentForm, {onPost: sheet.close})})),
  ];
}, {title: 'Mobile keyboard'});

const keyboardVariants = [
  'button', 'link', 'text', 'input', 'disabled', 'nested', 'native-scroll', 'radiogroup',
  'slider', 'combobox', 'listbox', 'menu', 'grid', 'tree', 'tablist', 'toolbar',
] as const;
const sheetPurposes = ['info', 'form', 'required'] as const;

function selectControl<T extends string>(label: string, value: T, options: readonly T[], change: (next: T) => void) {
  return h('label', [label, h('select', {
    value,
    onChange: (event: Event) => change((event.target as HTMLSelectElement).value as T),
  }, options.map(option => h('option', {value: option, key: option}, option)))]);
}

function keyboardControl(variant: typeof keyboardVariants[number]) {
  const action = h(Button, {label: 'First action', onClick: () => {}});
  const nestedContent = () => [action, h('div', {style: {height: '200px'}}, 'Nested content')];
  switch (variant) {
    case 'text': return h(Text, {}, () => 'Read the details below.');
    case 'link': return h(Button, {label: 'First link', href: '#reading-end'});
    case 'input': return h(TextInput, {label: 'First input', value: '', onChange: () => {}});
    case 'disabled': return h(Button, {label: 'First action', isDisabled: true});
    case 'nested': return h(ScrollableArea, {label: 'Nested reading', height: 100}, {default: nestedContent});
    case 'native-scroll': return h('div', {style: {overflow: 'auto', height: '100px'}}, nestedContent());
    case 'button': return action;
    default: return h('div', {role: variant}, [action]);
  }
}

export const keyboardDelegationStory = bottomSheetStory('KeyboardDelegation', action => {
  const sheet = storySheet(action, true);
  const variant = ref<typeof keyboardVariants[number]>('button');
  const scrim = ref(false);
  return () => [
    selectControl('Content case', variant.value, keyboardVariants, next => { variant.value = next; }),
    sheet.opener('Before sheet'),
    h(Button, {label: 'Toggle modal', onClick: () => { scrim.value = !scrim.value; }}),
    sheet.render({label: 'Keyboard reading', hasScrim: scrim.value, height: 'capped'}, () =>
      sheetSection([
        sheetHeading('Keyboard reading', 2), keyboardControl(variant.value),
        ...Array.from({length: 24}, (_, index) => h(Text, {key: index}, () =>
          `Paragraph ${index + 1}. Use Arrow or Page keys to read the full content. The sheet keeps native scrolling after keyboard entry.`,
        )),
        variant.value !== 'text' && variant.value !== 'disabled' ? h(Button, {label: 'Last action', onClick: () => {}}) : null,
        h(Text, {id: 'reading-end'}, () => 'End of reading'),
      ], 4, false), scrim.value ? 'modal' : 'nonmodal'),
    h(Button, {label: 'After sheet', onClick: () => {}}),
  ];
});

export const nestedPopoverStory = bottomSheetStory('NestedPopover', action => {
  const sheet = storySheet(action);
  const scrim = ref(false);
  const purpose = ref<typeof sheetPurposes[number]>('info');
  return () => [
    selectControl('Sheet purpose', purpose.value, sheetPurposes, next => { purpose.value = next; }),
    h(CheckboxInput, {label: 'Show scrim', value: scrim.value, onChange: (next: boolean) => { scrim.value = next; }}),
    sheet.opener('Open sheet'),
    sheet.render({label: 'Reference', hasScrim: scrim.value, purpose: purpose.value, height: 'tall',
      snapPoints: ['96px', '50%'], padding: 6}, () => [
      h(Popover, {label: 'Details', hasAutoFocus: false}, {
        default: () => h(Button, {label: 'About'}), content: () => h('p', 'Nested information'),
      }),
      h(Button, {label: 'Close sheet', onClick: sheet.close}),
    ]),
  ];
});
