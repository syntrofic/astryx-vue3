// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatLayoutScrollButton parity fixtures。

/**
 * @file ChatLayoutScrollButton.fixtures.ts
 * @output ChatLayoutScrollButton 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatLayoutScrollButton` 的输入。
 *
 * 覆盖：可见/隐藏（inert + visibility 分支）、有 label 展开态、className。
 * `onClick` 是必需函数（不可 JSON 序列化；SSR 不调用）。
 */

const noop = () => {};

export const fixtures = [
  {name: 'hidden', props: {isVisible: false, onClick: noop}},
  {name: 'visible', props: {isVisible: true, onClick: noop}},
  {name: 'visible-with-label', props: {isVisible: true, label: 'New messages', onClick: noop}},
  {name: 'hidden-with-label', props: {isVisible: false, label: 'New messages', onClick: noop}},
  {name: 'class-name', props: {isVisible: true, onClick: noop, className: 'consumer-class'}},
] as const;
