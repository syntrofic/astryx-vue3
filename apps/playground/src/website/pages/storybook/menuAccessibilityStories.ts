// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@syntrofic/core/DropdownMenu';
import type {Fixture} from './storyCatalog';

const actionItems = [
  {label: 'Rename'},
  {label: 'Duplicate'},
  {label: 'Archive', isDisabled: true},
  {label: 'Delete'},
];

function story(name: string, label: string, selectable = false): Fixture {
  return {
    name,
    view: defineComponent({
      name,
      setup() {
        const activations = ref(0);
        function activate() {
          activations.value++;
        }
        const items = actionItems.map(item => ({...item, onClick: activate}));
        const props = {button: {label}, presentation: 'popover'} as const;

        return () => h('div', {'data-a11y-activations': activations.value}, [
          selectable
            ? h(DropdownMenu, props, {default: () => [
              h(DropdownMenuItem, {label: 'Edit', onClick: activate}),
              h(DropdownMenuCheckboxItem, {label: 'Show archived', value: true, onChange: activate}),
              h(DropdownMenuRadioGroup, {value: 'newest', label: 'Sort by', onChange: activate}, {
                default: () => [
                  h(DropdownMenuRadioItem, {value: 'newest', label: 'Newest'}),
                  h(DropdownMenuRadioItem, {value: 'oldest', label: 'Oldest'}),
                ],
              }),
            ]})
            : h(DropdownMenu, {...props, items}),
          h('button', {type: 'button'}, 'After the menu'),
        ]);
      },
    }),
  };
}

const fixtures: readonly Fixture[] = [
  story('DropdownActions', 'Actions'),
  story('DropdownSelectable', 'View', true),
  story('DropdownSelectableCheckboxRow', 'View', true),
];

export default fixtures;
