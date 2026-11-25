// Copyright (c) Meta Platforms, Inc. and affiliates.
// DateInput parity fixtures（parity:dom 输入；必须可 JSON 序列化、禁 xstyle）。

/**
 * @file DateInput.fixtures.ts
 * @input 无
 * @output DateInput 的 parity fixtures（官方 React SSR 与 Vue SSR 同 props 渲染）
 * @position parity:dom 输入；覆盖 variants / 状态 / 尺寸 / format / 值 / 宽度。
 *
 * 说明：`dateConstraints`（函数）不可 JSON 序列化，不进 fixtures（行为由单测覆盖）。
 * `statusVariant='tooltip'` 与 `disabledMessage` 已接入真实 Tooltip 表面，
 * 因此进入 fixtures；`hasClear` + 有值 也已接入共享 `InputClearButton`
 * （Button + Tooltip 真实接线），同样进入 fixtures。
 */

export const fixtures = [
  {name: 'default', props: {label: 'Event date'}},
  {name: 'value', props: {label: 'Event date', value: '2026-03-21'}},
  {name: 'value-empty-string', props: {label: 'Event date', value: undefined}},
  {
    name: 'format-date',
    props: {label: 'Event date', value: '2026-03-21', format: 'date'},
  },
  {
    name: 'format-date-long',
    props: {label: 'Event date', value: '2026-03-21', format: 'date_long'},
  },
  {
    name: 'format-date-weekday',
    props: {label: 'Event date', value: '2026-03-21', format: 'date_weekday'},
  },
  {
    name: 'format-system-date',
    props: {label: 'Event date', value: '2026-03-21', format: 'system_date'},
  },
  {name: 'size-sm', props: {label: 'Event date', value: '2026-03-21', size: 'sm'}},
  {name: 'size-md', props: {label: 'Event date', value: '2026-03-21', size: 'md'}},
  {name: 'size-lg', props: {label: 'Event date', value: '2026-03-21', size: 'lg'}},
  {
    name: 'description',
    props: {label: 'Event date', value: '2026-03-21', description: 'Pick one'},
  },
  {
    name: 'label-hidden',
    props: {label: 'Event date', value: '2026-03-21', isLabelHidden: true},
  },
  {
    name: 'optional',
    props: {label: 'Event date', value: '2026-03-21', isOptional: true},
  },
  {
    name: 'required',
    props: {label: 'Event date', isRequired: true},
  },
  {
    name: 'disabled',
    props: {label: 'Event date', value: '2026-03-21', isDisabled: true},
  },
  {
    name: 'loading',
    props: {label: 'Event date', value: '2026-03-21', isLoading: true},
  },
  {
    name: 'status-error',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      status: {type: 'error', message: 'Oops'},
    },
  },
  {
    name: 'status-error-no-message',
    props: {label: 'Event date', value: '2026-03-21', status: {type: 'error'}},
  },
  {
    name: 'status-warning',
    props: {label: 'Event date', value: '2026-03-21', status: {type: 'warning'}},
  },
  {
    name: 'status-tooltip-no-message',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      status: {type: 'warning'},
      statusVariant: 'tooltip',
    },
  },
  {
    name: 'status-tooltip-message',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      status: {type: 'error', message: 'Date is in the past'},
      statusVariant: 'tooltip',
    },
  },
  {
    name: 'disabled-message',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      isDisabled: true,
      disabledMessage: 'You need the Editor role',
    },
  },
  {
    name: 'status-success-detached',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      status: {type: 'success', message: 'Good'},
      statusVariant: 'detached',
    },
  },
  {
    name: 'placeholder',
    props: {label: 'Event date', placeholder: 'Choose a date'},
  },
  {
    name: 'width-number',
    props: {label: 'Event date', value: '2026-03-21', width: 320},
  },
  {
    name: 'width-percent',
    props: {label: 'Event date', value: '2026-03-21', width: '100%'},
  },
  {
    name: 'min-max',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      min: '2026-01-01',
      max: '2026-12-31',
    },
  },
  {
    name: 'week-starts-on',
    props: {label: 'Event date', value: '2026-03-21', weekStartsOn: 'mon'},
  },
  {
    name: 'number-of-months',
    props: {label: 'Event date', value: '2026-03-21', numberOfMonths: 2},
  },
  {
    name: 'presentation-popover',
    props: {label: 'Event date', value: '2026-03-21', presentation: 'popover'},
  },
  {
    name: 'id-and-name',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      id: 'event-date',
      name: 'event-date',
    },
  },
  {
    name: 'aria-describedby',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      'aria-describedby': 'hint-id',
    },
  },
  {
    name: 'description-and-status',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      description: 'Pick one',
      status: {type: 'error', message: 'Oops'},
      'aria-describedby': 'hint-id',
    },
  },
  {
    name: 'container-style-props',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      containerClassName: 'custom-field',
      controlClassName: 'custom-control',
    },
  },
  {
    name: 'has-clear',
    props: {label: 'Event date', value: '2026-03-21', hasClear: true},
  },
  {
    name: 'has-clear-no-value',
    props: {label: 'Event date', hasClear: true},
  },
  // ---- 表面切换（native / bottom-sheet）----
  // 官方 SSR 的 useMediaQuery 返回 false：adaptive-* 服务端始终渲染 pointer
  // surface；`presentation="native"` / `nativePicker="always"` 是服务端就能
  // 观察到的 native 表面，`presentation="bottom-sheet"` 是 sheet 表面的关闭态。
  {
    name: 'presentation-native',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      presentation: 'native',
    },
  },
  {
    name: 'native-picker-always',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      nativePicker: 'always',
    },
  },
  {
    name: 'presentation-native-empty',
    props: {label: 'Event date', presentation: 'native'},
  },
  {
    name: 'presentation-native-status',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      presentation: 'native',
      status: {type: 'error', message: 'Oops'},
    },
  },
  {
    name: 'presentation-bottom-sheet',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      presentation: 'bottom-sheet',
    },
  },
  {
    name: 'presentation-native-size',
    props: {
      label: 'Event date',
      value: '2026-03-21',
      presentation: 'native',
      size: 'lg',
    },
  },
] as const;
