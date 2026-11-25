// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, Fragment, type VNodeChild} from 'vue';
import {
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
} from '@syntrofic/core/Chat';
import {Avatar} from '@syntrofic/core/Avatar';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

function RendersNothing() {
  return null;
}

const renderDefault = () =>
  h(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        width: 'min(720px, 90vw)',
      },
    },
    [
      h(
        'section',
        {
          'aria-label': 'Sender roles',
          style: {display: 'flex', flexDirection: 'column', gap: '20px'},
        },
        [
          h(
            ChatMessage,
            {
              sender: 'assistant',
              avatar: h(Avatar, {name: 'Astra', size: 'md'}),
              name: 'Astra',
              metadata: h(
                Text,
                {type: 'supporting', color: 'secondary'},
                {default: () => ['Updated just now']},
              ),
            },
            {
              default: () => [
                h(
                  Text,
                  {type: 'body'},
                  {
                    default: () => [
                      'Here is the summary you asked for, with the sender identity and message metadata attached to the message wrapper.',
                    ],
                  },
                ),
              ],
            },
          ),
          h(
            ChatMessage,
            {sender: 'user'},
            {
              default: () => [
                h(ChatMessageBubble, null, {
                  default: () => [
                    'Thanks. Keep the follow-up concise and include the next action.',
                  ],
                }),
              ],
            },
          ),
          h(
            ChatMessage,
            {
              sender: 'system',
              avatar: h(Avatar, {name: 'System', size: 'md'}),
              name: 'System',
              metadata: h('span', null, ['Suppressed metadata']),
            },
            {
              default: () => [
                h(
                  Text,
                  {type: 'supporting', color: 'secondary'},
                  {default: () => ['Conversation archived']},
                ),
              ],
            },
          ),
        ],
      ),
      h('section', {'aria-label': 'Density precedence'}, [
        h(
          ChatMessageList,
          {
            density: 'compact',
            style: {
              border: '1px solid var(--color-border-primary)',
              borderRadius: 'var(--radius-container)',
            },
          },
          {
            default: () => [
              h(
                ChatMessage,
                {
                  sender: 'assistant',
                  avatar: h(Avatar, {name: 'Astra', size: 'sm'}),
                },
                {
                  default: () => [
                    h(ChatMessageBubble, null, {
                      default: () => ['Inherited compact density'],
                    }),
                    h(ChatMessageBubble, null, {
                      default: () => ['Second grouped response'],
                    }),
                  ],
                },
              ),
              h(
                ChatMessage,
                {sender: 'user', density: 'spacious'},
                {
                  default: () => [
                    h(ChatMessageBubble, null, {
                      default: () => [
                        'Explicit spacious density overrides the compact list.',
                      ],
                    }),
                  ],
                },
              ),
            ],
          },
        ),
      ]),
      h(
        'section',
        {
          'aria-label': 'Slots that render nothing',
          style: {display: 'flex', flexDirection: 'column', gap: '20px'},
        },
        [
          h(
            ChatMessage,
            {
              sender: 'assistant',
              avatar: h(RendersNothing, null),
              name: h(Fragment, null),
            },
            {
              metadata: () => [],
              default: () => [
                h(ChatMessageBubble, null, {
                  default: () => [
                    'Empty avatar, name, and metadata slots collapse; the message keeps its fallback label.',
                  ],
                }),
              ],
            },
          ),
          h(
            ChatMessage,
            {sender: 'user', avatar: false, name: '', metadata: false},
            {
              default: () => [
                h(ChatMessageBubble, null, {
                  default: () => ['Booleans and empty strings render no slot.'],
                }),
              ],
            },
          ),
        ],
      ),
      h(
        'section',
        {
          'aria-label': 'Narrow long content',
          style: {width: '320px', maxWidth: '100%'},
        },
        [
          h(
            ChatMessage,
            {sender: 'assistant', name: 'Astra'},
            {
              default: () => [
                h(ChatMessageBubble, null, {
                  default: () => [
                    'Long messages wrap inside a narrow conversation without changing the sender alignment or forcing the message beyond its container. This sentence intentionally expands the content across several lines.',
                  ],
                }),
              ],
            },
          ),
        ],
      ),
    ],
  );

const stories: readonly Fixture[] = [
  {name: 'Default', layout: 'centered', view: storyView(renderDefault)},
];
export default stories;
