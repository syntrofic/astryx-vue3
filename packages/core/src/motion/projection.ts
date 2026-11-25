// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/projection.ts（116 行，逐函数等价）

/**
 * @file projection.ts
 * @input 释放位置与速度、候选落点
 * @output `projectDistance` / `project`（WWDC18 动量投影）与 `selectSnapPoint`
 * @position 纯数学；无 DOM、无 Vue、SSR 安全
 *
 * WWDC18 "Designing Fluid Interfaces"（session 803）：抛出的对象去它「若继续滑行
 * 会到达处」最近的端点，而不是手指松手处最近的端点。投影函数逐字：
 *   project(v) = (v / 1000) · r ÷ (1 − r)
 * 慢释放投影到自身（就地放置），flick 继续越过手指。
 */

import {scroll} from './uikit/scroll';

/** 以 `velocity` 单位/秒释放的滑动面 coast 的距离（WWDC18）。 */
export function projectDistance(
  velocity: number,
  rate: number = scroll.decelerationRate.normal,
): number {
  if (!(rate > 0 && rate < 1)) {
    throw new RangeError(`projection: rate must be in (0, 1), got ${rate}`);
  }
  return ((velocity / 1000) * rate) / (1 - rate);
}

/** 从 `position` 以 `velocity` 释放的滑动面的静止位置。 */
export function project(
  position: number,
  velocity: number,
  rate: number = scroll.decelerationRate.normal,
): number {
  return position + projectDistance(velocity, rate);
}

/** 一次释放的落点选择。 */
export interface SnapSelection {
  readonly index: number;
  readonly value: number;
  /** 选择依据的投影静止位置。 */
  readonly projected: number;
}

/**
 * 释放落点：投影静止位置最近的落点。`fromIndex` + `maxSteps` 限制一次释放可跨
 * 多少个点（按索引；points 需按轴排序）。平手时去运动方向上的点。
 */
export function selectSnapPoint(
  points: ReadonlyArray<number>,
  {
    position,
    velocity,
    rate = scroll.decelerationRate.normal,
    fromIndex,
    maxSteps,
  }: {
    position: number;
    velocity: number;
    rate?: number;
    fromIndex?: number;
    maxSteps?: number;
  },
): SnapSelection {
  if (points.length === 0) {
    throw new RangeError(
      'projection: selectSnapPoint needs at least one point',
    );
  }
  const projected = project(position, velocity, rate);
  let lo = 0;
  let hi = points.length - 1;
  if (fromIndex != null && maxSteps != null) {
    const from = Math.min(Math.max(fromIndex, 0), points.length - 1);
    lo = Math.max(lo, from - maxSteps);
    hi = Math.min(hi, from + maxSteps);
  }
  let best = lo;
  let bestDistance = Infinity;
  for (let i = lo; i <= hi; i++) {
    const point = points[i] as number;
    const distance = Math.abs(point - projected);
    const isTie = Math.abs(distance - bestDistance) < 1e-9;
    const isAhead =
      Math.sign(point - (points[best] as number)) === Math.sign(velocity);
    if (distance < bestDistance - 1e-9 || (isTie && isAhead)) {
      best = i;
      bestDistance = distance;
    }
  }
  return {index: best, value: points[best] as number, projected};
}
