// Copyright (c) Meta Platforms, Inc. and affiliates.
// Calendar parity fixtures（parity-dom 输入；props 必须可 JSON 序列化）。

/**
 * @file Calendar.fixtures.ts
 * @position `parity-dom Calendar` 的输入。
 *
 * 说明：
 * - SSR 渲染时 `today` 未知（官方 useToday 在服务端返回 null），因此带
 *   `value` / `focusDate` 的 fixture 决定可见月份；`default` 覆盖「月份未知 →
 *   网格 hidden+inert、月份标签为空」的 stand-in 分支（官方用 1970-01-01）。
 * - `dateConstraints` 是函数、不可 JSON 序列化，改由单测覆盖。
 */
export const fixtures = [
  {name: 'default', props: {}},
  {name: 'focus-date', props: {focusDate: '2026-03-15'}},
  {name: 'single-value', props: {value: '2026-03-15'}},
  {
    name: 'single-default-value',
    props: {defaultValue: '2026-03-15'},
  },
  {
    name: 'range-value',
    props: {mode: 'range', value: {start: '2026-03-10', end: '2026-03-18'}},
  },
  {
    name: 'range-default-value',
    props: {mode: 'range', defaultValue: {start: '2026-03-10', end: '2026-03-18'}},
  },
  {name: 'disabled-nav-bounds', props: {focusDate: '2026-03-10', min: '2026-03-01', max: '2026-03-31'}},
  {name: 'min-max-window', props: {focusDate: '2026-03-10', min: '2026-03-05', max: '2026-03-25'}},
  {name: 'week-numbers', props: {focusDate: '2026-03-10', hasWeekNumbers: true}},
  {name: 'no-outside-days', props: {focusDate: '2026-03-10', hasOutsideDays: false}},
  {name: 'week-starts-monday', props: {focusDate: '2026-03-10', weekStartsOn: 'mon'}},
  {name: 'week-starts-saturday', props: {focusDate: '2026-03-10', weekStartsOn: 6}},
  {name: 'variable-rows', props: {focusDate: '2026-02-10', hasVariableRowCount: true}},
  {name: 'two-months', props: {focusDate: '2026-03-10', numberOfMonths: 2}},
  {
    name: 'two-months-range',
    props: {
      focusDate: '2026-03-10',
      numberOfMonths: 2,
      mode: 'range',
      value: {start: '2026-03-28', end: '2026-04-05'},
    },
  },
  {name: 'two-months-clamped', props: {focusDate: '2026-03-10', numberOfMonths: 3}},
  // Non-Gregorian output cannot be compared against official SSR without a
  // Temporal runtime (official falls back to `gregory` and warns). The
  // availability fallback itself is compared with an unknown calendar id;
  // the real calendar rendering is covered by Calendar.test.ts against Intl.
  {name: 'unknown-calendar-fallback', props: {focusDate: '2026-03-10', calendar: 'nope'}},
  {name: 'buddhist-calendar', props: {focusDate: '2026-03-10', calendar: 'buddhist'}},
  {name: 'japanese-calendar', props: {focusDate: '2026-03-10', calendar: 'japanese'}},
  {name: 'roc-calendar', props: {focusDate: '2026-03-10', calendar: 'roc'}},
  {name: 'iso8601-calendar', props: {focusDate: '2026-03-10', calendar: 'iso8601'}},
] as const;
