// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatComposer parity fixtures。

/**
 * @file ChatComposer.fixtures.ts
 * @output ChatComposer 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatComposer` 的输入。
 *
 * 覆盖：默认（含 ChatComposerInput 默认输入 + ChatSendButton）、placeholder、
 * isDisabled、density、elevation none、status 两种类型 × top/bottom、
 * 各槽位（字符串 ReactNode）、自定义 sendButton / input（字符串）。
 * `onSubmit` 是必需函数（不可 JSON 序列化；SSR 不调用）。
 */

const noop = () => {};

export const fixtures = [
  {name: 'default', props: {onSubmit: noop}},
  {name: 'placeholder', props: {onSubmit: noop, placeholder: 'Say something'}},
  {name: 'disabled', props: {onSubmit: noop, isDisabled: true}},
  {name: 'density-compact', props: {onSubmit: noop, density: 'compact'}},
  {name: 'density-spacious', props: {onSubmit: noop, density: 'spacious'}},
  {name: 'elevation-none', props: {onSubmit: noop, elevation: 'none'}},
  {name: 'status-error-bottom', props: {onSubmit: noop, status: {type: 'error', message: 'Failed'}}},
  {
    name: 'status-warning-top',
    props: {onSubmit: noop, status: {type: 'warning', message: 'Careful'}, statusPosition: 'top'},
  },
  {name: 'status-without-message', props: {onSubmit: noop, status: {type: 'error'}}},
  {
    name: 'header-slots',
    props: {onSubmit: noop, headerActions: 'A', headerContext: 'Context'},
  },
  {
    name: 'footer-and-send-actions',
    props: {onSubmit: noop, footerActions: 'F', sendActions: 'S'},
  },
  {name: 'drawer', props: {onSubmit: noop, drawer: 'Drawer'}},
  {name: 'custom-input', props: {onSubmit: noop, input: 'Input'}},
  {name: 'custom-send-button', props: {onSubmit: noop, sendButton: 'Send'}},
  {name: 'stop-shown', props: {onSubmit: noop, isStopShown: true, onStop: noop}},
] as const;
