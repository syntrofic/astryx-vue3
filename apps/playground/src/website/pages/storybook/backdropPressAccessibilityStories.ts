// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref, shallowRef} from 'vue';
import {
  Button, CommandPalette, ContextMenu, createStaticSource, DateInput, Dialog, Drawer,
  DropdownMenu, InfoTip, Typeahead, type SearchableItem, type ISODateString,
} from '@syntrofic/core';
import {story} from './layerStoryHelpers';

const note = 'A long note to select with the pointer and release past the edge';
const menuItems = [
  {label: 'Rename', onClick: () => {}}, {label: 'Archive', onClick: () => {}},
];
const commands = createStaticSource([{id: 'open', label: 'Open file'}, {id: 'save', label: 'Save file'}]);
const fruits = createStaticSource<SearchableItem>([
  {id: 'apple', label: 'Apple'}, {id: 'apricot', label: 'Apricot'}, {id: 'banana', label: 'Banana'},
]);

export default [
  story('Members', () => {
    const surface = ref<'dialog' | 'drawer' | 'palette' | null>(null);
    const close = (open: boolean) => {if (!open) surface.value = null;};
    const noteAndActions = () => [
      h('input', {'aria-label': 'Note', value: note, style: {width: '100%'}}),
      h(DropdownMenu, {button: {label: 'Actions'}, items: menuItems}),
    ];
    return () => h('div', [
      h(Button, {label: 'Open dialog', onClick: () => {surface.value = 'dialog';}}),
      h(Button, {label: 'Open drawer', onClick: () => {surface.value = 'drawer';}}),
      h(Button, {label: 'Open palette', onClick: () => {surface.value = 'palette';}}),
      h(Dialog, {isOpen: surface.value === 'dialog', 'aria-label': 'Note dialog', onOpenChange: close},
        {default: noteAndActions}),
      h(Drawer, {isOpen: surface.value === 'drawer', label: 'Note drawer', onOpenChange: close},
        {default: noteAndActions}),
      h(CommandPalette, {isOpen: surface.value === 'palette', 'aria-label': 'Commands', searchSource: commands, onOpenChange: close}),
    ]);
  }),
  story('LayersInDialog', () => {
    const open = ref(false);
    const fruit = shallowRef<SearchableItem | null>(null);
    const date = ref<ISODateString>();
    return () => h('div', [
      h(Button, {label: 'Open layers dialog', onClick: () => {open.value = true;}}),
      h(Dialog, {isOpen: open.value, 'aria-label': 'Layers dialog', onOpenChange: openNext => {open.value = openNext;}}, {
        default: () => [
          h(Typeahead, {label: 'Fruit', searchSource: fruits, value: fruit.value, onChange: value => {fruit.value = value;}}),
          h(DateInput, {label: 'Date', value: date.value, onChange: value => {date.value = value ?? undefined;}, presentation: 'popover'}),
          h(InfoTip, {content: 'Help text', label: 'About layers'}),
          h(ContextMenu, {items: menuItems}, {default: () => h('div', {style: {padding: '16px'}}, 'Right-click here')}),
        ],
      }),
    ]);
  }),
];
