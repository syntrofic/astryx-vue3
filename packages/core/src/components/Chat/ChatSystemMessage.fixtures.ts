// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatSystemMessage parity fixtures。

/**
 * @file ChatSystemMessage.fixtures.ts
 * @output ChatSystemMessage 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatSystemMessage` 的输入。
 *
 * 覆盖：default / divider 变体、icon（字符串 ReactNode）、className。
 */

export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Conversation started'}},
  {name: 'divider', props: {variant: 'divider'}, slots: {default: 'Today'}},
  {name: 'icon', props: {icon: '!'}, slots: {default: 'Notice'}},
  {name: 'divider-with-icon', props: {variant: 'divider', icon: '!'}, slots: {default: 'Yesterday'}},
  {name: 'empty-text', props: {}, slots: {default: ''}},
  {name: 'class-name', props: {variant: 'default', className: 'consumer-class'}, slots: {default: 'S'}},
] as const;
