// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/progress.ts（155 行，逐函数等价）

/**
 * @file progress.ts
 * @input 一个 spring、归一化进度、animator 的呈现速度
 * @output `progressCurve`（spring 的进度作为 MotionCurve）、`mapProgress`（一条曲线
 *   作为另一条的函数）、`mapRange`（大多数 companion 用的夹取线性映射）、
 *   `presentedProgressVelocity`（接续 animator 呈现运动的进度速度）
 * @position motion 构建块共享：一个速度单位、一个曲线映射、一个接续被打断运动的
 *   方式（多个通道沿一条路径移动，或 companion motion 如 scrim 跟随 sheet）。
 *
 * 路径由归一化进度描述：0 起点、1 静止、spring 过冲时越界。进度速度单位 进度/秒；
 * 每个通道自己的速度保持该通道单位/秒。
 */

import type {Animator, MotionCurve, MotionProperty} from './animator';
import {
  SETTLING_EPSILON,
  solveSpring,
  toSpring,
  type SpringDescription,
} from './spring';

/** 有限差分的步长。 */
const STEP = 1e-4;

/**
 * `spring` 从 0 到 1 的进度，初速 `velocity`（进度/秒）：在 `epsilon` 内落定后
 * 精确为 1。
 */
export function progressCurve(
  spring: SpringDescription,
  {
    velocity = 0,
    epsilon = SETTLING_EPSILON,
  }: {velocity?: number; epsilon?: number} = {},
): MotionCurve {
  const curve = solveSpring(toSpring(spring), {from: 0, to: 1, velocity});
  const duration = curve.settleTime(epsilon);
  return {
    duration,
    at: t => (t >= duration ? 1 : curve.value(t)),
    velocity: t => (t >= duration ? 0 : curve.velocity(t)),
  };
}

/**
 * `f(driver(t))` 的曲线，速度按链式法则：通道跟随路径的进度移动，或 companion
 * 跟随任意驱动曲线（sheet 的 y 映射到 scrim 的 opacity）。驱动可以是任意
 * MotionCurve，不只是 0→1 的进度。另一个 animator 上的 companion 要与驱动同时
 * 开始（`{at: start}`）。
 */
export function mapProgress(
  driver: MotionCurve,
  f: (value: number) => number,
): MotionCurve {
  return {
    duration: driver.duration,
    at: t => f(driver.at(t)),
    velocity: t => {
      const value = driver.at(t);
      return (
        ((f(value + STEP) - f(value - STEP)) / (2 * STEP)) * driver.velocity(t)
      );
    },
  };
}

/**
 * `input` 到 `output` 的线性映射；`clamp` 为真时在两端保持 `output` 的值。
 * 两个范围都可由大到小。
 */
export function mapRange(
  input: readonly [number, number],
  output: readonly [number, number],
  {clamp = true}: {clamp?: boolean} = {},
): (x: number) => number {
  const [a, b] = input;
  const [c, d] = output;
  return x => {
    let t = a === b ? (x < a ? 0 : 1) : (x - a) / (b - a);
    if (clamp) {
      t = Math.min(1, Math.max(0, t));
    }
    return t === 0 ? c : t === 1 ? d : c + (d - c) * t;
  };
}

/** 路径的一个通道：一个 animator 属性与它在每个进度处的值。 */
export interface ProgressChannel {
  readonly property: MotionProperty;
  /** 进度 `p` 处的属性值。 */
  at(p: number): number;
  /** 该属性一单位在投影中的权重（box 宽 `weight` px 下的 px/单位 scale），默认 1。 */
  readonly weight?: number;
}

/**
 * 接续 `animator` 在 `now` 呈现运动、沿路径起点的进度速度：
 * 把呈现速度投影到路径起点切线 v·t/(t·t)。路径未移动任何通道时为 0。
 */
export function presentedProgressVelocity(
  animator: Pick<Animator, 'getVelocity'>,
  channels: ReadonlyArray<ProgressChannel>,
  now?: number,
): number {
  let along = 0;
  let squared = 0;
  for (const channel of channels) {
    const weight = channel.weight ?? 1;
    const tangent = ((channel.at(STEP) - channel.at(0)) / STEP) * weight;
    along += animator.getVelocity(channel.property, now) * weight * tangent;
    squared += tangent * tangent;
  }
  return squared > 1e-12 ? along / squared : 0;
}
