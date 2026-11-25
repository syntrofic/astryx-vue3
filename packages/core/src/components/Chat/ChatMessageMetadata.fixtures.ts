// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatMessageMetadata parity fixtures。

/**
 * @file ChatMessageMetadata.fixtures.ts
 * @output ChatMessageMetadata 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatMessageMetadata` 的输入。
 *
 * 覆盖：无内容（返回 null）、仅 timestamp、timestamp+footer（分隔符）、
 * 5 个 status（图标 + aria-label + title）、timestamp+status、三者齐全。
 */

export const CHAT_MESSAGE_STATUSES = [
  'sending',
  'sent',
  'delivered',
  'read',
  'error',
] as const;

export const fixtures = [
  {name: 'empty-returns-null', props: {}},
  {name: 'timestamp-only', props: {timestamp: '2:30 PM'}},
  {name: 'timestamp-footer', props: {timestamp: '2:30 PM', footer: 'GPT-5'}},
  ...CHAT_MESSAGE_STATUSES.map(status => ({
    name: `status-${status}`,
    props: {timestamp: '2:30 PM', status},
  })),
  {name: 'timestamp-footer-status', props: {timestamp: '2:30 PM', footer: 'GPT-5', status: 'read'}},
  {name: 'footer-only', props: {footer: 'edited'}},
  {name: 'status-error', props: {status: 'error'}},
] as const;
