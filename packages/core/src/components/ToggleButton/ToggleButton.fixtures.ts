// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ToggleButton.fixtures.ts
 * @output parity:dom 输入（同时作为 ToggleButton 家族的行为说明）
 * @position 覆盖 isPressed / isIconOnly / elevation / isDisabled / isLoading /
 *   children 分支。
 */

export interface ToggleButtonFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly ToggleButtonFixture[] = [
  {name: 'unpressed', props: {label: 'Bold'}},
  {name: 'pressed', props: {label: 'Bold', isPressed: true}},
  {
    name: 'pressed-elevation-low',
    props: {label: 'Bold', isPressed: true, elevation: 'low'},
  },
  {name: 'icon-only', props: {label: 'Bold', isIconOnly: true}},
  {name: 'disabled', props: {label: 'Bold', isDisabled: true}},
  {name: 'disabled-pressed', props: {label: 'Bold', isDisabled: true, isPressed: true}},
  {name: 'loading', props: {label: 'Bold', isLoading: true}},
  {name: 'size-lg', props: {label: 'Bold', size: 'lg'}},
  {
    name: 'children-differs',
    props: {label: 'Bold'},
    slots: {default: 'B'},
  },
];
