// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type CSSProperties, type VNodeChild} from 'vue';
import {
  ChatMessage,
  ChatMessageBubble,
  ChatMessageMetadata,
} from '@syntrofic/core/Chat';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const fixtureStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
  maxWidth: '720px',
};

const panelStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  padding: '12px',
  border: '1px solid var(--color-border-primary)',
  borderRadius: '8px',
};

const labelStyle: CSSProperties = {
  color: 'var(--color-text-secondary)',
  fontSize: '12px',
  fontWeight: 600,
};

const Panel = defineComponent({
  props: {state: {type: String, required: true}},
  setup:
    (props, {slots}) =>
    () =>
      h(
        'section',
        {'data-bubble-audit-state': props.state, style: panelStyle},
        [h('div', {style: labelStyle}, props.state), slots.default?.()],
      ),
});

const renderStates = () =>
  h('div', {'data-chat-message-bubble-audit': true, style: fixtureStyle}, [
    h(
      Panel,
      {state: 'sender-alignment'},
      {
        default: () => [
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {name: 'Navi'},
                  {default: () => ['Assistant message']},
                ),
              ],
            },
          ),
          h(
            ChatMessage,
            {sender: 'user'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {name: 'You'},
                  {default: () => ['User message']},
                ),
              ],
            },
          ),
        ],
      },
    ),
    h(
      Panel,
      {state: 'filled-and-ghost'},
      {
        default: () => [
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(ChatMessageBubble, null, {
                  default: () => ['Filled assistant bubble'],
                }),
                h(
                  ChatMessageBubble,
                  {variant: 'ghost', width: '100%'},
                  {
                    default: () => [
                      'Ghost assistant content spans the message column',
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
                  default: () => ['Filled user bubble'],
                }),
                h(
                  ChatMessageBubble,
                  {variant: 'ghost'},
                  {default: () => ['Ghost user content']},
                ),
              ],
            },
          ),
        ],
      },
    ),
    h(
      Panel,
      {state: 'assistant-group'},
      {
        default: () => [
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {
                    'data-testid': 'assistant-group-first',
                    group: 'first',
                    name: 'Navi',
                  },
                  {default: () => ['First assistant bubble']},
                ),
                h(
                  ChatMessageBubble,
                  {'data-testid': 'assistant-group-middle', group: 'middle'},
                  {default: () => ['Middle assistant bubble']},
                ),
                h(
                  ChatMessageBubble,
                  {
                    'data-testid': 'assistant-group-last',
                    group: 'last',
                    metadata: h(ChatMessageMetadata, {timestamp: '10:32 AM'}),
                  },
                  {default: () => ['Last assistant bubble']},
                ),
              ],
            },
          ),
        ],
      },
    ),
    h(
      Panel,
      {state: 'user-group'},
      {
        default: () => [
          h(
            ChatMessage,
            {sender: 'user'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {
                    'data-testid': 'user-group-first',
                    group: 'first',
                    name: 'You',
                  },
                  {default: () => ['First user bubble']},
                ),
                h(
                  ChatMessageBubble,
                  {'data-testid': 'user-group-middle', group: 'middle'},
                  {default: () => ['Middle user bubble']},
                ),
                h(
                  ChatMessageBubble,
                  {
                    'data-testid': 'user-group-last',
                    group: 'last',
                    metadata: h(ChatMessageMetadata, {
                      timestamp: '10:33 AM',
                      status: 'read',
                    }),
                  },
                  {default: () => ['Last user bubble']},
                ),
              ],
            },
          ),
        ],
      },
    ),
    h(
      Panel,
      {state: 'density'},
      {
        default: () => [
          (['compact', 'balanced', 'spacious'] as const).map((density) =>
            h(
              ChatMessage,
              {key: density, sender: 'assistant', density: density},
              {
                default: () => [
                  h(ChatMessageBubble, null, {
                    default: () => [density, ' density'],
                  }),
                ],
              },
            ),
          ),
        ],
      },
    ),
    h(
      Panel,
      {state: 'numeric-slots'},
      {
        default: () => [
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {'data-testid': 'numeric-slot-bubble', name: 0, metadata: 0},
                  {default: () => ['Zero is valid React content']},
                ),
              ],
            },
          ),
        ],
      },
    ),
    h(
      Panel,
      {state: 'empty-content'},
      {
        default: () => [
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(ChatMessageBubble, null, {default: () => [null]}),
              ],
            },
          ),
        ],
      },
    ),
  ]);

const renderNarrowLongContent = () =>
  h(
    'div',
    {
      'data-chat-message-bubble-narrow': true,
      style: {...fixtureStyle, width: '320px', maxWidth: '100%'},
    },
    [
      h(
        Panel,
        {state: 'narrow-long-content'},
        {
          default: () => [
            h(
              ChatMessage,
              {sender: 'assistant'},
              {
                default: () => [
                  h(
                    ChatMessageBubble,
                    {name: 'Navi'},
                    {
                      default: () => [
                        'A long message wraps without forcing horizontal scrolling, including the unbroken value abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz0123456789.',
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
                  h(
                    ChatMessageBubble,
                    {width: '100%'},
                    {
                      default: () => [
                        'A full-width bubble remains inside its narrow parent.',
                      ],
                    },
                  ),
                ],
              },
            ),
          ],
        },
      ),
    ],
  );

const stories: readonly Fixture[] = [
  {name: 'States', view: storyView(renderStates)},
  {name: 'NarrowLongContent', view: storyView(renderNarrowLongContent)},
];
export default stories;
