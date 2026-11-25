// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/rubberBand.ts（115 行，逐函数等价）

/**
 * @file rubberBand.ts
 * @input 越过边缘的溢出、滚动视图该轴尺寸、UIKit 橡皮筋系数
 * @output `rubberBand`（手指溢出 → 显示溢出）、其逆、斜率、以及 [min,max] 上的
 *   clamp/unclamp
 * @position 纯数学；无 DOM、无 Vue、SSR 安全
 *
 * UIScrollView 对越过内容边缘的拖拽有阻力：
 *   b = (1 − 1 ÷ (x·c ÷ d + 1))·d
 * x 为手指越过边缘的距离，d 为该轴尺寸，c = 0.55（来源见 uikit/scroll.ts）。
 * 显示溢出 b 趋近 d 但不达到，边缘斜率是 c（前几点以手指的 55% 移动）。
 * 逆函数供「手指在半空接住回弹动画」使用：否则内容会跳。
 */

import {scroll} from './uikit/scroll';

/** 手指越过边缘 `overflow` 时的显示溢出（保留符号）；`dimension` 为该轴尺寸。 */
export function rubberBand(
  overflow: number,
  dimension: number,
  coefficient: number = scroll.rubberBand.coefficient,
): number {
  if (!(dimension > 0)) {
    return 0;
  }
  const x = Math.abs(overflow);
  const banded = (1 - 1 / ((x * coefficient) / dimension + 1)) * dimension;
  return overflow < 0 ? -banded : banded;
}

/** 显示 `displayed` 对应的手指溢出；在 ±dimension 处为 ±Infinity。 */
export function rubberBandInverse(
  displayed: number,
  dimension: number,
  coefficient: number = scroll.rubberBand.coefficient,
): number {
  if (!(dimension > 0)) {
    return 0;
  }
  const b = Math.abs(displayed);
  if (b >= dimension) {
    return displayed < 0 ? -Infinity : Infinity;
  }
  const x = ((dimension / coefficient) * b) / (dimension - b);
  return displayed < 0 ? -x : x;
}

/** 手指溢出处 d(displayed) ÷ d(finger)（边缘为 c，趋向 0）。 */
export function rubberBandSlope(
  overflow: number,
  dimension: number,
  coefficient: number = scroll.rubberBand.coefficient,
): number {
  if (!(dimension > 0)) {
    return 0;
  }
  const u = (Math.abs(overflow) * coefficient) / dimension + 1;
  return coefficient / (u * u);
}

/** 把原始 `value` 夹到 [min,max]：区间内不变，越界处用橡皮筋显示。 */
export function rubberBandClamp(
  value: number,
  min: number,
  max: number,
  dimension: number,
  coefficient: number = scroll.rubberBand.coefficient,
): number {
  if (value < min) {
    return min + rubberBand(value - min, dimension, coefficient);
  }
  if (value > max) {
    return max + rubberBand(value - max, dimension, coefficient);
  }
  return value;
}

/** `rubberBandClamp` 的逆：显示 `displayed` 的原始值。 */
export function rubberBandUnclamp(
  displayed: number,
  min: number,
  max: number,
  dimension: number,
  coefficient: number = scroll.rubberBand.coefficient,
): number {
  if (displayed < min) {
    return min + rubberBandInverse(displayed - min, dimension, coefficient);
  }
  if (displayed > max) {
    return max + rubberBandInverse(displayed - max, dimension, coefficient);
  }
  return displayed;
}
