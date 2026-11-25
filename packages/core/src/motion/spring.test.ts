// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file spring.test.ts
 * @input @astryxdesign/core 的 motion/spring.ts 移植
 * @output spring 闭式解的独立校验：与 RK4 数值积分逐点一致、词汇转换互逆、
 *   settlingDuration 的阈值语义、UIKit legacy 推导
 */

import {describe, expect, it} from 'vitest';
import {
  absoluteVelocity,
  dampingRatioOf,
  durationBounceOf,
  naturalFrequency,
  relativeVelocity,
  responseOf,
  responseDampingOf,
  settlingDuration,
  solveSpring,
  solveSpringTowardRamp,
  springFromDurationBounce,
  springFromPhysics,
  springFromResponse,
  springFromUIKitDampingDuration,
  toSpring,
  type Spring,
} from './spring';

/**
 * 独立四阶 Runge-Kutta 积分：x″ = −(k·x + c·x′)/m，用于校验闭式解。
 * 状态 [x, v]（位移与速度）。
 */
function rk4(
  spring: Spring,
  {from, to, velocity}: {from: number; to: number; velocity?: number},
  t: number,
  steps = 20000,
): {value: number; velocity: number} {
  const x0 = from - to;
  const v0 = velocity ?? 0;
  const h = t / steps;
  let x = x0;
  let v = v0;
  const accel = (xx: number, vv: number) =>
    -(spring.stiffness * xx + spring.damping * vv) / spring.mass;
  for (let i = 0; i < steps; i++) {
    const k1x = v;
    const k1v = accel(x, v);
    const k2x = v + (h / 2) * k1v;
    const k2v = accel(x + (h / 2) * k1x, v + (h / 2) * k1v);
    const k3x = v + (h / 2) * k2v;
    const k3v = accel(x + (h / 2) * k2x, v + (h / 2) * k2v);
    const k4x = v + h * k3v;
    const k4v = accel(x + h * k3x, v + h * k3v);
    x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  return {value: to + x, velocity: v};
}

describe('spring 词汇转换', () => {
  it('duration/bounce → 物理（WWDC23 方程）', () => {
    const spring = springFromDurationBounce({duration: 0.5, bounce: 0});
    // stiffness = (2π/0.5)²，damping = 4π/0.5（临界阻尼）
    expect(spring.mass).toBe(1);
    expect(spring.stiffness).toBeCloseTo((2 * Math.PI / 0.5) ** 2, 9);
    expect(spring.damping).toBeCloseTo((4 * Math.PI) / 0.5, 9);
    expect(dampingRatioOf(spring)).toBeCloseTo(1, 9);
  });

  it('response/dampingRatio → 物理（ω₀ = 2π/response）', () => {
    const spring = springFromResponse({response: 0.4, dampingRatio: 0.7});
    expect(naturalFrequency(spring)).toBeCloseTo((2 * Math.PI) / 0.4, 9);
    expect(dampingRatioOf(spring)).toBeCloseTo(0.7, 9);
    expect(responseOf(spring)).toBeCloseTo(0.4, 9);
  });

  it('物理过阻尼默认夹到临界（CASpringAnimation 语义）', () => {
    const critical = 2 * Math.sqrt(100);
    expect(
      springFromPhysics({stiffness: 100, damping: 40}).damping,
    ).toBeCloseTo(critical, 12);
    expect(
      springFromPhysics({stiffness: 100, damping: 40, allowOverdamping: true})
        .damping,
    ).toBe(40);
  });

  it('duration/bounce 与 response/dampingRatio 互逆', () => {
    const spring = springFromDurationBounce({duration: 0.6, bounce: 0.2});
    const back = durationBounceOf(spring);
    expect(back.duration).toBeCloseTo(0.6, 9);
    expect(back.bounce).toBeCloseTo(0.2, 9);
    const rd = responseDampingOf(spring);
    expect(toSpring(rd).stiffness).toBeCloseTo(spring.stiffness, 6);
    expect(toSpring(rd).damping).toBeCloseTo(spring.damping, 6);
  });

  it('非法参数抛 RangeError', () => {
    expect(() => springFromDurationBounce({duration: 0, bounce: 0})).toThrow(
      RangeError,
    );
    expect(() => springFromResponse({response: -1, dampingRatio: 1})).toThrow(
      RangeError,
    );
    expect(() =>
      springFromPhysics({stiffness: 100, damping: -1}),
    ).toThrow(RangeError);
  });

  it('相对/绝对初速度互逆', () => {
    expect(relativeVelocity(100, 0, 200)).toBe(0.5);
    expect(absoluteVelocity(0.5, 0, 200)).toBe(100);
  });
});

describe('solveSpring 闭式解', () => {
  const springs: Array<[string, Spring]> = [
    ['欠阻尼', springFromResponse({response: 0.4, dampingRatio: 0.6})],
    ['临界阻尼', springFromResponse({response: 0.4, dampingRatio: 1})],
    ['过阻尼', springFromPhysics({stiffness: 100, damping: 40})],
  ];

  for (const [name, spring] of springs) {
    it(`${name}：值与速度在多点与 RK4 一致`, () => {
      const move = {from: 120, to: 0, velocity: -300};
      const curve = solveSpring(spring, move);
      for (const t of [0, 0.01, 0.05, 0.1, 0.2, 0.4]) {
        const numeric = rk4(spring, move, t, 4000);
        expect(curve.value(t)).toBeCloseTo(numeric.value, 6);
        expect(curve.velocity(t)).toBeCloseTo(numeric.velocity, 4);
      }
    });
  }

  it('t=0 的值与初速度即调用参数', () => {
    const curve = solveSpring(springFromResponse({response: 0.3, dampingRatio: 0.8}), {
      from: 10,
      to: 100,
      velocity: 42,
    });
    expect(curve.value(0)).toBeCloseTo(10, 12);
    expect(curve.velocity(0)).toBeCloseTo(42, 12);
  });

  it('settleTime 之后不再越过阈值（欠阻尼与临界阻尼）', () => {
    for (const spring of [
      springFromResponse({response: 0.3, dampingRatio: 0.7}),
      springFromResponse({response: 0.3, dampingRatio: 1}),
    ]) {
      const curve = solveSpring(spring, {from: 0, to: 1, velocity: 0});
      const settle = curve.settleTime(0.001);
      expect(settle).toBeGreaterThan(0);
      expect(Math.abs(curve.value(settle) - 1)).toBeLessThanOrEqual(0.0015);
      for (const t of [settle, settle + 0.1, settle + 0.5]) {
        expect(Math.abs(curve.value(t) - 1)).toBeLessThanOrEqual(0.0015);
      }
    }
  });

  it('无阻尼且位移/速度非 0 时永不落定', () => {
    const curve = solveSpring({mass: 1, stiffness: 100, damping: 0}, {
      from: 0,
      to: 1,
    });
    expect(curve.settleTime(0.001)).toBe(Infinity);
  });
});

describe('settlingDuration', () => {
  it('SwiftUI .smooth（0.5s bounce 0）约 0.5s 落定到 0.001', () => {
    const spring = springFromDurationBounce({duration: 0.5, bounce: 0});
    const duration = settlingDuration(spring);
    // 临界阻尼的包络 |A| + |B|t 在 ε=0.001 处求解（官方同一个解算器）：
    // (1 + ω₀t)·e^(−ω₀t) = 0.001，ω₀ = 4π → t ≈ 0.735s。
    expect(duration).toBeGreaterThan(0.5);
    expect(duration).toBeLessThan(0.9);
  });

  it('更硬的 spring 落定更快', () => {
    const soft = settlingDuration(
      springFromResponse({response: 0.6, dampingRatio: 1}),
    );
    const hard = settlingDuration(
      springFromResponse({response: 0.3, dampingRatio: 1}),
    );
    expect(hard).toBeLessThan(soft);
  });
});

describe('solveSpringTowardRamp', () => {
  it('稳态落后量 = c·slope ÷ k，之后以目标速度移动', () => {
    const spring = springFromResponse({response: 0.3, dampingRatio: 1});
    const ramp = solveSpringTowardRamp(spring, {
      from: 0,
      target: 100,
      slope: 50,
    });
    expect(ramp.lag).toBeCloseTo(
      (spring.damping * 50) / spring.stiffness,
      12,
    );
    // t=2s 后速度趋于 slope。
    expect(ramp.velocity(2)).toBeCloseTo(50, 1);
    expect(ramp.value(2)).toBeCloseTo(100 + 50 * 2 - ramp.lag, 1);
  });
});

describe('springFromUIKitDampingDuration', () => {
  it('ζ=1 时 spring 的 duration 与传入 duration 一致', () => {
    const spring = springFromUIKitDampingDuration({
      duration: 0.5,
      dampingRatio: 1,
    });
    expect(dampingRatioOf(spring)).toBeCloseTo(1, 6);
    // 表里 ζ=1 → c = 9.2334 → ω₀ = c/duration；settling ≈ duration 量级。
    expect(settlingDuration(spring)).toBeGreaterThan(0.2);
    expect(settlingDuration(spring)).toBeLessThan(1);
  });

  it('阻尼比在 (0,1] 夹取', () => {
    const spring = springFromUIKitDampingDuration({
      duration: 0.4,
      dampingRatio: 2,
    });
    expect(dampingRatioOf(spring)).toBeCloseTo(1, 9);
  });
});
