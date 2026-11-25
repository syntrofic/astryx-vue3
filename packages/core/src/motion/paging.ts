// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/paging.ts（171 行，逐函数等价）

/**
 * @file paging.ts
 * @input 释放速度、settle 的起止与初速、UIKit paging 常量
 * @output `pagingSettleVelocity`、`solvePaging`（UIKit paging settle 的可播放曲线）、
 *   `solveAnimatedPageScroll`
 * @position 纯数学；无 DOM、无 Vue、SSR 安全；`Lightbox` 等 pager 读取。
 */

import type {MotionCurve} from './animator';
import {cubicBezier, type BezierPoints} from './bezier';
import {paging} from './uikit/paging';

/**
 * paging settle 的起始速度：每个手势读取的释放速度，低于 `velocityFloor` 归零。
 * 页选择仍读原始释放速度。
 */
export function pagingSettleVelocity(velocity: number): number {
  return Math.abs(velocity) < paging.release.velocityFloor ? 0 : velocity;
}

/** 一次 paging settle 的曲线与终点。 */
export interface PagingCurve extends MotionCurve {
  readonly from: number;
  readonly to: number;
  /** 积分步数。 */
  readonly steps: number;
}

/**
 * UIKit 的 paging settle：从 `from`（px）以 `velocity`（px/s）到 `to`。每秒按
 * `paging.integrator` 步进 `stepsPerSecond` 次，最终精确落在 `to`；越界的 pager
 * 也用同一 motion 回到首/末页。
 *
 * 位置是分页轴上的 content offset（page 0 为 0，向后增大），速度是 offset 的 px/s。
 * 没有闭式解能复现逐帧步进，所以 settle 先积分成表，曲线读表；一次释放最多约
 * 400 步，耗时不足 1ms。
 */
export function solvePaging({
  from,
  velocity,
  to,
  tempo = 1,
}: {
  from: number;
  velocity: number;
  to: number;
  /** 播放所在主题的 tempo（themeTempo.ts）。 */
  tempo?: number;
}): PagingCurve {
  const {springPull, friction, restDistance, restSpeed} = paging.integrator;
  const pace = Number.isFinite(tempo) && tempo > 0 ? tempo : 1;
  const stepsPerSecond = paging.integrator.stepsPerSecond / pace;
  const startVelocity = (velocity / 1000) * pace;
  const xs: number[] = [from];
  const vs: number[] = [startVelocity];
  let x = from;
  let v = startVelocity;
  const maxSteps = paging.integrator.stepsPerSecond * 10;
  let steps = 0;
  while (steps < maxSteps) {
    if (Math.abs(to - x) < restDistance && Math.abs(v) < restSpeed) {
      break;
    }
    v = (v + (to - x) * springPull) * friction;
    x += v;
    steps += 1;
    xs.push(x);
    vs.push(v);
  }
  xs[xs.length - 1] = to;
  vs[vs.length - 1] = 0;
  const duration = steps / stepsPerSecond;
  const last = xs.length - 1;
  const read = (table: number[], t: number): number => {
    if (!(t > 0)) {
      return table[0] as number;
    }
    const s = t * stepsPerSecond;
    if (s >= last) {
      return table[last] as number;
    }
    const i = Math.floor(s);
    const f = s - i;
    const a = table[i] as number;
    const b = table[i + 1] as number;
    return a + (b - a) * f;
  };
  return {
    from,
    to,
    steps,
    duration,
    at: t => read(xs, t),
    velocity: t => read(vs, t) * stepsPerSecond,
  };
}

/**
 * `setContentOffset(_:animated:)`：`paging.animatedScroll.durationMs` 的时长与曲线，
 * 从当前 offset 出发，任意距离。pager 传入 `resolveMotion` 给的实测 table 值。
 *
 * `velocity`（px/s）是被本次重定向的移动速度：新曲线从它开始、仍准时落在 `to`。
 * 新目标保留当前速度（UIKit 会丢弃它）。接续项是 Hermite 项
 * v×duration×u(1−u)² 减去曲线自身的起始斜率，所以从静止开始的移动就是曲线本身。
 */
export function solveAnimatedPageScroll({
  from,
  to,
  durationMs = paging.animatedScroll.durationMs,
  curve = paging.animatedScroll.curve,
  velocity,
}: {
  from: number;
  to: number;
  durationMs?: number;
  curve?: BezierPoints;
  velocity?: number;
}): MotionCurve {
  const duration = durationMs / 1000;
  const distance = to - from;
  const ease = cubicBezier(curve);
  const progress = (u: number) => ease(Math.min(1, Math.max(0, u)));
  const startSlope = progress(1e-4) / 1e-4;
  const carry =
    velocity == null ? 0 : velocity * duration - distance * startSlope;
  const at = (t: number) => {
    const u = Math.min(1, Math.max(0, t / duration));
    return from + distance * progress(u) + carry * u * (1 - u) * (1 - u);
  };
  return {
    duration,
    at,
    velocity: t => {
      if (t <= 0) {
        return velocity ?? 0;
      }
      if (t >= duration) {
        return 0;
      }
      const h = Math.min(1e-4, t / 2, (duration - t) / 2);
      return (at(t + h) - at(t - h)) / (2 * h);
    },
  };
}
