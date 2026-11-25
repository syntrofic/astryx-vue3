// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/resolveMotion.ts（222 行，逐函数等价）

/**
 * @file resolveMotion.ts
 * @input 一个 motion role（表里的 spring / curve，或表分组 + key），以及播放 motion
 *   的元素（为读取它的主题 tempo）
 * @output resolveMotion（角色值 × 主题 tempo）、resolveSettleMs、resolveMoveTiming
 * @position motion 内核：animator 用它解析每个交给它的 spring 和 curve。
 *
 * 每个触摸 motion 都经过这里。按主题 tempo：spring 的时长按 tempo 拉伸、
 * duration 按 tempo 缩放；curve、跟手部件与忙循环按实测播放。tempo = 1 时
 * 角色播放的正是表值。
 */

import {motionRoleIn, motionRoleOf} from './roles';
import {isSpring} from './roleValue';
import type {MotionCurvePoints} from './roles';
import {
  settlingDuration,
  solveSpring,
  toSpring,
  type SpringDescription,
} from './spring';
import {linearEasing} from './linearEasing';
import {themeTempo} from './themeTempo';

/** tempo 保持实测值的角色：跟手部件与 ProgressBar 的忙循环。 */
const FIXED_ROLES: ReadonlySet<string> = new Set([
  'springs.fingerTracking',
  'switchControl.tracking',
  'progress.reducedMotionPulseMs',
]);

/** 每个 spring 角色在每个 tempo 下的值，保证一个角色在一个 tempo 下解析为同一对象。 */
const springsAtTempo = new WeakMap<object, Map<number, SpringDescription>>();

function springAtTempo(
  spring: SpringDescription,
  tempo: number,
): SpringDescription {
  let byTempo = springsAtTempo.get(spring);
  if (byTempo == null) {
    byTempo = new Map();
    springsAtTempo.set(spring, byTempo);
  }
  let scaled = byTempo.get(tempo);
  if (scaled == null) {
    if ('response' in spring) {
      scaled = {
        response: spring.response * tempo,
        dampingRatio: spring.dampingRatio,
      };
    } else if ('duration' in spring) {
      scaled = {duration: spring.duration * tempo, bounce: spring.bounce};
    } else {
      scaled = {
        ...(spring.mass == null ? null : {mass: spring.mass}),
        stiffness: spring.stiffness / (tempo * tempo),
        damping: spring.damping / tempo,
      };
    }
    byTempo.set(tempo, scaled);
  }
  return scaled;
}

/** 角色值 × `element` 所在主题的 tempo；不是角色则原样返回。 */
export function resolveMotion<T extends SpringDescription>(
  element: Element | null | undefined,
  spring: T,
): T | SpringDescription;
export function resolveMotion(
  element: Element | null | undefined,
  curve: MotionCurvePoints,
): MotionCurvePoints;
export function resolveMotion<G extends object, K extends keyof G & string>(
  element: Element | null | undefined,
  group: G,
  key: K,
): G[K] extends number
  ? number
  : G[K] extends MotionCurvePoints
    ? MotionCurvePoints
    : G[K] | SpringDescription;
export function resolveMotion(
  element: Element | null | undefined,
  leafOrGroup: object,
  key?: string,
): unknown {
  const value =
    key === undefined
      ? leafOrGroup
      : (leafOrGroup as Record<string, unknown>)[key];
  const role =
    key === undefined
      ? motionRoleOf(leafOrGroup)
      : motionRoleIn(leafOrGroup, key);
  if (role == null || role.kind === 'curve' || FIXED_ROLES.has(role.id)) {
    return value;
  }
  const tempo = themeTempo(element);
  if (tempo === 1) {
    return value;
  }
  if (typeof value === 'number') {
    return value * tempo;
  }
  return isSpring(value) ? springAtTempo(value, tempo) : value;
}

/** spring 播放的一次移动（与 animator 的时间计算一致）。 */
export interface SpringMove {
  readonly from: number;
  readonly to: number;
  /** 起始速度，单位/秒；默认 0。 */
  readonly velocity?: number;
  /** 与 `to` 的距离持续小于此值即结束。 */
  readonly epsilon: number;
}

/** `spring` 在 `element` 主题 tempo 下落定需要多少毫秒。 */
export function resolveSettleMs(
  element: Element | null | undefined,
  spring: SpringDescription,
  move?: SpringMove,
): number {
  const resolved = toSpring(resolveMotion(element, spring));
  return move == null
    ? settlingDuration(resolved) * 1000
    : solveSpring(resolved, move).settleTime(move.epsilon) * 1000;
}

/**
 * `move` 在 `spring` 上、`element` 主题 tempo 下的播放方式：时长（ms）与
 * 作为 CSS `linear()` easing 的进度。
 */
export function resolveMoveTiming(
  element: Element | null | undefined,
  spring: SpringDescription,
  move: SpringMove,
  doneAt: number = move.to,
): {durationMs: number; easing: string} {
  const curve = solveSpring(toSpring(resolveMotion(element, spring)), move);
  const durationMs = curve.settleTime(move.epsilon) * 1000;
  const span = doneAt - move.from;
  if (span === 0 || durationMs === 0) {
    return {durationMs, easing: linearEasing(durationMs, () => 1)};
  }
  const progressAt = (t: number) => (curve.value(t / 1000) - move.from) / span;
  // 第一次到达 `doneAt` 的毫秒数。
  let reachedAt = Infinity;
  for (let t = 0; t <= durationMs; t++) {
    if (progressAt(t) >= 1) {
      reachedAt = t;
      break;
    }
  }
  return {
    durationMs,
    easing: linearEasing(durationMs, t => (t >= reachedAt ? 1 : progressAt(t))),
  };
}
