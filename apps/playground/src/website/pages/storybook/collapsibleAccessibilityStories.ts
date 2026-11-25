// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Collapsible} from '@syntrofic/core/Collapsible';
import type {Fixture} from './storyCatalog';

interface DisclosureState {
  initialOpen: boolean;
  controlled?: boolean;
  rtl?: boolean;
  chevronPosition?: 'start';
  isDisabled?: boolean;
}

function disclosure(name: string, label: string, state: DisclosureState): Fixture {
  return {
    name,
    layout: 'padded',
    view: defineComponent({
      setup() {
        const open = ref(state.initialOpen);
        return () => h('div', {dir: state.rtl ? 'rtl' : 'ltr'}, [
          h(Collapsible, {
            trigger: label,
            chevronPosition: state.chevronPosition,
            isDisabled: state.isDisabled,
            ...(state.controlled
              ? {isOpen: open.value, onOpenChange: (value: boolean) => { open.value = value; }}
              : {defaultIsOpen: state.initialOpen}),
          }, () => 'Disclosure content'),
          h('button', {type: 'button'}, 'After disclosure'),
        ]);
      },
    }),
  };
}

const fixtures: readonly Fixture[] = [
  disclosure('UncontrolledOpenEndLtr', 'Account details', {initialOpen: true}),
  disclosure('UncontrolledClosedStartRtl', 'Privacy details', {initialOpen: false, chevronPosition: 'start', rtl: true}),
  disclosure('ControlledOpenEndLtr', 'Notification details', {initialOpen: true, controlled: true}),
  disclosure('ControlledClosedStartLtr', 'Security details', {initialOpen: false, controlled: true, chevronPosition: 'start'}),
  disclosure('DisabledOpenEndLtr', 'Archived details', {initialOpen: true, isDisabled: true}),
  disclosure('DisabledClosedStartRtl', 'Restricted details', {initialOpen: false, isDisabled: true, chevronPosition: 'start', rtl: true}),
];

export default fixtures;
