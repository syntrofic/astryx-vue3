// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref, type VNodeChild} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {IconButton} from '@syntrofic/core/IconButton';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Popover} from '@syntrofic/core/Popover';
import {Text, type TextType} from '@syntrofic/core/Text';
import {EmojiPicker, type EmojiOption} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

function text(value: string, type: TextType, secondary = false) {
  return h(Text, {type, color: secondary ? 'secondary' : undefined}, {default: () => value});
}
function card(content: () => VNodeChild, width: number | string = 352) {
  return h(Card, {padding: 0, width}, {default: content});
}
function row(children: () => VNodeChild) {
  return h(HStack, {gap: 2, align: 'center'}, {default: children});
}

export default [
  story('Inline', () => {
    const picked = ref<EmojiOption | null>(null);
    return () => h(VStack, {gap: 3, width: 352}, {default: () => [
      row(() => [text('Picked:', 'label'), text(picked.value ? picked.value.emoji + ' ' + picked.value.name : 'Nothing yet', 'body', true)]),
      card(() => h(EmojiPicker, {onSelect: (_emoji, option) => { picked.value = option; }}), '100%'),
    ]});
  }, {layout: 'centered'}),
  story('InAPopover', () => {
    const open = ref(false);
    const selected = ref('');
    return () => row(() => [
      h(Popover, {isOpen: open.value, label: 'Add emoji', padding: 0, width: 352,
        onOpenChange: (next: boolean) => { open.value = next; },
      }, {
        default: () => h(IconButton, {label: 'Add emoji', variant: 'secondary',
          icon: h('span', {'aria-hidden': 'true'}, '🙂')}),
        content: () => h(EmojiPicker, {onSelect: emoji => { selected.value += emoji; open.value = false; }}),
      }),
      text(selected.value || 'Pick some emoji', 'large'),
    ]);
  }, {layout: 'centered'}),
  story('CustomSet', () => () => card(() => h(EmojiPicker, {
    frequentEmojis: [{emoji: '🚀', name: 'Rocket'}, {emoji: '✅', name: 'Check mark button'}],
    categories: [{name: 'Status', emojis: [
      {emoji: '🟢', name: 'Green circle', keywords: ['ok', 'healthy']},
      {emoji: '🟡', name: 'Yellow circle', keywords: ['warning']},
      {emoji: '🔴', name: 'Red circle', keywords: ['error', 'down']},
    ]}],
    onSelect: () => {},
  })), {layout: 'centered'}),
] satisfies readonly Fixture[];
