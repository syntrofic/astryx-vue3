// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ButtonGroup.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖 orientation / size / elevation / isDisabled 分支。
 *   harness 的 React 侧只把 `slots.default` 作为 children 传入，因此这里用文本
 *   占位（成员 Button 的真实组合行为在 ButtonGroup.test.ts 覆盖）。
 */

export interface ButtonGroupFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly ButtonGroupFixture[] = [
  {
    name: 'default',
    props: {label: 'Actions'},
    slots: {default: 'Group content'},
  },
  {
    name: 'size-sm',
    props: {label: 'Actions', size: 'sm'},
    slots: {default: 'Group content'},
  },
  {
    name: 'size-lg-elevation-med',
    props: {label: 'Actions', size: 'lg', elevation: 'med'},
    slots: {default: 'Group content'},
  },
  {
    name: 'vertical-elevation-low',
    props: {label: 'Actions', orientation: 'vertical', elevation: 'low'},
    slots: {default: 'Group content'},
  },
  {
    name: 'elevation-high',
    props: {label: 'Actions', elevation: 'high'},
    slots: {default: 'Group content'},
  },
  {
    name: 'disabled',
    props: {label: 'Actions', isDisabled: true},
    slots: {default: 'Group content'},
  },
];
