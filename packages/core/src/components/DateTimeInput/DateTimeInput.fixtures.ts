// Copyright (c) Meta Platforms, Inc. and affiliates.
// DateTimeInput parity fixtures（docs/02 §7）。

/**
 * @file DateTimeInput.fixtures.ts
 * @output parity:dom 输入（React 官方 vs Vue SSR 同一份 props）
 * @position 覆盖 size / status / required/optional / disabled / loading / width /
 *   hasSeconds / hourFormat / min/max / timeIncrement / timeOptionInterval /
 *   numberOfMonths / weekStartsOn / 自定义 placeholder/timePlaceholder/timeLabel。
 *
 * 有意排除（见 docs/parity/DateTimeInput.md「L2 未覆盖」）：
 * - `hasClear`：官方清除按钮内嵌 Button + Tooltip，SSR 输出悬空 tooltip id，
 *   Vue 侧无法无损对齐；清除行为由单测覆盖；
 * - `presentation='native'` / `'bottom-sheet'`：原生 OS picker 与触摸底部弹层
 *   TEMP-PENDING（Vue 版回退桌面 typed surface，DOM 必然不同）；
 * - `dateConstraints` / `onEntryErrorChange`：函数不可 JSON 序列化；
 * - `disabledMessage`：Tooltip 悬空 id；
 * - `aria-label` / `aria-labelledby` 调用方覆盖：id 连线由单测覆盖。
 */

export interface DateTimeInputFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DateTimeInputFixture[] = [
  {name: 'empty', props: {label: 'Meeting', value: undefined}},
  {
    name: 'value',
    props: {label: 'Meeting', value: '2026-01-15T14:30'},
  },
  {
    name: 'placeholder-custom',
    props: {
      label: 'Meeting',
      value: undefined,
      placeholder: 'Pick a date',
      timePlaceholder: 'Pick a time',
    },
  },
  {
    name: 'time-label-custom',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      timeLabel: 'When',
    },
  },
  {
    name: 'size-sm',
    props: {label: 'Meeting', value: '2026-01-15T14:30', size: 'sm'},
  },
  {
    name: 'size-md',
    props: {label: 'Meeting', value: undefined, size: 'md'},
  },
  {
    name: 'size-lg',
    props: {label: 'Meeting', value: undefined, size: 'lg'},
  },
  {
    name: 'has-seconds',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30:15',
      hasSeconds: true,
    },
  },
  {
    name: 'hour-24h',
    props: {label: 'Meeting', value: '2026-01-15T14:30', hourFormat: '24h'},
  },
  {
    name: 'hour-12h',
    props: {label: 'Meeting', value: '2026-01-15T14:30', hourFormat: '12h'},
  },
  {
    name: 'description',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      description: 'When the meeting starts',
    },
  },
  {
    name: 'label-hidden-description',
    props: {
      label: 'Meeting',
      value: undefined,
      isLabelHidden: true,
      description: 'When the meeting starts',
    },
  },
  {
    name: 'required',
    props: {label: 'Meeting', value: undefined, isRequired: true},
  },
  {
    name: 'optional',
    props: {label: 'Meeting', value: undefined, isOptional: true},
  },
  {
    name: 'disabled',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      isDisabled: true,
    },
  },
  {
    name: 'status-error',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      status: {type: 'error', message: 'Meeting is unavailable'},
    },
  },
  {
    name: 'status-warning',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      status: {type: 'warning', message: 'Meeting overlaps'},
    },
  },
  {
    name: 'status-success',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      status: {type: 'success', message: 'Meeting is valid'},
    },
  },
  {
    name: 'loading',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      isLoading: true,
    },
  },
  {
    name: 'min-max',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      min: '2026-01-01T09:00',
      max: '2026-01-31T17:00',
    },
  },
  {
    name: 'time-increment-15',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      timeIncrement: 15,
    },
  },
  {
    name: 'time-options-15',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      timeOptionInterval: 15,
    },
  },
  {
    name: 'time-options-60',
    props: {
      label: 'Meeting',
      value: undefined,
      timeOptionInterval: 60,
    },
  },
  {
    name: 'number-of-months-2',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      numberOfMonths: 2,
    },
  },
  {
    name: 'week-starts-on-mon',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      weekStartsOn: 'mon',
    },
  },
  {
    name: 'width-string',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      width: '100%',
    },
  },
  // ---- 表面切换（native / bottom-sheet）----
  // 官方 SSR 的 useMediaQuery 返回 false：adaptive-* 服务端始终渲染 desktop
  // typed surface；`presentation="native"` / `nativePicker="always"` 与
  // `presentation="bottom-sheet"` 是服务端就能观察到的表面。
  {
    name: 'presentation-native',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      presentation: 'native',
    },
  },
  {
    name: 'native-picker-always',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      nativePicker: 'always',
    },
  },
  {
    name: 'presentation-native-empty',
    props: {label: 'Meeting', presentation: 'native'},
  },
  {
    name: 'presentation-native-seconds',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30:15',
      hasSeconds: true,
      presentation: 'native',
    },
  },
  {
    name: 'presentation-native-status',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      presentation: 'native',
      status: {type: 'error', message: 'Oops'},
    },
  },
  {
    name: 'presentation-native-size',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      presentation: 'native',
      size: 'lg',
    },
  },
  {
    name: 'presentation-bottom-sheet',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      presentation: 'bottom-sheet',
    },
  },
  {
    name: 'presentation-popover',
    props: {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      presentation: 'popover',
    },
  },
] as const;
