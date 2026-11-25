// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DropdownMenuDivider.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖默认分隔线与调用方 className。
 */

export interface DropdownMenuDividerFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DropdownMenuDividerFixture[] = [
  {name: 'default', props: {}},
  {name: 'className', props: {className: 'my-divider'}},
];
