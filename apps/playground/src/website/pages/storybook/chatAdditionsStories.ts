// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ChatMessage, ChatMessageBubble, ChatMessageList} from '@syntrofic/core/Chat';
import {ChatEmojiPicker, ChatReactionBar, ChatTypingIndicator, ChatUnreadDivider, type ChatReaction} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const initialReactions: ChatReaction[] = [
  {emoji: '🎉', count: 4, isSelected: true, label: 'You, Dana, Lee, and Mia reacted with 🎉'},
  {emoji: '👀', count: 2, label: 'Dana and Lee reacted with 👀'},
];
function frame(children: () => VNodeChild) {
  return h('div', {style: {width: '640px', maxWidth: '100%'}}, [
    h(ChatMessageList, {style: {maxWidth: '600px'}}, {default: children}),
  ]);
}
function message(sender: 'user' | 'assistant', text: string, reactions?: () => VNodeChild) {
  return h(ChatMessage, {sender}, {default: () => [
    h(ChatMessageBubble, {}, {default: () => text}),
    reactions?.(),
  ]});
}

export default [
  story('Reactions', () => {
    const reactions = ref(initialReactions);
    function toggle(emoji: string) {
      reactions.value = reactions.value.map(reaction => reaction.emoji === emoji
        ? {...reaction, isSelected: !reaction.isSelected, count: reaction.count + (reaction.isSelected ? -1 : 1)}
        : reaction).filter(reaction => reaction.count > 0);
    }
    function add(emoji: string) {
      const existing = reactions.value.find(reaction => reaction.emoji === emoji);
      if (existing?.isSelected) return;
      reactions.value = existing
        ? reactions.value.map(reaction => reaction.emoji === emoji
          ? {...reaction, isSelected: true, count: reaction.count + 1}
          : reaction)
        : [...reactions.value, {emoji, count: 1, isSelected: true}];
    }
    return () => frame(() => message('assistant',
      'The design review went great. Tokens are approved and we can start testing the new chat affordances next sprint.',
      () => h(ChatReactionBar, {reactions: reactions.value, onToggle: toggle, onAdd: add}),
    ));
  }, {layout: 'centered'}),
  story('TypingAndUnread', () => () => frame(() => [
    message('user', "Sounds good. I'll take the migration notes."),
    h(ChatUnreadDivider),
    message('assistant', "Perfect. I've drafted the rollout checklist and shared it with the team."),
    h(ChatTypingIndicator, {names: ['Ana', 'Ben', 'Casey']}),
  ]), {layout: 'centered'}),
  story('EmojiPicker', () => {
    const selected = ref('🎉');
    return () => h('div', {style: {width: '640px', maxWidth: '100%'}}, [
      h(ChatEmojiPicker, {onSelect: emoji => { selected.value = emoji; }}, {
        default: () => h(Button, {label: 'Pick emoji ' + selected.value, variant: 'secondary'}),
      }),
    ]);
  }, {layout: 'centered'}),
] satisfies readonly Fixture[];
