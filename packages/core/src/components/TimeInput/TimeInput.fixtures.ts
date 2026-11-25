// Copyright (c) Meta Platforms, Inc. and affiliates.
// TimeInput 的 parity fixtures（docs/02 §7）。
//
// SSR 侧两侧都解析为 typed text surface（isTouch=false → 'desktop'），因此
// fixtures 不含 native/bottom-sheet 表面（TEMP-PENDING，见 README 偏差表）。

export const fixtures = [
  {name: 'default', props: {label: 'Start', value: '14:30'}},
  {name: 'empty', props: {label: 'Start', value: undefined}},
  {name: 'placeholder', props: {label: 'Start', value: undefined, placeholder: 'Pick a time'}},
  {name: 'value-seconds', props: {label: 'Start', value: '14:30:15', hasSeconds: true}},
  // 清除按钮可见：Button tooltip="Clear" 的 SSR 注入（悬空 aria-describedby + 哨兵）。
  {name: 'clear-with-value', props: {label: 'Start', value: '14:30', hasClear: true}},
  {name: 'hour-24h', props: {label: 'Start', value: '14:30', hourFormat: '24h'}},
  {name: 'hour-12h', props: {label: 'Start', value: '14:30', hourFormat: '12h'}},
  {name: 'size-sm', props: {label: 'Start', value: '09:00', size: 'sm'}},
  {name: 'size-md', props: {label: 'Start', value: '09:00', size: 'md'}},
  {name: 'size-lg', props: {label: 'Start', value: '09:00', size: 'lg'}},
  {name: 'description', props: {label: 'Start', value: '09:00', description: 'Help'}},
  {
    name: 'label-hidden-description',
    props: {label: 'Start', value: '09:00', isLabelHidden: true, description: 'Help'},
  },
  {name: 'required', props: {label: 'Start', value: '09:00', isRequired: true}},
  {name: 'optional', props: {label: 'Start', value: '09:00', isOptional: true}},
  {name: 'disabled', props: {label: 'Start', value: '09:00', isDisabled: true}},
  {name: 'min-max', props: {label: 'Start', value: '10:00', min: '09:00', max: '17:00'}},
  {name: 'status-error', props: {label: 'Start', value: '09:00', status: {type: 'error', message: 'Bad'}}},
  {name: 'status-warning', props: {label: 'Start', value: '09:00', status: {type: 'warning', message: 'Careful'}}},
  {name: 'status-success', props: {label: 'Start', value: '09:00', status: {type: 'success', message: 'Ok'}}},
  {
    name: 'status-detached',
    props: {label: 'Start', value: '09:00', status: {type: 'success', message: 'Ok'}, statusVariant: 'detached'},
  },
  {name: 'loading', props: {label: 'Start', value: '09:00', isLoading: true}},
  {name: 'presentation-text-input', props: {label: 'Start', value: '09:00', presentation: 'text-input'}},
  {name: 'width-string', props: {label: 'Start', value: '09:00', width: '100%'}},
  {name: 'autofocus', props: {label: 'Start', value: '09:00', hasAutoFocus: true}},
] as const;
