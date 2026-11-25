// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/roles.ts（310 行，逐函数等价）

/**
 * @file roles.ts
 * @input motion 表（motion/uikit 与各组件自己的表）
 * @output registerMotionTable、registerSpringRole、motionRoleOf、motionRoleIn、
 *   motionRole、listMotionRoles，以及角色值的 CSS 读写
 *   （formatMotionRoleValue、parseMotionRoleValue）与 parseCssEasing
 * @position motion 内核；解析运动开始时读取角色。公开 API 不写角色。
 *
 * 一个 motion role 是 motion 表里的一个值：spring、duration（`…Ms` 结尾，毫秒）
 * 或 curve（四个贝塞尔控制点）。表在注册时列出它注册哪些角色；其余值是内部常量。
 * 角色由一条 CSS 自定义属性承载（`--motion-` + id 的 kebab case），公开层面没人写它；
 * 属性为空表示用表里的值。
 */

import {
  formatMotionRoleValue,
  isCurve,
  isMotionRoleId,
  isSpring,
  motionRoleVariable,
  type MotionCurvePoints,
  type MotionRoleKind,
} from './roleValue';
import type {DurationBounce, SpringDescription} from './spring';

export {formatMotionRoleValue, isMotionRoleId, motionRoleVariable};
export type {MotionCurvePoints, MotionRoleKind};

/** 一个已注册的角色。 */
export interface MotionRole {
  readonly id: string;
  readonly kind: MotionRoleKind;
  readonly variable: string;
  readonly value: SpringDescription | number | MotionCurvePoints;
}

const rolesById = new Map<string, MotionRole>();
/** 表 id → 该 id 下注册的表。 */
const tablesById = new Map<string, object>();
/** spring / curve 叶子 → 它的角色。 */
const roleOfLeaf = new WeakMap<object, MotionRole>();
/** 表或它的分组 → 它的路径。 */
const pathOfGroup = new WeakMap<object, string>();
/** 表路径 → 注册的角色 id（重命名时）。 */
const roleIdOfPath = new Map<string, string>();

/**
 * 注册一张 motion 表：`roles` 列出的每个 spring、`…Ms` duration 与 curve 叶子
 * 成为以其路径命名的角色；其余值保持内部常量。
 */
export function registerMotionTable(
  id: string,
  table: object,
  {
    roles = [],
    exclude = [],
    rename = {},
  }: {
    roles?: ReadonlyArray<string>;
    exclude?: ReadonlyArray<string>;
    rename?: Readonly<Record<string, string>>;
  } = {},
): void {
  if (!/^[a-z][A-Za-z0-9]*$/.test(id)) {
    throw new Error(`motion table id "${id}" must be one camelCase word`);
  }
  if (tablesById.get(id) === table) {
    return;
  }
  tablesById.set(id, table);
  const skip = new Set(exclude.map(path => `${id}.${path}`));
  const listed = new Set(roles.map(name => `${id}.${name}`));
  const walk = (group: Record<string, unknown>, prefix: string) => {
    pathOfGroup.set(group, prefix);
    for (const [key, value] of Object.entries(group)) {
      const path = `${prefix}.${key}`;
      if (skip.has(path)) {
        continue;
      }
      let kind: MotionRoleKind | null = null;
      if (isSpring(value)) {
        kind = 'spring';
      } else if (isCurve(value)) {
        kind = 'curve';
      } else if (typeof value === 'number' && key.endsWith('Ms')) {
        kind = 'duration';
      } else if (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value)
      ) {
        walk(value as Record<string, unknown>, path);
        continue;
      }
      if (kind == null) {
        continue;
      }
      const relative = path.slice(id.length + 1);
      const roleId = relative in rename ? `${id}.${rename[relative]}` : path;
      if (!listed.has(roleId)) {
        continue;
      }
      if (roleId !== path) {
        roleIdOfPath.set(path, roleId);
      }
      let leaf = value as SpringDescription | number | MotionCurvePoints;
      if (typeof leaf === 'object') {
        const taken = roleOfLeaf.get(leaf);
        if (taken != null && taken.id !== roleId) {
          leaf = Object.freeze(Array.isArray(leaf) ? [...leaf] : {...leaf}) as
            | SpringDescription
            | MotionCurvePoints;
          group[key] = leaf;
        }
      }
      const role: MotionRole = {
        id: roleId,
        kind,
        variable: motionRoleVariable(roleId),
        value: leaf,
      };
      rolesById.set(roleId, role);
      if (typeof leaf === 'object') {
        roleOfLeaf.set(leaf, role);
      }
    }
  };
  walk(table as Record<string, unknown>, id);
}

