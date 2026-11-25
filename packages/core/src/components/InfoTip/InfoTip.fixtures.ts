// Copyright (c) Meta Platforms, Inc. and affiliates.
// InfoTip fixtures：与官方 InfoTip（React）共用；props 可 JSON 序列化。

/**
 * @file InfoTip.fixtures.ts
 * @output InfoTip 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。
 */

export interface InfoTipFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly InfoTipFixture[] = [
  {
    name: 'default',
    props: {content: 'Editors can change this field; viewers cannot.'},
  },
  {
    name: 'labelled',
    props: {content: '30-day rolling average.', label: 'About this metric'},
  },
  {
    name: 'size-md',
    props: {content: 'Help', size: 'md'},
  },
  {
    name: 'size-lg',
    props: {content: 'Help', size: 'lg'},
  },
];
