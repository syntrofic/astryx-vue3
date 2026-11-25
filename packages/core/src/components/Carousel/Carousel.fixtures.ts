// Copyright (c) Meta Platforms, Inc. and affiliates.
// Carousel parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Carousel.fixtures.ts
 * @output Carousel 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Carousel` 的输入。
 *
 * 覆盖：默认（gap=1、hasButtons/hasEdgeFade 默认开、aria-label 默认 "Carousel"）、
 * gap 全部 7 档、padding 全部 11 档、hasEdgeFade=false、hasButtons=false（无
 * `<template>` 哨兵分支）、hasSnap、hasLoop、自定义 aria-label、文本 children、
 * 单元素 children、className / data-testid。
 *
 * 未覆盖（见 docs/parity/Carousel.md）：hasButtons=true 的客户端覆盖层（按钮
 * 标签/可用性/焦点）不在 SSR DOM 内，由 Carousel.test.ts 覆盖；SnapPaging 值
 * 无法 JSON 序列化，仅能由测试构造。
 */

const twoSlides = {
  default: [
    {tag: 'div', slots: {default: 'Slide A'}},
    {tag: 'div', slots: {default: 'Slide B'}},
  ],
} as const;

export const CAROUSEL_GAPS = [0, 0.5, 1, 1.5, 2, 3, 4] as const;
export const CAROUSEL_PADDINGS = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10] as const;

export const fixtures = [
  {name: 'default', props: {}, slots: twoSlides},
  ...CAROUSEL_GAPS.map(gap => ({
    name: `gap-${gap}`,
    props: {gap},
    slots: twoSlides,
  })),
  ...CAROUSEL_PADDINGS.map(padding => ({
    name: `padding-${padding}`,
    props: {padding},
    slots: twoSlides,
  })),
  {name: 'no-edge-fade', props: {hasEdgeFade: false}, slots: twoSlides},
  {name: 'no-buttons', props: {hasButtons: false}, slots: twoSlides},
  {name: 'snap', props: {hasSnap: true}, slots: twoSlides},
  {name: 'loop', props: {hasLoop: true}, slots: twoSlides},
  {name: 'snap-loop-padding', props: {hasSnap: true, hasLoop: true, padding: 2, gap: 2}, slots: twoSlides},
  {
    name: 'custom-aria-label',
    props: {'aria-label': 'Featured products'},
    slots: twoSlides,
  },
  {name: 'text-children', props: {}, slots: {default: ['One', 'Two']}},
  {
    name: 'single-element-child',
    props: {},
    slots: {default: {tag: 'div', slots: {default: 'Only'}}},
  },
  {
    name: 'class-and-testid',
    props: {className: 'custom-carousel', 'data-testid': 'carousel'},
    slots: twoSlides,
  },
] as const;
