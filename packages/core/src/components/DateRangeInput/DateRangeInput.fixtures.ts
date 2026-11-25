// Copyright (c) Meta Platforms, Inc. and affiliates.
// DateRangeInput parity fixtures（docs/02 §7）。

/**
 * @file DateRangeInput.fixtures.ts
 * @output parity:dom 输入（React 官方 vs Vue SSR 同一份 props）
 * @position 覆盖 size / status / statusVariant / optional/required / disabled /
 *   loading / width / numberOfMonths / weekStartsOn / 自定义 placeholder。
 *
 * 有意排除（见 docs/parity/DateRangeInput.md「L2 未覆盖」）：
 * - `hasClear`（默认 true）且 value 非 null：官方清除按钮内嵌 Button + Tooltip，
 *   SSR 输出悬空 tooltip id（`aria-describedby="_R_xx_"`），Vue 侧无法无损对齐；
 *   因此所有带 value 的 fixture 显式 `hasClear: false`；清除行为由单测覆盖。
 * - `presets` / `dateConstraints`：函数不可 JSON 序列化；预设行为由单测覆盖。
 * - `disabledMessage` / `statusVariant='tooltip'`：Tooltip 悬空 id，同上。
 * - `aria-label` / `aria-labelledby` 调用方覆盖：id 连线由单测覆盖。
 */

export interface DateRangeInputFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DateRangeInputFixture[] = [
  {name: 'empty', props: {label: 'Range', value: null}},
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
