// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatMessage parity fixtures（parity-dom 的输入；每个枚举值 + 条件分支至少一例）。

/**
 * @file ChatMessage.fixtures.ts
 * @output ChatMessage 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatMessage` 的输入。
 *
 * 覆盖：3 个 sender × 3 个 density、avatar / name / metadata（字符串 ReactNode，
 * 可直接走 props）、name 只在与 avatar 同时出现时的 root gap、空 name/metadata
 * 不渲染槽位、className 透传。
 * avatar/name/metadata 的富元素形态（具名插槽）由单测覆盖。
 */

export const CHAT_MESSAGE_SENDERS = ['assistant', 'user', 'system'] as const;
export const CHAT_DENSITIES = ['compact', 'balanced', 'spacious'] as const;

export const fixtures = [
  {name: 'default-assistant', props: {sender: 'assistant'}, slots: {default: 'Hello'}},
  ...CHAT_MESSAGE_SENDERS.map(sender => ({
    name: `sender-${sender}`,
    props: {sender},
    slots: {default: 'Message body'},
  })),
  ...CHAT_DENSITIES.map(density => ({
    name: `density-${density}`,
    props: {sender: 'assistant', density},
    slots: {default: 'Body'},
  })),
  {
    name: 'with-avatar-and-name',
    props: {sender: 'user', avatar: 'A', name: 'Cindy'},
    slots: {default: 'Hi'},
  },
  {
    name: 'with-avatar-density-spacious',
    props: {sender: 'assistant', avatar: 'N', density: 'spacious'},
    slots: {default: 'Hi'},
  },
  {
    name: 'with-metadata',
    props: {sender: 'user', metadata: '2:30 PM'},
    slots: {default: 'Hi'},
  },
  {
    name: 'with-name-metadata-avatar',
    props: {sender: 'assistant', avatar: 'N', name: 'Navi', metadata: 'now'},
    slots: {default: 'Hi'},
  },
  {
    name: 'empty-name-metadata',
    props: {sender: 'assistant', name: '', metadata: ''},
    slots: {default: 'Hi'},
  },
  {
    name: 'numeric-name',
    props: {sender: 'assistant', name: 0},
    slots: {default: 'Hi'},
  },
  {
    name: 'class-name',
    props: {sender: 'assistant', className: 'consumer-class'},
    slots: {default: 'Hi'},
  },
] as const;
