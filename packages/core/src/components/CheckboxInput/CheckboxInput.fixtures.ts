// Copyright (c) Meta Platforms, Inc. and affiliates.
// CheckboxInput 的 parity fixtures（docs/02 §7）：同一份 props 供 React 官方版与 Vue 版比对。

/**
 * @file CheckboxInput.fixtures.ts
 * @output parity:dom 的输入：覆盖 value 三种状态、size 两档、disabled / readOnly /
 *   labelHidden / description / optional / required / width / htmlName / status 分支。
 * @position fixtures 中的 props 必须可 JSON 序列化（禁止函数 / xstyle / VNode）。
 */

export interface CheckboxInputFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly CheckboxInputFixture[] = [
  {name: 'default', props: {label: 'Accept terms', value: false}},
  {name: 'checked', props: {label: 'Accept terms', value: true}},
  {name: 'indeterminate', props: {label: 'Select all', value: 'indeterminate'}},
  {name: 'size-sm', props: {label: 'Small', value: false, size: 'sm'}},
  {name: 'size-sm-checked', props: {label: 'Small checked', value: true, size: 'sm'}},
  {name: 'disabled', props: {label: 'Disabled', value: false, isDisabled: true}},
  {name: 'disabled-checked', props: {label: 'Disabled checked', value: true, isDisabled: true}},
  {name: 'read-only', props: {label: 'Read only', value: true, isReadOnly: true}},
  {
    name: 'description',
    props: {label: 'Subscribe', value: false, description: 'Receive weekly updates'},
  },
  {name: 'label-hidden', props: {label: 'Hidden label', value: false, isLabelHidden: true}},
  {name: 'optional', props: {label: 'Optional field', value: false, isOptional: true}},
  {name: 'required', props: {label: 'Required field', value: false, isRequired: true}},
  {name: 'required-checked', props: {label: 'Required checked', value: true, isRequired: true}},
  {name: 'width-number', props: {label: 'Fixed width', value: false, width: 240}},
  {name: 'width-string', props: {label: 'Full width', value: false, width: '100%'}},
  {name: 'html-name', props: {label: 'Named box', value: false, htmlName: 'agree'}},
  {name: 'html-name-disabled', props: {label: 'Named disabled', value: false, isDisabled: true, htmlName: 'agree'}},
  {
    name: 'status-error',
    props: {
      label: 'Invalid box',
      value: false,
      isRequired: true,
      status: {type: 'error', message: 'This field is required'},
    },
  },
  {
    name: 'status-success',
    props: {label: 'Valid box', value: true, status: {type: 'success', message: 'Saved'}},
  },
] as const;
