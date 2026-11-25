// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/decay.ts（126 行，逐函数等价）

/**
 * @file decay.ts
 * @input 释放值、速度与 UIScrollView 减速率
 * @output `solveDecay`（手指抬起后 UIScrollView 的闭式动量 coast：值、速度、
 *   静止点、落定时间、到达某值的时间）与 `decayRestDistance`
 * @position 纯数学；无 DOM、无 Vue、SSR 安全
 *
 * 减速率是「每毫秒速度乘数」（normal 0.998、fast 0.99，见 uikit/scroll.ts）。
 * 连续形式：v(t)=v₀e^(−λt)，x(t)=x₀+v₀(1−e^(−λt))/λ，λ = −1000·ln(rate) /s，
 * 静止点 x₀+v₀/λ。WWDC18 的几何级数投影（projection.ts）给同一静止点，
 * 连续形式还能给出每一刻的位置与速度（animator 中场抓取 coast 需要）。
 * 单位：时间秒，速度 单位/秒。
 */

import {scroll} from './uikit/scroll';

/** 从 `from` 以 `initialVelocity` 释放的 coast。 */
export interface DecayCurve {
  readonly from: number;
  readonly initialVelocity: number;
  /** 每毫秒速度乘数。 */
  readonly rate: number;
  /** coast 的静止位置。 */
  readonly rest: number;
  value(t: number): number;
  velocity(t: number): number;
  /** 值在 `threshold` 内保持的秒数。 */
  settleTime(threshold: number): number;
  /** 速度降到 `speed` 的秒数（已更慢为 0）。 */
  timeToSpeed(speed: number): number;
  /** 到达 `target` 的秒数；永不到达（在释放点身后或静止点处/之后）为 null。 */
  timeToReach(target: number): number | null;
}

function decayConstant(rate: number): number {
  if (!(rate > 0 && rate < 1)) {
    throw new RangeError(`decay: rate must be in (0, 1), got ${rate}`);
  }
  return -1000 * Math.log(rate);
}

/** `velocity` 单位/秒的 coast 在停下前走多远。 */
export function decayRestDistance(
  velocity: number,
  rate: number = scroll.decelerationRate.normal,
): number {
  return velocity / decayConstant(rate);
}

/** UIScrollView 在手指抬起后的动量 coast。 */
export function solveDecay({
  from,
  velocity: initialVelocity,
  rate = scroll.decelerationRate.normal,
}: {
  from: number;
  velocity: number;
  rate?: number;
}): DecayCurve {
  const lambda = decayConstant(rate);
  const rest = from + initialVelocity / lambda;
  const speed0 = Math.abs(initialVelocity);
  return {
    from,
    initialVelocity,
    rate,
    rest,
    value: t => from + (initialVelocity * -Math.expm1(-lambda * t)) / lambda,
    velocity: t => initialVelocity * Math.exp(-lambda * t),
    settleTime: threshold => {
      const remaining = speed0 / lambda;
      if (!(threshold > 0)) {
        return Infinity;
      }
      return remaining <= threshold
        ? 0
        : Math.log(remaining / threshold) / lambda;
    },
    timeToSpeed: speed =>
      speed0 <= speed
        ? 0
        : speed > 0
          ? Math.log(speed0 / speed) / lambda
          : Infinity,
    timeToReach: target => {
      if (initialVelocity === 0) {
        return target === from ? 0 : null;
      }
      const fraction = (lambda * (target - from)) / initialVelocity;
      if (fraction < 0 || fraction >= 1) {
        return null;
      }
      return -Math.log1p(-fraction) / lambda;
    },
  };
}
