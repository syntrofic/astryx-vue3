// Copyright (c) Meta Platforms, Inc. and affiliates.
// DateRangeInput parity fixtures（docs/02 §7）。

/**
 * @file DateRangeInput.fixtures.ts
 * @output parity:dom 输入（React 官方 vs Vue SSR 同一份 props）
 * @position 覆盖 size / status / statusVariant / optional/required / disabled /
 *   loading / width / numberOfMonths / weekStartsOn / 自定义 placeholder。
 *
 * 另含 0.7.23 三种 presentation、区间清除按钮、提示状态、禁用原因、双向文本。
 * presets 和 dateConstraints 依赖函数，在交互测试中覆盖。
 */

export interface DateRangeInputFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DateRangeInputFixture[] = [
  {name: 'empty', props: {label: 'Range', value: null}},
  {name: 'presentation-popover', props: {label: 'Range', value: null, presentation: 'popover'}},
  {name: 'presentation-adaptive', props: {label: 'Range', value: null, presentation: 'adaptive-bottom-sheet'}},
  {name: 'presentation-sheet', props: {label: 'Range', value: null, presentation: 'bottom-sheet'}},
  {
    name: 'sheet-rtl-label',
    props: {
      label: 'نطاق التاريخ',
      value: {start: '2025-12-30', end: '2026-01-02'},
      hasClear: false,
      presentation: 'bottom-sheet',
      weekStartsOn: 'sat',
    },
  },
  {
    name: 'adaptive-cross-year',
    props: {
      label: 'Reporting dates',
      value: {start: '2024-12-31', end: '2025-01-01'},
      hasClear: false,
      presentation: 'adaptive-bottom-sheet',
      calendar: 'buddhist',
    },
  },
  {name: 'trigger-aria-name', props: {label: 'Range', value: null, 'aria-label': 'Custom range'}},
  {name: 'clearable-selection', props: {label: 'Range', value: {start: '2026-03-06', end: '2026-03-12'}}},
  {name: 'disabled-reason', props: {label: 'Range', value: null, isDisabled: true, disabledMessage: 'Unavailable'}},
  {name: 'tooltip-status', props: {label: 'Range', value: null, statusVariant: 'tooltip', status: {type: 'error', message: 'Invalid period'}}},
  {
    name: 'placeholder-custom',
    props: {label: 'Range', value: null, placeholder: 'Pick a range'},
  },
  {
    name: 'value',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      hasClear: false,
    },
  },
  {
    name: 'value-same-year',
    props: {
      label: 'Range',
      value: {start: '2026-03-01', end: '2026-03-31'},
      hasClear: false,
    },
  },
  {
    name: 'size-sm',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      size: 'sm',
      hasClear: false,
    },
  },
  {
    name: 'size-md',
    props: {
      label: 'Range',
      value: null,
      size: 'md',
    },
  },
  {
    name: 'size-lg',
    props: {
      label: 'Range',
      value: null,
      size: 'lg',
    },
  },
  {
    name: 'description',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      description: 'Choose the reporting period',
      hasClear: false,
    },
  },
  {
    name: 'label-hidden-description',
    props: {
      label: 'Range',
      value: null,
      isLabelHidden: true,
      description: 'Choose the reporting period',
    },
  },
  {
    name: 'required',
    props: {
      label: 'Range',
      value: null,
      isRequired: true,
    },
  },
  {
    name: 'optional',
    props: {
      label: 'Range',
      value: null,
      isOptional: true,
    },
  },
  {
    name: 'disabled',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      isDisabled: true,
      hasClear: false,
    },
  },
  {
    name: 'status-error',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      status: {type: 'error', message: 'Range is unavailable'},
      hasClear: false,
    },
  },
  {
    name: 'status-warning',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      status: {type: 'warning', message: 'Range overlaps'},
      hasClear: false,
    },
  },
  {
    name: 'status-success',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      status: {type: 'success', message: 'Range is valid'},
      hasClear: false,
    },
  },
  {
    name: 'status-detached',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      status: {type: 'error', message: 'Bad range'},
      statusVariant: 'detached',
      hasClear: false,
    },
  },
  {
    name: 'loading',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      isLoading: true,
      hasClear: false,
    },
  },
  {
    name: 'min-max',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      min: '2026-01-01',
      max: '2026-12-31',
      hasClear: false,
    },
  },
  {
    name: 'range-spans',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-07'},
      minRangeSpan: 1,
      maxRangeSpan: 7,
      hasClear: false,
    },
  },
  {
    name: 'number-of-months-1',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      numberOfMonths: 1,
      hasClear: false,
    },
  },
  {
    name: 'week-starts-on-mon',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      weekStartsOn: 'mon',
      hasClear: false,
    },
  },
  {
    name: 'width-string',
    props: {
      label: 'Range',
      value: {start: '2026-01-01', end: '2026-01-31'},
      width: '100%',
      hasClear: false,
    },
  },
] as const;
