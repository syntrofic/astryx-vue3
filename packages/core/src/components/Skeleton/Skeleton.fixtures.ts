// Copyright (c) Meta Platforms, Inc. and affiliates.
// Skeleton parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Skeleton.fixtures.ts
 * @output Skeleton 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Skeleton` 的输入。
 *
 * 覆盖：默认值（width/height '100%'、radius 3、index 0）、全部 7 个圆角刻度、
 * 数字/字符串尺寸混合、index 交错延迟、xstyle 由单测覆盖（不可 JSON 化）。
 */

import type {SkeletonRadius} from './Skeleton.types';

/** 官方 radiusStyles 的 7 个键（顺序与源码一致）。 */
export const SKELETON_RADII: readonly SkeletonRadius[] = [
  'none',
  0,
  1,
  2,
  3,
  4,
  'rounded',
];

export const fixtures = [
  {name: 'default', props: {}},
  ...SKELETON_RADII.map(radius => ({
    name: `radius-${String(radius)}`,
    props: {width: 200, height: 20, radius},
  })),
  {name: 'width-number-height-number', props: {width: 320, height: 80}},
  {name: 'width-percent-height-rem', props: {width: '50%', height: '1rem'}},
  {name: 'staggered-index', props: {width: 300, height: 16, index: 3}},
  {
    name: 'index-zero-explicit',
    props: {width: '100%', height: 12, radius: 'rounded', index: 0},
  },
] as const;
