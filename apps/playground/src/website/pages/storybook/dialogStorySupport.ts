// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {Button, type ButtonVariant} from '@syntrofic/core/Button';
import {Dialog, DialogHeader, type DialogHeaderProps, type DialogProps} from '@syntrofic/core/Dialog';
import {Layout, LayoutContent, LayoutFooter} from '@syntrofic/core/Layout';
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

type Action = (label: string, value: unknown) => void;
type DialogOptions = Omit<DialogProps, 'isOpen'>;

export function dialogStory(name: string, setup: (action: Action) => () => VNodeChild, title?: string): Fixture {
  return {
    name,
    ...(title ? {title} : {}),
    view: defineComponent({
      name: `DialogStory${name}`,
      emits: {action: (_label: string, _value: unknown) => true},
      setup(_props, {emit}) {
        return setup((label, value) => emit('action', label, value));
      },
    }),
  };
}

export function dialogState(action: Action, label = 'Open changed') {
  const open = ref(false);
  const set = (next: boolean) => {
    open.value = next;
    action(label, next);
  };
  return {
    set,
    close: () => set(false),
    opener: (text: string, variant?: ButtonVariant) =>
      h(Button, {label: text, variant, onClick: () => set(true)}),
    render: (body: () => VNodeChild, options: DialogOptions = {}) =>
      h(Dialog, {...options, isOpen: open.value, onOpenChange: set}, {default: body}),
  };
}

export function dialogLayout(header: DialogHeaderProps, content: () => VNodeChild, footer?: () => VNodeChild) {
  return h(Layout, {}, {
    header: () => h(DialogHeader, {...header}),
    content: () => h(LayoutContent, {}, {default: content}),
    ...(footer ? {footer: () => h(LayoutFooter, {}, {default: footer})} : {}),
  });
}

export function dialogText(text: string) {
  return h(Text, {type: 'body'}, () => text);
}

export function dialogActions(...children: VNodeChild[]) {
  return h(HStack, {gap: 2, hAlign: 'end'}, {default: () => children});
}
