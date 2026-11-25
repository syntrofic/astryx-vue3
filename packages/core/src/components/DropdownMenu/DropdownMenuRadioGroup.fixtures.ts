// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DropdownMenuRadioGroup.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖有值 / 无选中值 / 调用方 aria-labelledby 三个分支。
 *   子项（DropdownMenuRadioItem）无法通过 fixture 的元素 schema 构造，且官方
 *   RadioItem 在没有 RadioGroup 上下文时会抛错，因此单选组的 L2 只比较组外壳；
 *   行内行为由单测覆盖（见 README / docs/parity）。
 */

export interface DropdownMenuRadioGroupFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly DropdownMenuRadioGroupFixture[] = [
  {name: 'with-value', props: {value: 'newest', label: 'Sort by'}},
  {name: 'no-value', props: {value: 'none', label: 'Sort by'}},
  {
    name: 'aria-labelledby',
    props: {value: 'newest', label: 'Sort by', 'aria-labelledby': 'sort-heading'},
  },
];
