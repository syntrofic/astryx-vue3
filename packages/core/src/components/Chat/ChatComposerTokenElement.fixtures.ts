// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatComposerTokenElement parity fixtures。

/**
 * @file ChatComposerTokenElement.fixtures.ts
 * @output ChatComposerTokenElement 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatComposerTokenElement` 的输入。
 *
 * 覆盖：Badge 型 token（label / variant / icon 字符串）、默认变体、
 * className。自定义 `render` token 由单测覆盖。
 */

export const fixtures = [
  {name: 'neutral-badge', props: {token: {value: '@alice', label: '@alice'}}},
  {
    name: 'colored-badge',
    props: {token: {value: '#tag', label: '#tag', variant: 'blue'}},
  },
  {
    name: 'badge-with-icon',
    props: {token: {value: '42', label: '42', variant: 'info', icon: '!'}},
  },
  {name: 'long-value', props: {token: {value: 'x'.repeat(20), label: '20 chars'}}},
] as const;
