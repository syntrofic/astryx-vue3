// Copyright (c) Meta Platforms, Inc. and affiliates.
// CheckboxListItem 的 parity fixtures：官方 CheckboxListItem 在无 CheckboxList
// 上下文时按 standalone 模式渲染，可直接和 Vue 版逐个 fixture 比对。

/**
 * @file CheckboxListItem.fixtures.ts
 * @output parity:dom 的输入：覆盖 standalone 的勾选态、description、endContent、
 *   isDisabled、align 分支（collection 模式需要 CheckboxList 上下文，由组件测试覆盖）。
 * @position props 必须可 JSON 序列化。
 */

export interface CheckboxListItemFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly CheckboxListItemFixture[] = [
  {name: 'default', props: {label: 'Email', value: 'email'}},
  {name: 'checked', props: {label: 'Email', value: 'email', isChecked: true}},
  {
    name: 'indeterminate',
    props: {label: 'Select all', value: 'all', isChecked: 'indeterminate'},
  },
  {
    name: 'description',
    props: {label: 'Email', value: 'email', description: 'Daily digest'},
  },
  {
    name: 'end-content',
    props: {label: 'Email', value: 'email', endContent: 'NEW'},
  },
  {
    name: 'disabled',
    props: {label: 'Email', value: 'email', isDisabled: true},
  },
  {
    name: 'disabled-checked',
    props: {label: 'Email', value: 'email', isDisabled: true, isChecked: true},
  },
  {
    name: 'align-first-line',
    props: {label: 'Email', value: 'email', align: 'first-line'},
  },
] as const;
