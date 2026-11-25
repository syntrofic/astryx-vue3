// Copyright (c) Meta Platforms, Inc. and affiliates.
// AvatarGroup 的 parity fixtures（docs/02 §7）。

/**
 * @file AvatarGroup.fixtures.ts
 * @output 覆盖尺寸/形状/ARIA 覆盖/子元素数量的 fixtures
 * @position parity-dom 的输入。
 *
 * 限制：fixtures schema 只能构造原始元素（不能构造组件），因此 `Avatar` 子元素
 * 用普通 `span` 占位——组根 DOM（role/aria/data 属性/重叠变量）与子元素是否真是
 * Avatar 无关；真实 Avatar 组合与 roving focus 在 AvatarGroup.test.ts 覆盖。
 */
const spanA = {tag: 'span', attrs: {}, slots: {default: 'A'}} as const;
const spanB = {tag: 'span', attrs: {}, slots: {default: 'B'}} as const;

export const fixtures = [
  {name: 'default', props: {}, slots: {default: spanA}},
  {name: 'empty', props: {}},
  {name: 'two-children', props: {}, slots: {default: [spanA, spanB]}},
  {name: 'size-xsm', props: {size: 'xsm'}, slots: {default: spanA}},
  {name: 'size-sm', props: {size: 'sm'}, slots: {default: spanA}},
  {name: 'size-md', props: {size: 'md'}, slots: {default: spanA}},
  {name: 'size-lg', props: {size: 'lg'}, slots: {default: spanA}},
  {name: 'size-xl', props: {size: 'xl'}, slots: {default: spanA}},
  {name: 'size-numeric-64', props: {size: 64}, slots: {default: spanA}},
  {name: 'shape-circle', props: {shape: 'circle'}, slots: {default: spanA}},
  {name: 'shape-rounded', props: {shape: 'rounded'}, slots: {default: spanA}},
  {name: 'shape-square', props: {shape: 'square'}, slots: {default: spanA}},
  {
    name: 'consumer-aria-label',
    props: {'aria-label': 'Team'},
    slots: {default: spanA},
  },
  {
    name: 'consumer-describedby',
    props: {'aria-describedby': 'ext'},
    slots: {default: spanA},
  },
  {name: 'data-testid', props: {'data-testid': 'group'}, slots: {default: spanA}},
] as const;
