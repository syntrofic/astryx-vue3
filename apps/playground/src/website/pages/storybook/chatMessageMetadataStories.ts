// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {
  ChatMessage,
  ChatMessageBubble,
  ChatMessageMetadata,
} from '@syntrofic/core/Chat';
import {Button} from '@syntrofic/core/Button';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const renderStates = () =>
  h('div', {style: {display: 'grid', gap: '16px', maxWidth: '640px'}}, [
    (['sending', 'sent', 'delivered', 'read', 'error'] as const).map((status) =>
      h('section', {key: status, 'data-metadata-case': `status-${status}`}, [
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {
                  metadata: h(ChatMessageMetadata, {
                    timestamp: '10:30',
                    status: status,
                  }),
                },
                {default: () => [status, ' message']},
              ),
            ],
          },
        ),
      ]),
    ),
    h('section', {'data-metadata-case': 'assistant-footer'}, [
      h(
        ChatMessage,
        {sender: 'assistant'},
        {
          default: () => [
            h(ChatMessageBubble, null, {default: () => ['Reply']}),
            h(ChatMessageMetadata, {
              timestamp: '10:31',
              footer: h(Button, {
                label: 'Copy reply',
                onClick: () => {},
                size: 'sm',
              }),
            }),
          ],
        },
      ),
    ]),
    h('section', {'data-metadata-case': 'empty-footer'}, [
      h(
        ChatMessage,
        {sender: 'assistant'},
        {
          default: () => [
            h(ChatMessageMetadata, {timestamp: '10:32', footer: false}),
          ],
        },
      ),
    ]),
    h('section', {'data-metadata-case': 'empty-timestamp'}, [
      h(
        ChatMessage,
        {sender: 'assistant'},
        {
          default: () => [
            h(ChatMessageMetadata, {timestamp: false, footer: 'Model info'}),
          ],
        },
      ),
    ]),
    h(
      'section',
      {'data-metadata-case': 'empty-row', style: {minHeight: '24px'}},
      [
        h(
          ChatMessage,
          {sender: 'assistant'},
          {
            default: () => [
              h(ChatMessageMetadata, {timestamp: '', footer: false}),
            ],
          },
        ),
      ],
    ),
    h('section', {'data-metadata-case': 'numeric-slots'}, [
      h(
        ChatMessage,
        {sender: 'user'},
        {default: () => [h(ChatMessageMetadata, {timestamp: 0, footer: 0})]},
      ),
    ]),
    h('section', {'data-metadata-case': 'standalone'}, [
      h(ChatMessageMetadata, {timestamp: '11:00', status: 'read'}),
    ]),
  ]);

const renderNarrowOverflow = () =>
  h(
    'div',
    {
      'data-metadata-case': 'narrow-overflow',
      style: {width: '320px', maxWidth: '100%'},
    },
    [
      h(
        ChatMessage,
        {sender: 'assistant'},
        {
          default: () => [
            h(ChatMessageMetadata, {
              timestamp: '10:32',
              footer:
                'A longer metadata description that can grow when translated into a different language',
              status: 'delivered',
            }),
          ],
        },
      ),
    ],
  );

const stories: readonly Fixture[] = [
  {name: 'States', view: storyView(renderStates)},
  {name: 'NarrowOverflow', view: storyView(renderNarrowOverflow)},
];
export default stories;