/** 把 `leaf` 注册为 spring 角色 `id` 并返回它。 */
export function registerSpringRole<T extends SpringDescription>(
  id: string,
  leaf: T,
): T {
  if (!isMotionRoleId(id)) {
    throw new Error(
      `motion role "${id}" must be a dotted table path such as "springs.settle"`,
    );
  }
  if (roleOfLeaf.get(leaf)?.id !== id) {
    const role: MotionRole = {
      id,
      kind: 'spring',
      variable: motionRoleVariable(id),
      value: leaf,
    };
    rolesById.set(id, role);
    roleOfLeaf.set(leaf, role);
  }
  return leaf;
}

/** spring / curve 叶子播放的角色（如果有）。 */
export function motionRoleOf(leaf: unknown): MotionRole | undefined {
  return leaf !== null && typeof leaf === 'object'
    ? roleOfLeaf.get(leaf)
    : undefined;
}

/** `group[key]` 播放的角色（duration 是裸数字，只能这样命名）。 */
export function motionRoleIn(
  group: object,
  key: string,
): MotionRole | undefined {
  const prefix = pathOfGroup.get(group);
  if (prefix == null) {
    return undefined;
  }
  const path = `${prefix}.${key}`;
  return rolesById.get(roleIdOfPath.get(path) ?? path);
}

/** 已注册的角色。 */
export function motionRole(id: string): MotionRole | undefined {
  return rolesById.get(id);
}

/** 所有已注册角色，按 id 排序。 */
export function listMotionRoles(): MotionRole[] {
  return [...rolesById.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** 仅测试用：清空注册表。 */
export function __resetMotionRolesForTest(): void {
  rolesById.clear();
  tablesById.clear();
  roleIdOfPath.clear();
}

const NUMBER = '(-?(?:\\d+\\.?\\d*|\\.\\d+)(?:e-?\\d+)?)';
const SPRING_VALUE = new RegExp(`^${NUMBER}s\\s+${NUMBER}$`);
const DURATION_VALUE = new RegExp(`^${NUMBER}(ms|s)$`);
const CURVE_VALUE = new RegExp(
  `^cubic-bezier\\(\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*\\)$`,
);

/**
 * 从角色自己的 CSS 自定义属性读回值。空或非法返回 null：调用方改用表值。
 */
export function parseMotionRoleValue(
  kind: 'spring',
  text: string,
): DurationBounce | null;
export function parseMotionRoleValue(
  kind: 'duration',
  text: string,
): number | null;
export function parseMotionRoleValue(
  kind: 'curve',
  text: string,
): MotionCurvePoints | null;
export function parseMotionRoleValue(
  kind: MotionRoleKind,
  text: string,
): DurationBounce | number | MotionCurvePoints | null;
export function parseMotionRoleValue(
  kind: MotionRoleKind,
  text: string,
): DurationBounce | number | MotionCurvePoints | null {
  const value = text.trim();
  if (value === '') {
    return null;
  }
  if (kind === 'spring') {
    const m = SPRING_VALUE.exec(value);
    if (m == null) {
      return null;
    }
    const duration = Number(m[1]);
    const bounce = Number(m[2]);
    return duration > 0 && bounce > -1 && bounce < 1
      ? {duration, bounce}
      : null;
  }
  if (kind === 'duration') {
    const m = DURATION_VALUE.exec(value);
    if (m == null) {
      return null;
    }
    const ms = Number(m[1]) * (m[2] === 's' ? 1000 : 1);
    return ms >= 0 ? ms : null;
  }
  const m = CURVE_VALUE.exec(value);
  if (m == null) {
    return null;
  }
  const points = [m[1], m[2], m[3], m[4]].map(Number) as unknown as [
    number,
    number,
    number,
    number,
  ];
  return points[0] >= 0 && points[0] <= 1 && points[2] >= 0 && points[2] <= 1
    ? points
    : null;
}

/** CSS easing 关键字，按 CSS 的控制点。 */
const EASING_KEYWORDS: Readonly<Record<string, MotionCurvePoints>> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

/** 读一个 CSS easing（关键字或 `cubic-bezier()`）。其他 easing 返回 null。 */
export function parseCssEasing(text: string): MotionCurvePoints | null {
  const value = text.trim();
  return EASING_KEYWORDS[value] ?? parseMotionRoleValue('curve', value);
}
