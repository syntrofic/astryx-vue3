// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file bezier.test.ts
 * @input motion/bezier.ts 移植
 * @output 三次贝塞尔时序函数的端点、linear 恒等、关键字曲线与单调性
 */

import {describe, expect, it} from 'vitest';
import {cubicBezier} from './bezier';

describe('cubicBezier', () => {
  it('端点为 0 / 1，区间外夹取', () => {
    const ease = cubicBezier([0.42, 0, 0.58, 1]);
    expect(ease(-1)).toBe(0);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(2)).toBe(1);
  });

  it('linear 控制点是恒等函数', () => {
    const linear = cubicBezier([0, 0, 1, 1]);
    for (const x of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      expect(linear(x)).toBeCloseTo(x, 6);
    }
  });

  it('ease-in-out 关于中点对称且 0.5 → 0.5', () => {
    const ease = cubicBezier([0.42, 0, 0.58, 1]);
    expect(ease(0.5)).toBeCloseTo(0.5, 6);
    for (const x of [0.1, 0.25, 0.4]) {
      expect(ease(x) + ease(1 - x)).toBeCloseTo(1, 5);
    }
  });

  it('ease-out 前段快于线性、后段慢于线性', () => {
    const ease = cubicBezier([0, 0, 0.58, 1]);
    expect(ease(0.25)).toBeGreaterThan(0.25);
    expect(ease(0.75)).toBeLessThan(1);
  });

  it('单调不减', () => {
    const ease = cubicBezier([0.24, 1, 0.4, 1]);
    let previous = -Infinity;
    for (let i = 0; i <= 100; i++) {
      const value = ease(i / 100);
      expect(value).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = value;
    }
  });

  it('Gboard 的两条实测曲线在端点处仍收敛', () => {
    const show = cubicBezier([0.1, 0, 0, 1]);
    const hide = cubicBezier([0.3, 0.1, 0.2, 0.9]);
    expect(show(0)).toBe(0);
    expect(show(1)).toBe(1);
    expect(hide(0)).toBe(0);
    expect(hide(1)).toBe(1);
  });
});
