// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode} from 'vue';
import {DropdownMenu, type DropdownMenuTriggerProps} from '@syntrofic/core/DropdownMenu';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import type {Fixture} from './storyCatalog';

const items = [
  {label: 'Rename'},
  {label: 'Duplicate'},
  {label: 'Archive', isDisabled: true},
  {label: 'Delete'},
];
const menu = {items, presentation: 'popover'} as const;

function story(name: string, trigger: () => VNode): Fixture {
  return {
    name,
    view: defineComponent({
      name,
      setup: () => () => h('div', [trigger(), h('button', {type: 'button'}, 'After the menu')]),
    }),
  };
}

function renderTrigger({onPointerDown, onKeyDown, onContextMenu, ...props}: DropdownMenuTriggerProps) {
  return h('button', {
    ...props,
    type: 'button',
    onPointerdown: onPointerDown,
    onKeydown: onKeyDown,
    onContextmenu: onContextMenu,
  }, 'Row actions');
}

const fixtures: readonly Fixture[] = [
  story('DropdownButtonClosed', () => h(DropdownMenu, {
    ...menu, button: {label: 'Actions', isDisabled: false},
  })),
  story('DropdownButtonOpen', () => h(DropdownMenu, {
    ...menu, button: {label: 'Actions', isDisabled: false}, isMenuOpen: true, onOpenChange: () => {},
  })),
  story('DropdownRenderTriggerClosed', () => h(DropdownMenu, {...menu, renderTrigger})),
  story('DropdownButtonDisabled', () => h(DropdownMenu, {
    ...menu, button: {label: 'Actions', isDisabled: true},
  })),
  story('MoreMenuClosed', () => h(MoreMenu, {...menu, label: 'More options', isDisabled: false})),
  story('MoreMenuDisabled', () => h(MoreMenu, {...menu, label: 'More options', isDisabled: true})),
];

export default fixtures;
