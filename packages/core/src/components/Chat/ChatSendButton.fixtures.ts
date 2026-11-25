// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatSendButton parity fixtures。

/**
 * @file ChatSendButton.fixtures.ts
 * @output ChatSendButton 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatSendButton` 的输入。
 *
 * 覆盖：send / stop 态、size 两档、isDisabled 覆盖、sendIcon/stopIcon 字符串
 * （官方 ReactNode，字符串可直接走 props）。缺省 context 时 canSend=false
 * → send 态 disabled（与官方一致）。
 */

export const fixtures = [
  {name: 'send-disabled-by-context', props: {}},
  {name: 'send-enabled', props: {isDisabled: false}},
  {name: 'send-size-sm', props: {isDisabled: false, size: 'sm'}},
  {name: 'stop', props: {isStopShown: true}},
  {name: 'stop-size-sm', props: {isStopShown: true, size: 'sm'}},
  {name: 'custom-icons', props: {sendIcon: 'S', stopIcon: 'X'}},
  {name: 'custom-stop-icon', props: {isStopShown: true, stopIcon: 'X'}},
] as const;
