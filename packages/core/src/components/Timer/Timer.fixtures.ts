// Copyright (c) Meta Platforms, Inc. and affiliates.
// Timer 的 parity fixtures（docs/02 §7）：SSR 输出与 props 对应关系。

/**
 * 说明：Timer 的 SSR 首帧文本恒为 `getPresentation(0)`（官方同样如此，
 * 运行期由 effect 直接写 DOM），因此 fixtures 中 `startTime` 不影响 SSR 文本。
 */
export const fixtures = [
  {name: 'default', props: {}},
  {name: 'format-clock', props: {format: 'clock'}},
  {name: 'with-start-time', props: {startTime: 0}},
  {name: 'with-start-time-clock', props: {startTime: 0, format: 'clock'}},
  {name: 'type-body', props: {type: 'body'}},
  {name: 'type-inherit-color-inherit', props: {type: 'inherit', color: 'inherit'}},
  {name: 'type-body-size-lg-color-primary', props: {type: 'body', size: 'lg', color: 'primary'}},
  {
    name: 'weight-semibold-summary',
    props: {type: 'body', size: 'lg', color: 'primary', weight: 'semibold'},
  },
  {name: 'type-code', props: {type: 'code'}},
  {name: 'className', props: {className: 'custom-timer'}},
] as const;
