// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file TypeaheadItem.fixtures.ts
 * @output TypeaheadItem 的 parity:dom 输入
 * @position 覆盖 label / description / isDisabled 分支（icon 为 ReactNode，
 *   字符串在 React 是文本节点、在 Vue 是组件/文本投影，差异不可 JSON 对齐，
 *   故 L2 不覆盖 icon，单测覆盖）。
 */

export interface TypeaheadItemFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly TypeaheadItemFixture[] = [
  {name: 'label-only', props: {item: {id: '1', label: 'Jane Doe'}}},
  {
    name: 'label-description',
    props: {item: {id: '1', label: 'Jane Doe'}, description: 'Engineer'},
  },
  {
    name: 'disabled',
    props: {item: {id: '1', label: 'Jane Doe'}, isDisabled: true},
  },
  {
    name: 'group-noop',
    props: {item: {id: '1', label: 'Jane Doe'}, group: 'People'},
  },
];
