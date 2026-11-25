// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, Fragment, h, ref, type VNodeChild} from 'vue';
import {BottomSheet, type BottomSheetHeight} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import type {Fixture} from './storyCatalog';

const sentence = 'The sheet scrolls its content once it reaches its height, and the last line still clears the bottom edge by the content padding.';
const longText = Array.from({length: 24}, () => sentence).join(' ');
const blocks = () => Array.from({length: 24}, (_, index) =>
  h('p', {key: index, style: {margin: 0}}, `Paragraph ${index + 1}. ${sentence}`),
);

function directContent(name: string, height: BottomSheetHeight, content: () => VNodeChild): Fixture {
  return {
    name,
    view: defineComponent({
      name,
      setup() {
        const open = ref(false);
        return () => h(Fragment, [
          h(Button, {label: 'Open sheet', onClick: () => { open.value = true; }}),
          h(BottomSheet, {
            isOpen: open.value,
            onOpenChange: (next: boolean) => { open.value = next; },
            label: 'Direct content',
            height,
          }, {default: content}),
        ]);
      },
    }),
  };
}

const fixtures: readonly Fixture[] = [
  directContent('HugDirectText', 'hug', () => longText),
  directContent('HugDirectBlocks', 'hug', blocks),
  directContent('CappedDirectBlocks', 'capped', blocks),
];

export default fixtures;
