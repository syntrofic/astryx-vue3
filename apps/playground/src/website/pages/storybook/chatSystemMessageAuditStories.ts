// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {ChatMessageList, ChatSystemMessage} from '@syntrofic/core/Chat';
import {Icon} from '@syntrofic/core/Icon';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const LONG_SYSTEM_MESSAGE =
  'Messages are end-to-end encrypted for everyone in this conversation and on every signed-in device.';

const renderStates = () =>
  h(
    'div',
    {style: {display: 'grid', gap: '24px', width: '480px', maxWidth: '100%'}},
    [
      h(
        ChatSystemMessage,
        {'data-system-message-case': 'default'},
        {default: () => ['Conversation started']},
      ),
      h(
        ChatSystemMessage,
        {
          'data-system-message-case': 'default-icon',
          icon: h(Icon, {icon: 'info', size: 'sm'}),
        },
        {default: () => ['Messages are end-to-end encrypted']},
      ),
      h(
        ChatSystemMessage,
        {'data-system-message-case': 'divider', variant: 'divider'},
        {default: () => ['Today']},
      ),
      h(
        ChatSystemMessage,
        {
          'data-system-message-case': 'divider-icon',
          icon: h(Icon, {icon: 'info', size: 'sm'}),
          variant: 'divider',
        },
        {default: () => ['March 15, 2026']},
      ),
      h(
        ChatMessageList,
        {align: 'top'},
        {
          default: () => [
            h(
              ChatSystemMessage,
              {'data-system-message-case': 'nested-log'},
              {default: () => ['Conversation archived']},
            ),
          ],
        },
      ),
    ],
  );

const renderNarrow = () =>
  h(
    'div',
    {
      style: {
        display: 'grid',
        gap: '24px',
        gridTemplateColumns: 'minmax(0, 1fr)',
        width: '280px',
        maxWidth: '100%',
      },
    },
    [
      h(
        ChatSystemMessage,
        {
          'data-system-message-case': 'narrow-default',
          icon: h(Icon, {icon: 'info', size: 'sm'}),
        },
        {default: () => ['Conversation marked as resolved']},
      ),
      h(
        ChatSystemMessage,
        {'data-system-message-case': 'narrow-divider', variant: 'divider'},
        {default: () => ['March 15, 2026']},
      ),
      h(
        ChatSystemMessage,
        {
          'data-system-message-case': 'long-default',
          icon: h(Icon, {icon: 'info', size: 'sm'}),
        },
        {default: () => [LONG_SYSTEM_MESSAGE]},
      ),
    ],
  );

const stories: readonly Fixture[] = [
  {name: 'States', view: storyView(renderStates)},
  {name: 'Narrow', view: storyView(renderNarrow)},
];
export default stories;
