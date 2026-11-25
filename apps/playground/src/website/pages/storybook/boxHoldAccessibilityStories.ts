// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {CheckboxInput, CheckboxList, CheckboxListItem, ContextMenu, useLongPress} from '@syntrofic/core';
import {story} from './layerStoryHelpers';

const rowActions = [
  {label: 'Rename', onClick: () => {}}, {label: 'Archive', onClick: () => {}},
];
function useBox() {
  const accepted = ref(false);
  return () => h(CheckboxInput, {
    label: 'Accept terms', value: accepted.value, onChange: (value: boolean) => { accepted.value = value; },
  });
}

export default [
  {...story('InContextMenu', () => {
    const box = useBox();
    const channels = ref<string[]>([]);
    return () => h(ContextMenu, {items: rowActions, label: 'Row actions'}, {default: () => [
      box(), h(CheckboxList, {
        label: 'Notifications', value: channels.value, onChange: (value: string[]) => {channels.value = value;},
      }, {default: () => [
        h(CheckboxListItem, {label: 'Email', value: 'email'}),
        h(CheckboxListItem, {label: 'SMS', value: 'sms'}),
      ]}),
    ]});
  }), title: 'Boxes in a ContextMenu'},
  {...story('InPopoverContextMenu', () => {
    const box = useBox();
    return () => h(ContextMenu, {items: rowActions, label: 'Row actions', presentation: 'popover'}, {default: box});
  }), title: 'A box in a popover ContextMenu'},
  {...story('InLongPressRow', () => {
    const box = useBox();
    const presses = ref(0);
    const {onTouchStart, onTouchMove, onTouchEnd, onTouchCancel} = useLongPress({onLongPress: () => {presses.value++;}});
    return () => h('div', {onTouchStart, onTouchMove, onTouchEnd, onTouchCancel}, [
      box(), h('div', `Long presses: ${presses.value}`),
    ]);
  }), title: 'A box in a long-press row'},
  {...story('InOnContextMenuRow', () => {
    const box = useBox();
    const open = ref(false);
    return () => h('div', {onContextmenu: (event: MouseEvent) => {event.preventDefault(); open.value = true;}}, [
      box(), h('div', `Row menu: ${open.value ? 'open' : 'closed'}`),
    ]);
  }), title: 'A box in an onContextMenu row'},
];
