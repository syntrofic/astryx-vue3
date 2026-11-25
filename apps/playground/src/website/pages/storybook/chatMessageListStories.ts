// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type PropType, type VNodeChild} from 'vue';
import {
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
  ChatSystemMessage,
} from '@syntrofic/core/Chat';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const ConversationView = defineComponent({
  props: {
    density: {
      type: String as PropType<'compact' | 'balanced' | 'spacious'>,
      default: 'balanced',
    },
    align: {type: String as PropType<'top' | 'bottom'>, default: 'bottom'},
    isStreaming: Boolean,
  },
  setup: (props) => () => renderConversation(props),
});

const pendingOlderMessages = () =>
  new Promise<void>(() => {
    // Hold the documented pending state for repeatable browser evidence.
  });

const renderConversation = (args: {
  density: 'compact' | 'balanced' | 'spacious';
  align: 'top' | 'bottom';
  isStreaming: boolean;
}) =>
  h(
    'div',
    {style: {height: '440px', display: 'flex', flexDirection: 'column'}},
    [
      h(
        ChatMessageList,
        {...args},
        {
          default: () => [
            h(
              ChatSystemMessage,
              {variant: 'divider'},
              {default: () => ['Today']},
            ),
            h(
              ChatMessage,
              {sender: 'user'},
              {
                default: () => [
                  h(ChatMessageBubble, null, {
                    default: () => ['Could you summarize the update?'],
                  }),
                ],
              },
            ),
            h(
              ChatMessage,
              {sender: 'assistant'},
              {
                default: () => [
                  h(ChatMessageBubble, null, {
                    default: () => [
                      'The issue is resolved. The next update will include the remaining details.',
                    ],
                  }),
                ],
              },
            ),
          ],
        },
      ),
    ],
  );

const renderEmpty = () =>
  h('div', {style: {display: 'flex', flexWrap: 'wrap', gap: '16px'}}, [
    h(
      'div',
      {
        style: {
          width: '280px',
          height: '320px',
          display: 'flex',
          flexDirection: 'column',
        },
      },
      [
        h(
          ChatMessageList,
          {
            'aria-label': 'Text empty state',
            emptyState: h(Text, null, {default: () => ['No messages yet']}),
          },
          {default: () => [[]]},
        ),
      ],
    ),
    h(
      'div',
      {
        style: {
          width: '280px',
          height: '320px',
          display: 'flex',
          flexDirection: 'column',
        },
      },
      [
        h(
          ChatMessageList,
          {'aria-label': 'Numeric empty state', emptyState: 0},
          {default: () => [[]]},
        ),
      ],
    ),
  ]);

const renderDensityAndAlignment = () =>
  h('div', {style: {display: 'flex', flexWrap: 'wrap', gap: '16px'}}, [
    (['compact', 'balanced', 'spacious'] as const).map((density, index) =>
      h(
        'div',
        {
          key: density,
          style: {
            width: '280px',
            height: '320px',
            display: 'flex',
            flexDirection: 'column',
          },
        },
        [
          h(
            Text,
            {type: 'supporting'},
            {default: () => [density, ' / ', index === 0 ? 'top' : 'bottom']},
          ),
          h(
            ChatMessageList,
            {density: density, align: index === 0 ? 'top' : 'bottom'},
            {
              default: () => [
                h(
                  ChatMessage,
                  {sender: 'assistant'},
                  {
                    default: () => [
                      h(ChatMessageBubble, null, {
                        default: () => ['A short conversation.'],
                      }),
                    ],
                  },
                ),
              ],
            },
          ),
        ],
      ),
    ),
  ]);

const renderOverflow = () =>
  h('div', {style: {height: '220px', overflowY: 'auto'}}, [
    h(
      ChatMessageList,
      {align: 'top'},
      {
        default: () => [
          Array.from({length: 8}, (_, index) =>
            h(
              ChatMessage,
              {key: index, sender: index % 2 === 0 ? 'user' : 'assistant'},
              {
                default: () => [
                  h(ChatMessageBubble, null, {
                    default: () => [
                      'Conversation item ',
                      index + 1,
                      '. This message wraps on narrower screens while the surrounding transcript remains scrollable.',
                    ],
                  }),
                ],
              },
            ),
          ),
        ],
      },
    ),
  ]);

const renderLoadingOlder = () =>
  h(
    'div',
    {style: {height: '320px', display: 'flex', flexDirection: 'column'}},
    [
      h(
        ChatMessageList,
        {align: 'top', scrollToTopAction: pendingOlderMessages},
        {
          default: () => [
            h(
              ChatMessage,
              {sender: 'assistant'},
              {
                default: () => [
                  h(ChatMessageBubble, null, {
                    default: () => [
                      'Earlier message remains readable while older messages load.',
                    ],
                  }),
                ],
              },
            ),
          ],
        },
      ),
    ],
  );

const stories: readonly Fixture[] = [
  {
    name: 'Conversation',
    props: {density: 'balanced', align: 'bottom', isStreaming: false},
    fullscreenArgs: ['isStreaming'],
    argOptions: {
      density: ['compact', 'balanced', 'spacious'],
      align: ['top', 'bottom'],
    },
    view: ConversationView,
  },
  {name: 'Empty', view: storyView(renderEmpty)},
  {name: 'DensityAndAlignment', view: storyView(renderDensityAndAlignment)},
  {name: 'Overflow', view: storyView(renderOverflow)},
  {name: 'LoadingOlder', view: storyView(renderLoadingOlder)},
];
export default stories;
