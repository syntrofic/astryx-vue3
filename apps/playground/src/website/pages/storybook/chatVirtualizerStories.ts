// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, nextTick, onMounted, shallowRef} from 'vue';
import {Heading, Text, VStack} from '@syntrofic/core';
import {ChatVirtualizer, type ChatVirtualizerHandle, type ChatVirtualizerItem} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

type Message = {id: number; text: string};
const words = 'the quick brown fox jumps over a lazy dog while the river runs past the old mill and a bell rings twice'.split(' ');
const messages: Message[] = Array.from({length: 10_000}, (_, id) => ({
  id,
  text: `Message ${id + 1}: ${Array.from(
    {length: 4 + ((id * 37) % 60)},
    (_, index) => words[(id + index) % words.length],
  ).join(' ')}`,
}));
const getRowKey = (message: Message) => String(message.id);
const renderItem = ({item}: ChatVirtualizerItem<Message>) => h(VStack, {padding: 3}, {default: () =>
  h(Text, null, () => item.text),
});

const PageScroller = defineComponent({
  setup() {
    const root = shallowRef<HTMLDivElement | null>(null);
    const scrollElement = shallowRef<HTMLElement | null>(null);
    const handle = shallowRef<ChatVirtualizerHandle | null>(null);
    const bindHandle = (value: ChatVirtualizerHandle | null) => { handle.value = value; };
    onMounted(async () => {
      scrollElement.value = (root.value?.ownerDocument.scrollingElement as HTMLElement | null | undefined) ?? null;
      await nextTick();
      if (scrollElement.value != null) handle.value?.anchorToKey('0', 0);
    });
    return () => h('div', {ref: root}, [
      h(VStack, {gap: 0}, {default: () => [
        h(VStack, {gap: 2, padding: 4}, {default: () => [
          h(Heading, {level: 1}, () => 'Conversation history'),
          h(Text, {color: 'secondary'}, () => 'The page scrolls. This header sits above the list, inside the same scroller.'),
        ]}),
        h(ChatVirtualizer<Message>, {
          data: messages,
          getRowKey,
          renderItem,
          estimatedItemSize: 48,
          handleRef: bindHandle,
          scrollElement: scrollElement.value,
        }),
      ]}),
    ]);
  },
});

const stories: readonly Fixture[] = [{name: 'PageScroller', layout: 'fullscreen', view: PageScroller}];
export default stories;
