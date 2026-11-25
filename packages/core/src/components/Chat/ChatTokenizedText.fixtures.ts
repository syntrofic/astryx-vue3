// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatTokenizedText parity fixtures。

/**
 * @file ChatTokenizedText.fixtures.ts
 * @output ChatTokenizedText 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatTokenizedText` 的输入。
 *
 * 覆盖：无 tokens、单 token、多 token、token 值重复、空 value 忽略、
 * 空文本；自定义 `render` token（函数不可 JSON 化）由单测覆盖。
 */

export const MENTION_TOKENS = [
  {value: '@alice', label: '@alice', variant: 'blue'},
  {value: '@bob', label: '@bob', variant: 'green'},
] as const;

export const fixtures = [
  {name: 'plain-text', props: {}, slots: {default: 'No tokens here'}},
  {name: 'with-tokens', props: {tokens: MENTION_TOKENS}, slots: {default: 'Hi @alice and @bob'}},
  {name: 'single-token', props: {tokens: [{value: '@alice', label: '@alice'}]}, slots: {default: 'Hi @alice'}},
  {
    name: 'repeated-token',
    props: {tokens: [{value: '@alice', label: '@alice', variant: 'blue'}]},
    slots: {default: '@alice and @alice again'},
  },
  {
    name: 'empty-token-value-ignored',
    props: {tokens: [{value: '', label: ''}]},
    slots: {default: 'plain'},
  },
  {name: 'empty-text', props: {}, slots: {default: ''}},
  {name: 'token-at-edges', props: {tokens: [{value: '#tag', label: '#tag'}]}, slots: {default: '#tag middle #tag'}},
] as const;
