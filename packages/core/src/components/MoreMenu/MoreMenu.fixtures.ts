// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file MoreMenu.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖：默认 / 尺寸 / 变体 / 禁用 / 自定义 label / 自定义图标 / 受控打开。
 */

export interface MoreMenuFixture {
  name: string;
  props: Record<string, unknown>;
}

const items = [
  {label: 'Edit'},
  {label: 'Duplicate'},
  {type: 'divider'},
  {label: 'Delete', variant: 'destructive'},
];

export const fixtures: readonly MoreMenuFixture[] = [
  {name: 'default', props: {items}},
  {name: 'size-sm', props: {items, size: 'sm'}},
  {name: 'size-lg', props: {items, size: 'lg'}},
  {name: 'variant-secondary', props: {items, variant: 'secondary'}},
  {name: 'variant-primary', props: {items, variant: 'primary'}},
  {name: 'disabled', props: {items, isDisabled: true}},
  {name: 'label', props: {items, label: 'Row actions'}},
  {name: 'icon', props: {items, icon: 'moreVertical'}},
  {name: 'controlled-open', props: {items, isMenuOpen: true}},
];
