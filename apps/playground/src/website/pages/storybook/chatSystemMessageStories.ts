// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {ChatSystemMessage} from '@syntrofic/core/Chat';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const renderVariants = () =>
  h('div', {style: {display: 'grid', gap: '16px', width: '320px'}}, [
    h(
      ChatSystemMessage,
      {icon: h('span', {'aria-hidden': 'true'}, ['●'])},
      {default: () => ['Conversation started']},
    ),
    h(ChatSystemMessage, {variant: 'divider'}, {default: () => ['Today']}),
  ]);

const stories: readonly Fixture[] = [
  {name: 'Variants', view: storyView(renderVariants)},
];
export default stories;
