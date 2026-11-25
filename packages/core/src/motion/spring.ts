// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/spring.ts（551 行，函数逐行等价）

/**
 * @file spring.ts
 * @input Apple 的四种 spring 参数词汇（mass/stiffness/damping、duration/bounce、
 *   response/dampingRatio、UIKit legacy damping+duration）
 * @output `Spring` 模型、词汇间转换、闭式解 `solveSpring`、追匀速目标的
 *   `solveSpringTowardRamp`、`settlingDuration`
 * @position motion 内核的纯数学层：无 DOM、无 Vue、SSR 安全
 *
 * 一个模型：阻尼谐振子 m·x″ + c·x′ + k·x = 0，对欠阻尼 / 临界 / 过阻尼三支求闭式解。
 * 单位：时间秒，速度 单位/秒（px/s、1/s）。
 *
 * 官方注释中的推导与实测来源（WWDC23 session 10158、WWDC18 session 803、
 * CASpringAnimation 文档、iOS 26.2 模拟器实测）保持原样，见官方源文件。
 *
 * 语义差异（Vue 版）：无。本文件是逐函数等价移植（去掉了部分长注释）。
 */

const TAU = 2 * Math.PI;

/** Core Animation 物理词汇下的 spring。 */
export interface Spring {
  readonly mass: number;
  readonly stiffness: number;
  readonly damping: number;
}

/** SwiftUI `Spring(duration:bounce:)`。 */
export interface DurationBounce {
  /** 无阻尼振荡周期（秒）。 */
  readonly duration: number;
  /** 0 = 临界阻尼，趋近 1 = 无阻尼；负值（到 −1）= 过阻尼。 */
  readonly bounce: number;
}

/** WWDC18 的 `Spring(response:dampingRatio:)`。 */
export interface ResponseDamping {
  readonly response: number;
  readonly dampingRatio: number;
}

function assertPositiveFinite(name: string, value: number): void {
  if (!(Number.isFinite(value) && value > 0)) {
    throw new RangeError(
      `spring: ${name} must be a positive number, got ${value}`,
    );
  }
}

/** SwiftUI `Spring(duration:bounce:)` / UIKit `UIView.animate(springDuration:bounce:)`。 */
export function springFromDurationBounce({
  duration,
  bounce,
}: DurationBounce): Spring {
  assertPositiveFinite('duration', duration);
  if (!Number.isFinite(bounce)) {
    throw new RangeError(`spring: bounce must be finite, got ${bounce}`);
  }
  // −1 本身是无限阻尼。
  const b = Math.min(1, Math.max(-0.999999, bounce));
  const stiffness = (TAU / duration) ** 2;
  const damping =
    b >= 0 ? ((1 - b) * 2 * TAU) / duration : (2 * TAU) / (duration * (1 + b));
  return {mass: 1, stiffness, damping};
}

/** SwiftUI `Spring(response:dampingRatio:)`（过阻尼保留）。 */
export function springFromResponse({
  response,
  dampingRatio,
}: ResponseDamping): Spring {
  assertPositiveFinite('response', response);
  if (!(Number.isFinite(dampingRatio) && dampingRatio >= 0)) {
    throw new RangeError(
      `spring: dampingRatio must be ≥ 0, got ${dampingRatio}`,
    );
  }
  const omega = TAU / response;
  return {mass: 1, stiffness: omega * omega, damping: 2 * dampingRatio * omega};
}

/** CASpringAnimation / UISpringTimingParameters（默认把过阻尼夹到临界）。 */
export function springFromPhysics({
  mass = 1,
  stiffness,
  damping,
  allowOverdamping = false,
}: {
  mass?: number;
  stiffness: number;
  damping: number;
  allowOverdamping?: boolean;
}): Spring {
  assertPositiveFinite('mass', mass);
  assertPositiveFinite('stiffness', stiffness);
  if (!(Number.isFinite(damping) && damping >= 0)) {
    throw new RangeError(`spring: damping must be ≥ 0, got ${damping}`);
  }
  const critical = 2 * Math.sqrt(stiffness * mass);
  return {
    mass,
    stiffness,
    damping: allowOverdamping ? damping : Math.min(damping, critical),
  };
}

/** 无阻尼角频率 ω₀ = √(k/m)，rad/s。 */
export function naturalFrequency(spring: Spring): number {
  return Math.sqrt(spring.stiffness / spring.mass);
}

/** 阻尼比 ζ = c / (2·√(k·m))。 */
export function dampingRatioOf(spring: Spring): number {
  return spring.damping / (2 * Math.sqrt(spring.stiffness * spring.mass));
}

/** response（无阻尼振荡周期），秒。 */
export function responseOf(spring: Spring): number {
  return TAU / naturalFrequency(spring);
}

