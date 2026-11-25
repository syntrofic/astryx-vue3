// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file InputGroupText.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据：覆盖「纯文本无 RTL → dir=ltr」「纯文本含 RTL →
 *   不加 dir」「富节点 → 不加 dir」三个分支。
 */

import type {FixtureNode} from '../Field/Field.fixtures';

export interface InputGroupTextFixture {
  name: string;
  props: Record<string, never>;
  slots?: {default?: FixtureNode | FixtureNode[]};
}

export const fixtures: readonly InputGroupTextFixture[] = [
  {
    name: 'text-dollar',
    props: {} as Record<string, never>,
    slots: {default: '$'},
  },
  {
    name: 'text-url-prefix',
    props: {} as Record<string, never>,
    slots: {default: 'https://'},
  },
  {
    name: 'text-rtl',
    props: {} as Record<string, never>,
    slots: {default: 'مرحبا'},
  },
  {
    name: 'text-with-number',
    props: {} as Record<string, never>,
    slots: {default: '123'},
  },
  {
    name: 'rich-node',
    props: {} as Record<string, never>,
    slots: {
      default: {tag: 'span', slots: {default: 'Rich content'}},
    },
  },
];
