// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DropdownMenuSubMenu.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖：默认 / 图标 / 描述 / 禁用 / Spinner 代替 chevron /
 *   header+footer（aria-haspopup=dialog）。子内容无法用元素 schema 构造，只比较
 *   trigger 行；flyout 内容由单测覆盖。
 */

export interface DropdownMenuSubMenuFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DropdownMenuSubMenuFixture[] = [
  {name: 'default', props: {label: 'More'}},
  {name: 'with-icon', props: {label: 'Share', icon: 'share'}},
  {name: 'with-description', props: {label: 'More', description: 'More actions'}},
  {name: 'disabled', props: {label: 'More', isDisabled: true}},
  {name: 'spinner', props: {label: 'More', hasSpinner: true}},
  {name: 'with-header', props: {label: 'Filter', header: 'Header'}},
  {name: 'with-footer', props: {label: 'Filter', footer: 'Footer'}},
];
