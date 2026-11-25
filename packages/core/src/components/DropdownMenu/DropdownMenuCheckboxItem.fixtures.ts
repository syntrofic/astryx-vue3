// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DropdownMenuCheckboxItem.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖：未选中/选中/禁用/描述/图标/行尾内容。onChange 是函数，
 *   不属于 fixtures（交互由单测覆盖）。
 */

export interface DropdownMenuCheckboxItemFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DropdownMenuCheckboxItemFixture[] = [
  {name: 'unchecked', props: {label: 'Show archived', value: false}},
  {name: 'checked', props: {label: 'Show archived', value: true}},
  {
    name: 'disabled',
    props: {label: 'Show archived', value: false, isDisabled: true},
  },
  {
    name: 'checked-disabled',
    props: {label: 'Show archived', value: true, isDisabled: true},
  },
  {
    name: 'with-description',
    props: {label: 'Compact mode', description: 'Hide thumbnails', value: true},
  },
  {
    name: 'with-icon-and-end-content',
    props: {label: 'Grid', icon: 'grid', endContent: '⌘G', value: true},
  },
];
