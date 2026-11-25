// Copyright (c) Meta Platforms, Inc. and affiliates.
// Timestamp 的 parity fixtures（docs/02 §7）。
//
// 说明：SSR 期间官方读不到时钟（useSyncExternalStore 的 server snapshot），
// 相对/auto 格式的 SSR 文本按官方规则渲染为 UTC 全量 date_time；客户端挂载后才
// 切到真实形态。fixtures 固定 value 使两侧完全确定。

const ISO = '2026-02-19T17:00:00.000Z';

export const fixtures = [
  {name: 'default-auto', props: {value: ISO}},
  {name: 'relative', props: {value: ISO, format: 'relative'}},
  {name: 'relative-short', props: {value: ISO, format: 'relative_short'}},
  {name: 'auto-with-threshold', props: {value: ISO, autoThreshold: 60}},
  {name: 'date', props: {value: ISO, format: 'date'}},
  {name: 'date-long', props: {value: ISO, format: 'date_long'}},
  {name: 'date-weekday', props: {value: ISO, format: 'date_weekday'}},
  {name: 'date-time', props: {value: ISO, format: 'date_time'}},
  {name: 'date-time-timezone-utc', props: {value: ISO, format: 'date_time', timezoneID: 'UTC'}},
  {
    name: 'date-time-timezone-shown',
    props: {value: ISO, format: 'date_time', timezoneID: 'UTC', isTimezoneShown: true},
  },
  {name: 'time', props: {value: ISO, format: 'time', timezoneID: 'UTC'}},
  {name: 'time-shown', props: {value: ISO, format: 'time', timezoneID: 'UTC', isTimezoneShown: true}},
  {name: 'system-date', props: {value: ISO, format: 'system_date', timezoneID: 'UTC'}},
  {
    name: 'system-date-time',
    props: {value: ISO, format: 'system_date_time', timezoneID: 'UTC'},
  },
  {name: 'system-time', props: {value: ISO, format: 'system_time', timezoneID: 'UTC'}},
  {name: 'unix-seconds', props: {value: ISO, format: 'unix_seconds'}},
  {name: 'unix-timestamp-seconds', props: {value: 1740000000}},
  {name: 'unix-timestamp-ms', props: {value: 1_740_000_000_000}},
  {name: 'has-tooltip-false', props: {value: ISO, format: 'relative', hasTooltip: false}},
  {name: 'is-timezone-shown', props: {value: ISO, format: 'date_time', timezoneID: 'UTC', isTimezoneShown: true}},
  {
    name: 'tooltip-entries',
    props: {
      value: ISO,
      format: 'date_time',
      timezoneID: 'UTC',
      tooltipEntries: [{label: 'UTC'}, {timezoneID: 'UTC', format: 'system_date_time', isCopyable: true}],
    },
  },
  {name: 'type-body', props: {value: ISO, format: 'date', type: 'body'}},
  {name: 'type-inherit-color-inherit', props: {value: ISO, format: 'date', type: 'inherit', color: 'inherit'}},
  {name: 'size-color-weight', props: {value: ISO, format: 'date', size: 'lg', color: 'primary', weight: 'semibold'}},
  {name: 'data-testid', props: {value: ISO, format: 'date', 'data-testid': 'saved-at'}},
  {name: 'className', props: {value: ISO, format: 'date', className: 'custom-timestamp'}},
  // 不可解析的 value：官方 return null，不渲染任何 DOM。
  {name: 'invalid-value', props: {value: 'not-a-date'}},
] as const;
