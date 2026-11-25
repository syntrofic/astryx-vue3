// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/coast.ts（157 行，逐函数等价）

/**
 * @file coast.ts
 * @input 一个 animator、释放速度、可选的边界/减速率/边缘 spring
 * @output `coast`：释放的滚动视图的动量曲线（UIScrollView 的 coast，在边界把速度
 *   交给边缘 spring），供 `Animator.decay` 播放；以及 `CoastOptions`
 * @position motion foundation；纯数学 + animator 的呈现值读取。只有会 coast 的
 *   表面 import 它。
 *
 * 每个属性从呈现值（`animator.get`）开始，因此 coast 接续正在进行的运动而不跳：
 * - 边界内按 `rate` coast（decay.ts），停在投影处；
 * - 到达边界把接触时的速度交给边缘 spring，落在边上；
 * - 越界释放直接从释放速度弹回：是 transition 不是动量，Reduce Motion 下按
 *   `animate` 一样处理（粗指针/`touchRelease` 交叉淡化，其他指针立即）；
 * - 边界内零速度则原地静止。
 */

import {SETTLE_THRESHOLD, type Animator, type MotionCurve} from './animator';
import {solveDecay} from './decay';
import {resolveMotion} from './resolveMotion';
import {solveSpring, toSpring, type SpringDescription} from './spring';
import {registerScrollTable, scroll} from './uikit/scroll';

export interface CoastOptions {
  /** 每毫秒速度乘数；默认 UIScrollView normal。 */
  rate?: number;
  /** 边界：coast 越过时把速度交给 `bounce`。 */
  bounds?: Partial<Record<'x' | 'y', {min: number; max: number}>>;
  /** 边缘 spring；默认 `scroll.bounce`（不是 motion role）。 */
  bounce?: SpringDescription;
  /** 释放时刻（document timeline，ms）；默认现在。传给 `decay` 同一个 `at`。 */
  at?: number;
}

/** 从 `duration` 起保持 `end` 的曲线。 */
function settling(
  duration: number,
  end: number,
  at: (t: number) => number,
  velocity: (t: number) => number,
): MotionCurve {
  return {
    duration,
    at: t => (t >= duration ? end : at(t)),
    velocity: t => (t >= duration ? 0 : velocity(t)),
  };
}

/**
 * `velocity`（每个 translate 轴 px/s）释放后的动量曲线，给 `animator.decay`
 * （只移动 x/y）：动量延续手指的抛出（design:reduced-motion DR2）。
 *
 * @example
 * ```
 * animator.decay(
 *   coast(animator, {x: velocityX}, {bounds: {x: {min: -maxScroll, max: 0}}}),
 * );
 * ```
 */
export function coast(
  animator: Animator,
  velocity: {readonly x?: number; readonly y?: number},
  options: CoastOptions = {},
): Partial<Record<'x' | 'y', MotionCurve>> {
  const velocities: Partial<Record<'x' | 'y', number>> = {};
  for (const key of ['x', 'y'] as const) {
    const value = velocity[key];
    if (value != null && Number.isFinite(value)) {
      velocities[key] = value;
    }
  }
  const rate = options.rate ?? scroll.decelerationRate.normal;
  registerScrollTable();
  const bounce = toSpring(
    resolveMotion(animator.element, options.bounce ?? scroll.bounce),
  );
  const curves: Partial<Record<'x' | 'y', MotionCurve>> = {};
  for (const [key, v0] of Object.entries(velocities) as ['x' | 'y', number][]) {
    const from = animator.get(key, options.at);
    const bounds = options.bounds?.[key];
    const threshold = SETTLE_THRESHOLD[key];
    if (bounds != null && (from < bounds.min || from > bounds.max)) {
      // 越界释放：带释放速度直接弹回（transition，走 Reduce Motion 政策）。
      const edge = from < bounds.min ? bounds.min : bounds.max;
      const back = solveSpring(bounce, {from, to: edge, velocity: v0});
      curves[key] = {
        ...settling(
          back.settleTime(threshold),
          edge,
          t => back.value(t),
          t => back.velocity(t),
        ),
        isTransition: true,
      };
      continue;
    }
    const glide = solveDecay({from, velocity: v0, rate});
    const edge =
      bounds == null
        ? null
        : glide.rest < bounds.min
          ? bounds.min
          : glide.rest > bounds.max
            ? bounds.max
            : null;
    const hit = edge == null ? null : glide.timeToReach(edge);
    if (edge != null && hit != null) {
      // coast 到达边界：边缘 spring 接过它的速度。
      const spring = solveSpring(bounce, {
        from: edge,
        to: edge,
        velocity: glide.velocity(hit),
      });
      curves[key] = settling(
        hit + spring.settleTime(threshold),
        edge,
        t => (t < hit ? glide.value(t) : spring.value(t - hit)),
        t => (t < hit ? glide.velocity(t) : spring.velocity(t - hit)),
      );
    } else if (v0 === 0) {
      curves[key] = settling(
        0,
        from,
        () => from,
        () => 0,
      );
    } else {
      curves[key] = settling(
        glide.settleTime(threshold * 2),
        edge ?? glide.rest,
        t => glide.value(t),
        t => glide.velocity(t),
      );
    }
  }
  return curves;
}
