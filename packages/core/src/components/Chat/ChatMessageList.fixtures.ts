// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatMessageList parity fixtures。

/**
 * @file ChatMessageList.fixtures.ts
 * @output ChatMessageList 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatMessageList` 的输入。
 *
 * 覆盖：3 个 density、align top/bottom（spacer 条件分支）、gap 覆盖
 * 0 / 1.5 / 10、isStreaming（aria-busy）、emptyState（字符串）、
 * 无 children + 无 emptyState、className / data-testid。
 * `scrollToTopAction` 是函数（不可 JSON 序列化），SSR 无输出，跳过。
 */

export const fixtures = [
  {name: 'default-with-messages', props: {}, slots: {default: 'Row'}},
  {name: 'density-compact', props: {density: 'compact'}, slots: {default: 'Row'}},
  {name: 'density-spacious', props: {density: 'spacious'}, slots: {default: 'Row'}},
  {name: 'align-top', props: {align: 'top'}, slots: {default: 'Row'}},
  {name: 'align-bottom', props: {align: 'bottom'}, slots: {default: 'Row'}},
  {name: 'gap-0', props: {gap: 0}, slots: {default: 'Row'}},
  {name: 'gap-1-5', props: {gap: 1.5}, slots: {default: 'Row'}},
  {name: 'gap-10', props: {gap: 10}, slots: {default: 'Row'}},
  {name: 'is-streaming', props: {isStreaming: true}, slots: {default: 'Row'}},
  {name: 'empty-state', props: {emptyState: 'No messages yet'}},
  {name: 'empty-no-empty-state', props: {}},
  {
    name: 'meta-attrs',
    props: {className: 'consumer-class', 'data-testid': 'list'},
    slots: {default: 'Row'},
  },
] as const;
