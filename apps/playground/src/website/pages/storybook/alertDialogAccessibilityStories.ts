// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import type {Fixture} from './storyCatalog';

function story(name: string, isActionLoading: boolean): Fixture {
  return {
    name,
    view: defineComponent({
      name,
      setup() {
        const open = ref(false);
        return () => h('div', {style: {padding: '24px'}}, [
          h('button', {type: 'button', onClick: () => { open.value = true; }}, 'Delete report'),
          h(AlertDialog, {
            isOpen: open.value,
            onOpenChange: (next: boolean) => { open.value = next; },
            title: 'Delete this report?',
            description: 'This permanently deletes the report and its 12 comments.',
            cancelLabel: 'Keep report',
            actionLabel: 'Delete',
            isActionLoading,
            onAction: () => { open.value = false; },
          }),
        ]);
      },
    }),
  };
}

const fixtures: readonly Fixture[] = [
  story('ModalConfirm', false),
  story('ModalActionLoading', true),
];

export default fixtures;
