// Copyright (c) Meta Platforms, Inc. and affiliates.
// AvatarGroupOverflow 的 parity fixtures（docs/02 §7）。

/**
 * @file AvatarGroupOverflow.fixtures.ts
 * @output 覆盖 count clamp/自定义 children/aria-label 的 fixtures
 * @position parity-dom 的输入。独立渲染（不在 AvatarGroup 内）时使用官方默认
 *   `md` / `circle`；组内尺寸/形状继承在 AvatarGroupOverflow.test.ts 覆盖。
 */
export const fixtures = [
  {name: 'default', props: {count: 2}},
  {name: 'count-zero', props: {count: 0}},
  {name: 'count-negative', props: {count: -3}},
  {name: 'count-large', props: {count: 1234}},
  {name: 'custom-children', props: {count: 12}, slots: {default: '12+'}},
  {name: 'consumer-aria-label', props: {count: 5, 'aria-label': 'Show all'}},
  {name: 'data-testid', props: {count: 1, 'data-testid': 'overflow'}},
] as const;
