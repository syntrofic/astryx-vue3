// Copyright (c) Meta Platforms, Inc. and affiliates.
// AvatarStatusDot 的 parity fixtures（docs/02 §7）。

/**
 * @file AvatarStatusDot.fixtures.ts
 * @output 覆盖每个 variant、label、默认档位的小尺寸 glyph 的 fixtures
 * @position parity-dom 的输入。尺寸档位（medium/large）由 Avatar 尺寸上下文
 *   决定，独立渲染时是默认的 36px（small 档）；更大档位在 AvatarStatusDot.test.ts
 *   通过 `<Avatar size>` 组合覆盖。
 */
export const fixtures = [
  {name: 'default', props: {}},
  {name: 'variant-success', props: {variant: 'success'}},
  {name: 'variant-neutral', props: {variant: 'neutral'}},
  {name: 'variant-error', props: {variant: 'error'}},
  {name: 'label', props: {label: 'Online'}},
  {name: 'label-error', props: {variant: 'error', label: 'Busy'}},
  {name: 'label-neutral', props: {variant: 'neutral', label: 'Away'}},
  {name: 'empty-label', props: {label: ''}},
  {name: 'data-testid', props: {'data-testid': 'dot'}},
] as const;
