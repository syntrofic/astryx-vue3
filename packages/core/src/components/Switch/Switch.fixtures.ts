// Copyright (c) Meta Platforms, Inc. and affiliates.
// Switch 的 parity fixtures（docs/02 §7）：同一份 props 供 React 官方版与 Vue 版比对。

/**
 * @file Switch.fixtures.ts
 * @output parity:dom 的输入：覆盖 on/off、size、disabled、labelPosition、
 *   labelSpacing、description、labelHidden、optional/required、width、htmlName、
 *   status、loading 分支。props 必须可 JSON 序列化。
 */

export interface SwitchFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly SwitchFixture[] = [
  {name: 'default', props: {label: 'Enable notifications', value: false}},
  {name: 'on', props: {label: 'Enable notifications', value: true}},
  {name: 'size-sm-off', props: {label: 'Small', value: false, size: 'sm'}},
  {name: 'size-sm-on', props: {label: 'Small on', value: true, size: 'sm'}},
  {name: 'disabled', props: {label: 'Disabled', value: false, isDisabled: true}},
  {name: 'disabled-on', props: {label: 'Disabled on', value: true, isDisabled: true}},
  {
    name: 'label-position-start',
    props: {label: 'Start label', value: false, labelPosition: 'start'},
  },
  {
    name: 'label-spacing-spread',
    props: {label: 'Spread label', value: true, labelSpacing: 'spread'},
  },
  {
    name: 'description',
    props: {label: 'Dark mode', value: true, description: 'Switch to a darker color scheme'},
  },
  {name: 'label-hidden', props: {label: 'Hidden label', value: false, isLabelHidden: true}},
  {name: 'optional', props: {label: 'Optional switch', value: false, isOptional: true}},
  {name: 'required', props: {label: 'Required switch', value: false, isRequired: true}},
  {name: 'width-number', props: {label: 'Fixed width', value: false, width: 240}},
  {name: 'width-string', props: {label: 'Full width', value: false, width: '100%'}},
  {name: 'html-name', props: {label: 'Named switch', value: false, htmlName: 'notifications'}},
  {
    name: 'html-name-disabled',
    props: {label: 'Named disabled', value: false, isDisabled: true, htmlName: 'notifications'},
  },
  {
    name: 'status-error',
    props: {
      label: 'Invalid switch',
      value: false,
      status: {type: 'error', message: 'This setting is locked'},
    },
  },
  {name: 'loading', props: {label: 'Loading switch', value: true, isLoading: true}},
] as const;
