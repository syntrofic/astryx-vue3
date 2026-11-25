// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue compositions adapted from the pinned Core/ButtonGroup stories.

import {defineComponent, h, ref} from 'vue';
import {ButtonGroup, type ButtonGroupProps} from '@syntrofic/core/ButtonGroup';
import {Button, type ButtonProps} from '@syntrofic/core/Button';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import type {Component, VNode} from 'vue';
import type {Fixture} from './storyCatalog';
import {
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  BoldIcon,
  ChevronDownIcon,
  ClipboardDocumentIcon,
  ClipboardIcon,
  ItalicIcon,
  ScissorsIcon,
  UnderlineIcon,
} from './buttonGroupStoryIcons';

const iconSize = {width: '16px', height: '16px'};
const inlineIcon = (component: Component) => h(component, {'aria-hidden': true, style: iconSize});

function group(label: string, children: VNode[], props: Partial<ButtonGroupProps> = {}) {
  return h(ButtonGroup, {...props, label}, {default: () => children});
}

function button(label: string, props: Partial<ButtonProps> = {}) {
  return h(Button, {...props, label});
}

function story(name: string, render: () => VNode): Fixture {
  return {name, view: defineComponent({name: `ButtonGroup${name}Story`, setup: () => render})};
}

const SlideAcross = defineComponent({
  name: 'ButtonGroupSlideAcrossStory',
  emits: ['action'],
  setup(_props, {emit}) {
    const pressed = ref<string[]>([]);
    function press(label: string) {
      pressed.value.push(label);
      emit('action', 'Pressed', label);
    }
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px'}}, [
      group('Edit actions', ['Cut', 'Copy', 'Paste'].map(label =>
        button(label, {onClick: () => press(label)})), {size: 'sm'}),
      h('output', {'data-testid': 'slide-log'}, pressed.value.length === 0
        ? 'Nothing pressed'
        : `Pressed: ${pressed.value.join(', ')}`),
    ]);
  },
});

const smallIcon = (icon: Component) => h(Icon, {icon, size: 'sm'});
const rowStyle = {display: 'flex', gap: '16px', alignItems: 'center'};

const buttonGroupStories: readonly Fixture[] = [
  story('Horizontal', () => group('Clipboard actions', [
    button('Copy', {icon: inlineIcon(ClipboardDocumentIcon)}),
    button('Cut', {icon: inlineIcon(ScissorsIcon)}),
    button('Paste', {icon: inlineIcon(ClipboardIcon)}),
  ])),
  {name: 'SlideAcross', view: SlideAcross},
  story('Vertical', () => group('Actions', ['Copy', 'Cut', 'Paste'].map(label => button(label)), {
    orientation: 'vertical',
  })),
  story('IconOnly', () => group('Text formatting', [
    h(IconButton, {label: 'Bold', icon: smallIcon(BoldIcon)}),
    h(IconButton, {label: 'Italic', icon: smallIcon(ItalicIcon)}),
    h(IconButton, {label: 'Underline', icon: smallIcon(UnderlineIcon), tooltip: 'Underline'}),
  ])),
  story('GhostPair', () => group('History', [
    button('Undo', {variant: 'ghost', icon: inlineIcon(ArrowUturnLeftIcon), isIconOnly: true}),
    button('Redo', {variant: 'ghost', icon: inlineIcon(ArrowUturnRightIcon), isIconOnly: true}),
  ])),
  story('Sizes', () => h('div', {style: rowStyle}, [
    group('Small actions', [button('Copy'), button('Paste')], {size: 'sm'}),
    group('Medium actions', [button('Copy'), button('Paste')], {size: 'md'}),
    group('Large actions', [button('Copy'), button('Paste')], {size: 'lg'}),
  ])),
  story('PrimaryVariant', () => group('Save options', [
    button('Save', {variant: 'primary'}),
    button('Save options', {variant: 'primary', icon: inlineIcon(ChevronDownIcon), isIconOnly: true}),
  ])),
  story('SplitButton', () => group('Merge options', [
    button('Merge pull request', {variant: 'primary'}),
    button('More merge options', {variant: 'primary', icon: inlineIcon(ChevronDownIcon), isIconOnly: true}),
  ])),
  story('Mixed', () => group('Edit actions', [
    button('Edit'),
    h(IconButton, {label: 'More options', icon: inlineIcon(ChevronDownIcon)}),
  ])),
  story('WithDropdownMenu', () => group('Approve action', [
    button('Allow once', {variant: 'primary'}),
    h(DropdownMenu, {
      hasChevron: false,
      button: {
        label: 'Allow options',
        variant: 'primary',
        isIconOnly: true,
        icon: h(Icon, {icon: 'chevronDown'}),
      },
      items: [{label: 'Allow for 30 minutes'}, {label: 'Always allow'}],
    }),
  ])),
  story('Disabled', () => h('div', {style: rowStyle}, [
    group('Clipboard actions', ['Copy', 'Cut', 'Paste'].map(label => button(label)), {isDisabled: true}),
    group('History', [
      button('Undo'),
      button('Redo', {isDisabled: true}),
    ]),
  ])),
  story('Elevation', () => h('div', {style: {...rowStyle, gap: '24px'}},
    (['none', 'low', 'med', 'high'] as const).map(elevation =>
      group(elevation, [button('Copy'), button('Paste')], {elevation}),
    ))),
  story('LongLabels', () => h('div', {style: {width: '280px'}}, [
    group('Review actions', [button('Approve and merge immediately'), button('Request changes')]),
  ])),
];

export default buttonGroupStories;