/** 反解 WWDC23 方程，得到 SwiftUI 的 (duration, bounce)。 */
export function durationBounceOf(spring: Spring): DurationBounce {
  const zeta = dampingRatioOf(spring);
  return {
    duration: responseOf(spring),
    bounce: zeta <= 1 ? 1 - zeta : 1 / zeta - 1,
  };
}

/** 转成 (response, dampingRatio)。 */
export function responseDampingOf(spring: Spring): ResponseDamping {
  return {response: responseOf(spring), dampingRatio: dampingRatioOf(spring)};
}

/** 常量表使用的任意 vocabulary。 */
export type SpringDescription =
  | {
      readonly mass?: number;
      readonly stiffness: number;
      readonly damping: number;
    }
  | DurationBounce
  | ResponseDamping;

/** 归一化到物理词汇（物理描述按默认把过阻尼夹到临界）。 */
export function toSpring(description: SpringDescription): Spring {
  if ('stiffness' in description) {
    return springFromPhysics(description);
  }
  if ('bounce' in description) {
    return springFromDurationBounce(description);
  }
  return springFromResponse(description);
}

/** UIKit 相对初始速度：1 = 一秒走完全程。 */
export function relativeVelocity(
  velocity: number,
  from: number,
  to: number,
): number {
  return velocity / (to - from);
}

/** `relativeVelocity` 的逆。 */
export function absoluteVelocity(
  relative: number,
  from: number,
  to: number,
): number {
  return relative * (to - from);
}

/** 带初速度、朝目标的 spring 曲线。 */
export interface SpringCurve {
  readonly spring: Spring;
  readonly from: number;
  readonly to: number;
  /** 初速度，单位/秒。 */
  readonly initialVelocity: number;
  value(t: number): number;
  velocity(t: number): number;
  /** 之后 |value − to| 永远小于 `threshold` 的时刻（秒），已在阈值内为 0。 */
  settleTime(threshold: number): number;
}

// |ζ − 1| 小于此值按临界阻尼解（欠/过阻尼形式在 ωd 或根差趋零时丢精度）。
const CRITICAL_TOLERANCE = 1e-6;

