// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/roleValue.ts（106 行，逐函数等价）

/**
 * @file roleValue.ts
 * @input 角色 id，或角色的 kind 与值
 * @output isMotionRoleId、motionRoleVariable、formatMotionRoleValue、short、
 *   isSpring、isCurve 与角色 kind 类型
 * @position 内部 motion role 的「值一半」：不做注册表与解析（roles.ts 持有）。
 */

import {durationBounceOf, toSpring, type SpringDescription} from './spring';

/** 角色值的三种 kind。 */
export type MotionRoleKind = 'spring' | 'duration' | 'curve';

/** 三次贝塞尔控制点 [x1, y1, x2, y2]。 */
export type MotionCurvePoints = readonly [number, number, number, number];

const ROLE_ID = /^[a-z][A-Za-z0-9]*(\.[a-z][A-Za-z0-9]*)+$/;

/** `id` 是否是合法的角色名（点分表路径）。 */
export function isMotionRoleId(id: string): boolean {
  return ROLE_ID.test(id);
}

/** 角色的 CSS 自定义属性：`--motion-` + 点分路径的 kebab case。 */
export function motionRoleVariable(id: string): string {
  if (!isMotionRoleId(id)) {
    throw new Error(
      `motion role "${id}" must be a dotted table path such as "springs.sheetPresent"`,
    );
  }
  return `--motion-${id
    .split('.')
    .map(part => part.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`))
    .join('-')}`;
}

export function isSpring(value: unknown): value is SpringDescription {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  return (
    ('response' in value && 'dampingRatio' in value) ||
    ('duration' in value && 'bounce' in value) ||
    ('stiffness' in value && 'damping' in value)
  );
}

export function isCurve(value: unknown): value is MotionCurvePoints {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every(n => typeof n === 'number')
  );
}

/** 六位有效数字：足够任何运动，且没有浮点噪声。 */
export function short(n: number): string {
  return String(Number(n.toPrecision(6)));
}

/**
 * 角色的 CSS 形式：
 * - spring：SwiftUI 的 duration 与 bounce，`0.5s 0.15`；
 * - duration：`250ms`；
 * - curve：`cubic-bezier(0.42, 0, 0.58, 1)`。
 */
export function formatMotionRoleValue(
  kind: MotionRoleKind,
  value: unknown,
): string {
  if (kind === 'spring') {
    if (!isSpring(value)) {
      throw new TypeError(
        'a spring is {response, dampingRatio}, {duration, bounce} or {mass?, stiffness, damping}',
      );
    }
    const {duration, bounce} = durationBounceOf(toSpring(value));
    if (!(bounce < 1)) {
      throw new RangeError(
        'a spring must settle: its bounce must be below 1 (a damping ratio above 0)',
      );
    }
    return `${short(duration)}s ${short(bounce)}`;
  }
  if (kind === 'duration') {
    if (!(typeof value === 'number' && Number.isFinite(value) && value >= 0)) {
      throw new TypeError('a duration is a finite number of milliseconds ≥ 0');
    }
    return `${short(value)}ms`;
  }
  if (!isCurve(value) || !value.every(Number.isFinite)) {
    throw new TypeError('a curve is four finite numbers [x1, y1, x2, y2]');
  }
  if (value[0] < 0 || value[0] > 1 || value[2] < 0 || value[2] > 1) {
    throw new RangeError("a curve's x1 and x2 must lie in [0, 1]");
  }
  return `cubic-bezier(${value.map(short).join(', ')})`;
}
