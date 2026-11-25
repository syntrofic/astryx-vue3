// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Token.fixtures.ts
 * @output parity:dom 输入（官方 Token vs Vue Token，同一份 props）
 * @position 覆盖 label / 尺寸 / 全部颜色 / icon / isLabelHidden / description /
 *   endContent / href（含禁用）分支。onClick / onRemove 是函数不可 JSON 化 → 单测覆盖。
 */

export interface TokenFixture {
  name: string;
  props: Record<string, unknown>;
}

const COLORS = ['default', 'red', 'orange', 'yellow', 'green', 'teal', 'cyan', 'blue', 'purple', 'pink', 'gray'];

export const fixtures: readonly TokenFixture[] = [
  {name: 'default', props: {label: 'design'}},
  {name: 'size-sm', props: {label: 'design', size: 'sm'}},
  {name: 'size-lg', props: {label: 'design', size: 'lg'}},
  ...COLORS.map(color => ({name: `color-${color}`, props: {label: color, color}})),
  {name: 'icon', props: {label: 'design', icon: '★'}},
  {name: 'description', props: {label: 'design', description: 'A design token'}},
  {name: 'end-content', props: {label: 'design', endContent: 'E'}},
  {name: 'label-hidden', props: {label: 'design', isLabelHidden: true}},
  {name: 'href', props: {label: 'design', href: '/design'}},
  {name: 'href-disabled', props: {label: 'design', href: '/design', isDisabled: true}},
  {name: 'disabled', props: {label: 'design', isDisabled: true}},
  {name: 'caller-class', props: {label: 'design', className: 'caller-class'}},
];
