// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, type VNodeChild} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {TextInput} from '@syntrofic/core/TextInput';
import {dialogStory} from './dialogStorySupport';
import type {Fixture} from './storyCatalog';

type Binding = 'labelled-described' | 'explicit-focus' | 'conditional' | 'no-focusable';
const nativeButton = (label: string, onClick?: () => void) => h('button', {type: 'button', onClick}, label);

function binding(name: string, title: string, state: Binding): Fixture {
  return dialogStory(name, action => {
    const open = ref(false);
    const value = ref('');
    const set = (next: boolean) => {
      open.value = next;
      action('Open changed', next);
    };
    const dismiss = () => nativeButton('Close', () => set(false));
    const named = state === 'labelled-described';
    const explicit = state === 'explicit-focus';
    const conditional = state === 'conditional';
    const aria = named ? {'aria-describedby': 'dialog-contract-description'}
      : conditional ? {'aria-label': 'Sensitive review'}
        : state === 'no-focusable' ? {'aria-label': 'Read terms'} : {};

    function content(): VNodeChild {
      if (named) return [
        h(DialogHeader, {title: 'Review changes'}),
        h('div', {id: 'dialog-contract-description'}, 'Confirm the changes before continuing.'),
        nativeButton('Previous'),
        dismiss(),
      ];
      if (explicit) return [
        h(DialogHeader, {title: 'Edit profile'}),
        nativeButton('Before requested field'),
        h(TextInput, {label: 'Name', value: value.value, hasAutoFocus: true,
          onChange: (next: string) => { value.value = next; }}),
        dismiss(),
      ];
      if (conditional) return open.value ? [
        h(DialogHeader, {title: 'Sensitive review'}),
        h('div', 'This content exists only while the task is open.'),
        dismiss(),
      ] : null;
      return h('div', 'There are no controls in this task.');
    }

    return () => [
      nativeButton('Open contract dialog', () => set(true)),
      nativeButton('Background action'),
      h(Dialog, {...aria, isOpen: open.value, onOpenChange: set, purpose: explicit ? 'form' : 'info'}, {default: content}),
    ];
  }, title);
}

const stories: readonly Fixture[] = [
  binding('LabelledDescribedDefaultTitle', 'labelled-described-default-title', 'labelled-described'),
  binding('ExplicitDescendantFocus', 'explicit-descendant-focus', 'explicit-focus'),
  binding('ConditionalContentFocusRestoration', 'conditional-content-focus-restoration', 'conditional'),
  binding('NoFocusableContent', 'no-focusable-content', 'no-focusable'),
  dialogStory('PointerFocusVisibility', action => {
    const open = ref(false);
    const set = (next: boolean) => {
      open.value = next;
      action('Open changed', next);
    };
    return () => [
      h('button', {type: 'button', tabindex: 0, onClick: () => set(true)}, 'Delete item'),
      h(AlertDialog, {
        isOpen: open.value, onOpenChange: set, title: 'Delete item?',
        description: 'This action cannot be undone.', actionLabel: 'Delete', onAction: () => set(false),
      }),
    ];
  }),
];

export default stories;
