// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {Button, Dialog, DropdownMenu, DropdownMenuItem, Popover} from '@syntrofic/core';
import {story} from './layerStoryHelpers';

export default [
  story('MenuThenDialog', () => {
    const menu = ref(false);
    const dialog = ref(false);
    return () => h('div', [
      h(DropdownMenu, {button: {label: 'Actions'}, isMenuOpen: menu.value, onOpenChange: value => {menu.value = value;}}, {
        default: () => h(DropdownMenuItem, {label: 'Rename', onClick: () => {dialog.value = true;}}),
      }),
      h(Dialog, {isOpen: dialog.value, 'aria-label': 'Rename', onOpenChange: value => {dialog.value = value;}}, {
        default: () => h(Button, {label: 'Done', onClick: () => {dialog.value = false;}}),
      }),
    ]);
  }),
  story('RemountedTrigger', () => {
    const generation = ref(0);
    return () => h(Popover, {label: 'Filter', hasLightDismiss: false}, {
      default: () => h(Button, {key: generation.value, label: `Filter ${generation.value}`}),
      content: () => h(Button, {label: 'Apply', onClick: () => {generation.value++;}}),
    });
  }),
];
