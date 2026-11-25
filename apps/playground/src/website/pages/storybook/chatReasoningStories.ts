// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onMounted, onScopeDispose, ref, type VNodeChild} from 'vue';
import {Avatar, ChatMessage, ChatMessageBubble, ChatMessageList, Markdown} from '@syntrofic/core';
import {ChatReasoning} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

function story(name: string, setup: () => () => VNodeChild): Fixture {
  return {
    name,
    layout: 'centered',
    view: defineComponent({
      setup() {
        const render = setup();
        return () => h('div', {style: {width: '600px', padding: '40px'}}, [render()]);
      },
    }),
  };
}

const seasons = `First, I need to understand the constraints:
1. Three fields, three crops (wheat, corn, soy)
2. No adjacent fields can have the same crop
3. No field can repeat its crop from the previous year

For **Year 1**: 3 × 2 × 2 = 12 arrangements...`;

const Collapsed = story('Collapsed', () => () => h(ChatReasoning, {
  duration: '12s',
  children: 'Let me work through the constraints systematically. The farmer has 3 fields and rotates wheat, corn, soy. No same crop in adjacent fields and no same crop in the same field two years in a row...',
}));

const Expanded = story('Expanded', () => () =>
  h(ChatReasoning, {duration: '8s', defaultIsExpanded: true}, {default: () =>
    h(Markdown, {density: 'compact', children: seasons}),
  }),
);

const Streaming = story('Streaming', () => {
  const streaming = ref(true);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onMounted(() => {
    timer = setTimeout(() => { streaming.value = false; }, 5000);
  });
  onScopeDispose(() => clearTimeout(timer));
  return () => h('div', [
    h(ChatReasoning, {
      isStreaming: streaming.value,
      label: 'Thinking',
      children: 'Working through the combinatorial constraints...',
    }),
    streaming.value ? null : h('p', {
      style: {marginTop: '8px', fontSize: '13px', color: 'var(--color-text-secondary)'},
    }, '(Shimmer stopped after 5s)'),
  ]);
});

const CustomLabel = story('CustomLabel', () => () => h(ChatReasoning, {
  label: 'Analyzing', duration: '3s', children: 'Checking the codebase for similar patterns...',
}));

const InMessage = story('InMessage', () => () => h(ChatMessageList, null, {default: () => [
  h(ChatMessage, {sender: 'user'}, {default: () =>
    h(ChatMessageBubble, null, () => 'How many valid planting arrangements are possible over 3 years?'),
  }),
  h(ChatMessage, {sender: 'assistant'}, {
    avatar: () => h(Avatar, {name: 'AI', size: 'md'}),
    default: () => [
      h(ChatReasoning, {duration: '12s', children: 'Let me work through the constraints systematically...'}),
      h(Markdown, {density: 'compact', children: 'There are **42** valid planting arrangements over 3 years.'}),
    ],
  }),
]}));

const stories: readonly Fixture[] = [Collapsed, Expanded, Streaming, CustomLabel, InMessage];
export default stories;
