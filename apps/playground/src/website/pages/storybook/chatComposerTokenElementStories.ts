// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {ChatComposerTokenElement} from '@syntrofic/core/Chat';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const stories: readonly Fixture[] = [
  {
    name: 'BadgeToken',
    layout: 'centered',
    props: {
      token: {
        value: '@ada',
        label: 'Ada',
        variant: 'blue',
      },
    },
    view: ChatComposerTokenElement,
  },
  {
    name: 'CustomToken',
    layout: 'centered',
    view: storyView(() =>
      h(ChatComposerTokenElement, {
        token: {
          value: '#design',
          render: () => h('strong', null, ['Design']),
        },
      }),
    ),
  },
];
export default stories;
