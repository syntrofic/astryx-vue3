// Copyright (c) Meta Platforms, Inc. and affiliates.
// NumberInput 的 parity fixtures（docs/02 §7）。
//
// 说明：`formatValue` 是函数、不可 JSON 化，其分支由单测覆盖（fixtures 禁止函数）。

export const fixtures = [
  {name: 'default', props: {label: 'Qty', value: 1}},
  {name: 'empty-null', props: {label: 'Qty', value: null}},
  {name: 'placeholder', props: {label: 'Qty', value: null, placeholder: '0'}},
  {name: 'value-zero', props: {label: 'Qty', value: 0}},
  {name: 'value-negative', props: {label: 'Qty', value: -3}},
  {name: 'value-fraction', props: {label: 'Price', value: 1.5}},
  {name: 'size-sm', props: {label: 'Qty', value: 1, size: 'sm'}},
  {name: 'size-md', props: {label: 'Qty', value: 1, size: 'md'}},
  {name: 'size-lg', props: {label: 'Qty', value: 1, size: 'lg'}},
  {name: 'description', props: {label: 'Qty', value: 1, description: 'How many'}},
  {name: 'required', props: {label: 'Qty', value: 1, isRequired: true}},
  {name: 'optional', props: {label: 'Qty', value: 1, isOptional: true}},
  {name: 'disabled', props: {label: 'Qty', value: 1, isDisabled: true}},
  {name: 'readonly', props: {label: 'Qty', value: 1, isReadOnly: true}},
  {name: 'min-max', props: {label: 'Qty', value: 5, min: 0, max: 10}},
  {name: 'step', props: {label: 'Qty', value: 5, step: 5}},
  {name: 'integer-only', props: {label: 'Qty', value: 5, isIntegerOnly: true}},
  {name: 'units', props: {label: 'Size', value: 5, units: 'GB'}},
  {name: 'steppers', props: {label: 'Qty', value: 5, hasNumberSteppers: true}},
  {name: 'steppers-at-min', props: {label: 'Qty', value: 0, min: 0, hasNumberSteppers: true}},
  {name: 'steppers-at-max', props: {label: 'Qty', value: 10, max: 10, hasNumberSteppers: true}},
  {name: 'clear-null', props: {label: 'Qty', value: null, hasClear: true}},
  // 清除按钮可见：Button tooltip="Clear" 的 SSR 注入（悬空 aria-describedby + 哨兵）。
  {name: 'clear-with-value', props: {label: 'Qty', value: 5, hasClear: true}},
  {name: 'status-error', props: {label: 'Qty', value: 5, status: {type: 'error', message: 'Bad'}}},
  {name: 'status-warning', props: {label: 'Qty', value: 5, status: {type: 'warning', message: 'Careful'}}},
  {name: 'status-success', props: {label: 'Qty', value: 5, status: {type: 'success', message: 'Ok'}}},
  {name: 'status-detached', props: {label: 'Qty', value: 5, status: {type: 'success', message: 'Ok'}, statusVariant: 'detached'}},
  {name: 'loading', props: {label: 'Qty', value: 5, isLoading: true}},
  {name: 'html-name', props: {label: 'Qty', value: 5, htmlName: 'qty'}},
  {name: 'width-string', props: {label: 'Qty', value: 5, width: '100%'}},
  {name: 'autofocus', props: {label: 'Qty', value: 5, hasAutoFocus: true}},
  {name: 'autocomplete', props: {label: 'Qty', value: 5, autoComplete: 'off'}},
] as const;
