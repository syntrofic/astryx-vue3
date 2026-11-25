// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {Dialog} from '@syntrofic/core/Dialog';
import {Popover, type PopoverTriggerRenderProps} from '@syntrofic/core/Popover';
import {TextInput} from '@syntrofic/core/TextInput';
import type {Fixture} from './storyCatalog';
import {button, tooltip, tooltipStory as story} from './tooltipStoryHelpers';

const fixtures: readonly Fixture[] = [
  story('PopoverTriggerWithTooltip', () => () => h(Popover, {
    label: 'Options',
    content: button('Inside action', {onClick: () => {}}),
  }, {
    trigger: (props: PopoverTriggerRenderProps) => tooltip({content: 'More options'}, () => button('Options', {...props})),
  }), {title: 'popover trigger that carries a tooltip'}),
  story('DialogTriggerWithTooltip', () => {
    const open = ref(false);
    const name = ref('report.pdf');
    return () => h('div', [
      tooltip({content: 'Rename this file'}, () => button('Rename', {onClick: () => { open.value = true; }})),
      h(Dialog, {
        isOpen: open.value,
        onOpenChange: (next: boolean) => { open.value = next; },
        'aria-label': 'Rename',
      }, {
        default: () => h('form', {
          onSubmit(event: SubmitEvent) {
            event.preventDefault();
            open.value = false;
          },
        }, [h(TextInput, {
          label: 'File name', value: name.value, onChange: (next: string) => { name.value = next; },
        })]),
      }),
    ]);
  }, {title: 'dialog trigger that carries a tooltip, with a text field'}),
];

export default fixtures;
