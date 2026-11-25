// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DropdownMenuGroup.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖有标题 / 无标题 / 调用方 aria-labelledby 三个分支。
 */

export interface DropdownMenuGroupFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly DropdownMenuGroupFixture[] = [
  {
    name: 'with-title',
    props: {title: 'Version history'},
    slots: {default: 'rows'},
  },
  {
    name: 'without-title',
    props: {},
    slots: {default: 'rows'},
  },
  {
    name: 'aria-labelledby',
    props: {'aria-labelledby': 'external-heading'},
    slots: {default: 'rows'},
  },
];
