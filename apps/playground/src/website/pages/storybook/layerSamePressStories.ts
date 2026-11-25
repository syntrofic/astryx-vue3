// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref, type Ref, type VNodeChild} from 'vue';
import {BottomSheet, Button, ContextMenu, DropdownMenu, DropdownMenuItem, Popover, TextInput, type PopoverTriggerRenderProps} from '@syntrofic/core';
import {story} from './layerStoryHelpers';

function anchored(label: string, open: Ref<boolean>, content: () => VNodeChild, trigger: () => VNodeChild) {
  return h(Popover, {label, isModal: false, isOpen: open.value, onOpenChange: value => {open.value = value;}}, {
    trigger: ({ref: anchor}: PopoverTriggerRenderProps) => h('span', {ref: anchor, style: {display: 'inline-flex'}}, [trigger()]),
    content,
  });
}
function menu(label: string, items: Array<[string, () => void]>) {
  return h(DropdownMenu, {button: {label}}, {
    default: () => items.map(([name, action]) => h(DropdownMenuItem, {key: name, label: name, onClick: action})),
  });
}
const inside = (name: string) => h('button', {type: 'button'}, name);

export default [story('MenuRowOpensLayer', () => {
  const item = ref(false);
  const rename = ref(false);
  const name = ref('');
  const sheet = ref(false);
  const context = ref(false);
  const parent = ref(false);
  const child = ref(false);
  const show = (state: Ref<boolean>) => () => {state.value = true;};
  return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '48px'}}, [
    anchored('Item popover', item, () => inside('Inside item popover'),
      () => menu('Actions', [['Open popover', show(item)], ['Open sheet', show(sheet)]])),
    anchored('Rename popover', rename,
      () => h(TextInput, {label: 'New name', value: name.value, onChange: value => {name.value = value;}}),
      () => menu('More', [['Rename', show(rename)]])),
    anchored('Context popover', context, () => h('span', 'Context popover content'),
      () => h(ContextMenu, {label: 'Region actions', items: [{label: 'Open context popover', onClick: show(context)}]},
        {default: () => h('div', {'data-testid': 'context-region', style: {
          padding: '24px', border: '1px dashed currentColor',
        }}, 'Right-click here')})),
    anchored('Parent popover', parent, () => h('div', {
      style: {display: 'flex', flexDirection: 'column', gap: '12px'},
    }, [
      anchored('Child popover', child, () => inside('Inside child popover'),
        () => menu('Child actions', [['Open child', show(child)]])),
      h('span', 'Inside parent popover'),
    ]), () => h(Button, {label: 'Open parent', onClick: show(parent)})),
    h('div', {'data-testid': 'outside', style: {height: '120px'}}, 'Outside'),
    h(BottomSheet, {label: 'Item sheet', isOpen: sheet.value, onOpenChange: value => {sheet.value = value;}}, {
      default: () => h('p', 'Opened from a menu row'),
    }),
  ]);
})];