/** 闭式解：从 `from` 以 `initialVelocity`（单位/秒）释放，朝 `to`。 */
export function solveSpring(
  spring: Spring,
  {
    from,
    to,
    velocity: initialVelocity = 0,
  }: {from: number; to: number; velocity?: number},
): SpringCurve {
  const omega0 = naturalFrequency(spring);
  const zeta = dampingRatioOf(spring);
  const x0 = from - to;
  const v0 = initialVelocity;
  let displacement: (t: number) => number;
  let speed: (t: number) => number;
  let envelope: (t: number) => number;
  // 包络的峰值时刻（只有临界阻尼可能 > 0）。
  let envelopePeak = 0;

  if (zeta < 1 - CRITICAL_TOLERANCE) {
    const decay = zeta * omega0;
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const a = x0;
    const b = (v0 + decay * x0) / omegaD;
    const bv = (decay * v0 + omega0 * omega0 * x0) / omegaD;
    displacement = t =>
      Math.exp(-decay * t) *
      (a * Math.cos(omegaD * t) + b * Math.sin(omegaD * t));
    speed = t =>
      Math.exp(-decay * t) *
      (v0 * Math.cos(omegaD * t) - bv * Math.sin(omegaD * t));
    const amplitude = Math.abs(a) + Math.abs(b);
    envelope = t => amplitude * Math.exp(-decay * t);
  } else if (zeta <= 1 + CRITICAL_TOLERANCE) {
    const b = v0 + omega0 * x0;
    displacement = t => (x0 + b * t) * Math.exp(-omega0 * t);
    speed = t => (v0 - omega0 * b * t) * Math.exp(-omega0 * t);
    const absA = Math.abs(x0);
    const absB = Math.abs(b);
    envelope = t => (absA + absB * t) * Math.exp(-omega0 * t);
    envelopePeak = absB > 0 ? Math.max(0, 1 / omega0 - absA / absB) : 0;
  } else {
    const root = omega0 * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * omega0 + root; // 慢根
    const r2 = -zeta * omega0 - root; // 快根
    const c1 = (v0 - r2 * x0) / (r1 - r2);
    const c2 = x0 - c1;
    displacement = t => c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
    speed = t => r1 * c1 * Math.exp(r1 * t) + r2 * c2 * Math.exp(r2 * t);
    const absC1 = Math.abs(c1);
    const absC2 = Math.abs(c2);
    envelope = t => absC1 * Math.exp(r1 * t) + absC2 * Math.exp(r2 * t);
  }

  const settleTime = (threshold: number): number => {
    if (!(threshold > 0)) {
      return Infinity;
    }
    if (zeta === 0) {
      return x0 === 0 && v0 === 0 ? 0 : Infinity;
    }
    const start = envelopePeak;
    if (envelope(start) <= threshold) {
      return 0;
    }
    if (zeta < 1 - CRITICAL_TOLERANCE) {
      const amplitude = envelope(0);
      return Math.log(amplitude / threshold) / (zeta * omega0);
    }
    // `start` 之后包络单调下降：先扩张区间再二分。
    let lo = start;
    let hi = Math.max(start, 1 / omega0);
    while (envelope(hi) > threshold) {
      lo = hi;
      hi *= 2;
      if (hi > 1e6) {
        return Infinity;
      }
    }
    for (let i = 0; i < 100 && hi - lo > 1e-12; i++) {
      const mid = (lo + hi) / 2;
      if (envelope(mid) > threshold) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return hi;
  };

  return {
    spring,
    from,
    to,
    initialVelocity,
    value: t => to + displacement(t),
    velocity: t => speed(t),
    settleTime,
  };
}

/** 追匀速目标的 spring 曲线。 */
export interface SpringRampCurve {
  readonly spring: Spring;
  value(t: number): number;
  velocity(t: number): number;
  /** 稳态落后量：c·slope ÷ k。 */
  readonly lag: number;
}

/** 目标以恒定速度 `target + slope·t` 移动的 spring（closed form）。 */
export function solveSpringTowardRamp(
  spring: Spring,
  {
    from,
    velocity: initialVelocity = 0,
    target,
    slope,
  }: {from: number; velocity?: number; target: number; slope: number},
): SpringRampCurve {
  const lag = (spring.damping * slope) / spring.stiffness;
  const free = solveSpring(spring, {
    from: from - target + lag,
    to: 0,
    velocity: initialVelocity - slope,
  });
  return {
    spring,
    lag,
    value: t => target + slope * t - lag + free.value(t),
    velocity: t => slope + free.velocity(t),
  };
}

/** Core Animation 的 settling epsilon。 */
export const SETTLING_EPSILON = 0.001;

/** `CASpringAnimation.settlingDuration`：单位移动（target 1）落定的秒数。 */
export function settlingDuration(
  spring: Spring,
  {
    initialVelocity = 0,
    epsilon = SETTLING_EPSILON,
  }: {initialVelocity?: number; epsilon?: number} = {},
): number {
  return solveSpring(spring, {
    from: 0,
    to: 1,
    velocity: initialVelocity,
  }).settleTime(epsilon);
}

/**
 * UIKit legacy `animate(withDuration:usingSpringWithDamping:)` 推导出的 spring：
 * mass 1、给定阻尼比、ω₀ = c(ζ) ÷ duration。c 表为 iOS 26.2 实测（每 0.05 一个点），
 * 点间线性插值；官方同款 GUESS。
 */
const UIKIT_LEGACY_OMEGA_DURATION: ReadonlyArray<readonly [number, number]> = [
  [0.1, 46.102],
  [0.15, 33.4801],
  [0.2, 26.5936],
  [0.25, 22.2149],
  [0.3, 19.1698],
  [0.35, 16.9236],
  [0.4, 15.1966],
  [0.45, 13.8275],
  [0.5, 12.7169],
  [0.55, 11.8001],
  [0.6, 11.0335],
  [0.65, 10.3869],
  [0.7, 9.8396],
  [0.75, 9.3779],
  [0.8, 8.9943],
  [0.85, 8.6897],
  [0.9, 8.4808],
  [0.95, 8.4425],
  [1, 9.2334],
];

/** UIKit legacy 的 (duration, damping) → spring。 */
export function springFromUIKitDampingDuration({
  duration,
  dampingRatio,
}: {
  duration: number;
  dampingRatio: number;
}): Spring {
  assertPositiveFinite('duration', duration);
  // UIKit 的阻尼比夹在 (0, 1]。
  const zeta = Math.min(1, Math.max(1e-3, dampingRatio));
  const table = UIKIT_LEGACY_OMEGA_DURATION;
  const first = table[0];
  if (first == null) {
    throw new RangeError('spring: empty UIKit damping table');
  }
  let c = (first[1] * first[0]) / zeta;
  for (let i = 0; i + 1 < table.length; i++) {
    const [z0, c0] = table[i] as readonly [number, number];
    const [z1, c1] = table[i + 1] as readonly [number, number];
    if (zeta >= z0 && zeta <= z1) {
      c = c0 + ((c1 - c0) * (zeta - z0)) / (z1 - z0);
      break;
    }
  }
  const omega0 = c / duration;
  return {mass: 1, stiffness: omega0 * omega0, damping: 2 * zeta * omega0};
}
