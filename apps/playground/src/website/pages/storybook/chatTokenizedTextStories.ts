// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {
  ChatMessage,
  ChatMessageBubble,
  ChatTokenizedText,
  type ChatComposerToken,
} from '@syntrofic/core/Chat';
import {Icon} from '@syntrofic/core/Icon';
import {UserCircleIcon} from './chatStoryIcons';
import type {Fixture} from './storyCatalog';

const mentions: ChatComposerToken[] = [
  {value: '@cindy', label: '@Cindy Zhang', variant: 'blue'},
  {value: '@navi', label: '@Navi', variant: 'blue'},
  {value: '@alex', label: '@Alex Rivera', variant: 'blue'},
];
const variants: ChatComposerToken[] = [
  {value: '@cindy', label: '@Cindy', variant: 'blue'},
  {value: '#bug', label: '#bug', variant: 'red'},
  {value: '#feat', label: '#feature', variant: 'green'},
];
const rich: ChatComposerToken[] = [
  {
    value: '@cindy',
    render: () =>
      h(
        Badge,
        {label: '@Cindy Zhang', variant: 'blue'},
        {
          icon: () => h(Icon, {icon: UserCircleIcon, size: 'sm'}),
        },
      ),
  },
  {
    value: '@navi',
    render: () =>
      h(
        'span',
        {
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            height: '20px',
            padding: '0 8px',
            borderRadius: '999px',
            background: '#e8def8',
            fontSize: '12px',
          },
        },
        [h('span', {'aria-hidden': true}, '★'), '@Navi'],
      ),
  },
];
const empty: ChatComposerToken[] = [
  {value: '', label: 'Ignored'},
  {value: '@alice', label: '@Alice Rivera', variant: 'blue'},
];

function fixture(
  name: string,
  text: string,
  tokens?: ChatComposerToken[],
  narrow = false,
): Fixture {
  return {
    name,
    layout: 'centered',
    view: defineComponent({
      name: `ChatTokenizedTextStory${name}`,
      setup() {
        function message() {
          return h(
            ChatMessage,
            {sender: 'user'},
            {
              default: () =>
                h(ChatMessageBubble, null, {
                  default: () => h(ChatTokenizedText, {tokens, children: text}),
                }),
            },
          );
        }
        return () =>
          h(
            'div',
            {
              style: {
                boxSizing: 'border-box',
                width: 'min(500px, calc(100vw - 32px))',
                padding: '16px',
              },
            },
            [narrow ? h('div', {style: {maxWidth: '288px'}}, [message()]) : message()],
          );
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  fixture('SingleToken', 'Hey @cindy can you review this?', mentions),
  fixture('MultipleTokens', '@cindy and @alex can @navi help with the review?', mentions),
  fixture('PlainText', 'Just a regular message with no mentions.'),
  fixture('MixedVariants', '@cindy filed #bug and #feat for the sprint', variants),
  fixture('TokensAtEdges', '@cindy this is for @navi', mentions),
  fixture('IconAndCustomTokens', 'Hey @cindy and @navi can you take a look?', rich),
  fixture(
    'EmptyValueNarrow',
    'A longer localized message for @alice remains readable in a narrow conversation when an empty token definition is present.',
    empty,
    true,
  ),
];
export default stories;
