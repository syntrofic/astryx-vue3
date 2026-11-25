// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatMessageBubble parity fixtures。

/**
 * @file ChatMessageBubble.fixtures.ts
 * @output ChatMessageBubble 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatMessageBubble` 的输入。
 *
 * 覆盖：filled / ghost 变体、3 个 group、width（字符串 / 数字）、name /
 * metadata（字符串）、className。context 缺省时 sender=assistant、
 * density=balanced（与官方一致）。
 */

export const CHAT_BUBBLE_VARIANTS = ['filled', 'ghost'] as const;
export const CHAT_BUBBLE_GROUPS = ['first', 'middle', 'last'] as const;

export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Hello!'}},
  ...CHAT_BUBBLE_VARIANTS.map(variant => ({
    name: `variant-${variant}`,
    props: {variant},
    slots: {default: 'Bubble'},
  })),
  ...CHAT_BUBBLE_GROUPS.map(group => ({
    name: `group-${group}`,
    props: {group},
    slots: {default: 'Bubble'},
  })),
  {name: 'width-percent', props: {width: '100%'}, slots: {default: 'Wide'}},
  {name: 'width-number', props: {width: 320}, slots: {default: 'Fixed'}},
  {name: 'ghost-width-percent', props: {variant: 'ghost', width: '100%'}, slots: {default: 'W'}},
  {name: 'name-and-metadata', props: {name: 'Cindy', metadata: '2:30 PM'}, slots: {default: 'Hi'}},
  {name: 'empty-name-metadata', props: {name: '', metadata: ''}, slots: {default: 'Hi'}},
  {name: 'class-name', props: {className: 'consumer-class'}, slots: {default: 'Hi'}},
] as const;
