// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file reducedMotionPlan.test.ts
 * @input motion/reducedMotionPlan.ts（官方 planner 的逐函数移植）
 * @output 纯规划：不淡化全部立即、进入/退场/位移-only 的三条淡化路径、
 *   借用样式表 opacity、等待落位/等待 dip 的 joins
 */

import {describe, expect, it} from 'vitest';
import {
  TRAVEL_PROPERTIES,
  planReducedMotion,
  type ReducedMotionView,
} from './reducedMotionPlan';
import type {MotionProperty} from './animator';

function view(overrides: Partial<ReducedMotionView> = {}): ReducedMotionView {
  const values: Partial<Record<MotionProperty, number>> = {
    x: 0,
    y: 0,
    rotate: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
  };
  return {
    valueAt: (property, _time) => values[property] ?? 0,
    opacityHeading: () => 1,
    ownOpacity: () => 1,
    writesOwnOpacity: () => false,
    borrowedOpacity: null,
    hasOpacityCurve: false,
    restingOpacity: 1,
    hasPendingLanding: false,
    hasWaitingDip: false,
    ...overrides,
  };
}

describe('TRAVEL_PROPERTIES', () => {
  it('位移属性集合与官方一致', () => {
    expect(TRAVEL_PROPERTIES).toEqual(['x', 'y', 'rotate', 'scaleX', 'scaleY']);
  });
});

describe('planReducedMotion', () => {
  it('不淡化：全部立即落位', () => {
    const plan = planReducedMotion(
      view(),
      0,
      {x: 10, y: 20},
      ['x', 'y'],
      false,
    );
    expect(plan.atOnce).toEqual(['x', 'y']);
    expect(plan.opacityFade).toBeNull();
    expect(plan.landing).toBeNull();
  });

  it('命名 opacity 的进入：位移立即落位，opacity 0 → 目标淡入', () => {
    const plan = planReducedMotion(
      view({valueAt: (property, _time) => (property === 'opacity' ? 0 : 0)}),
      0,
      {x: 10, opacity: 1},
      ['x', 'opacity'],
      true,
    );
    expect(plan.atOnce).toEqual(['x']);
    expect(plan.opacityFade).toEqual([
      {at: 0, value: 0},
      {at: 200, value: 1},
    ]);
    expect(plan.landing).toBeNull();
  });

  it('命名 opacity 的退场：先淡出，200ms 后落位', () => {
    const plan = planReducedMotion(
      view(),
      0,
      {x: 10, opacity: 0},
      ['x', 'opacity'],
      true,
    );
    expect(plan.opacityFade).toEqual([
      {at: 0, value: 1},
      {at: 200, value: 0},
    ]);
    expect(plan.landing?.at).toBe(200);
    expect(plan.landing?.values.get('x')).toBe(10);
    expect(plan.landing?.fadeIn).toBeNull();
  });

  it('只移动：dip（淡出 100ms → 落位 → 淡回）', () => {
    const plan = planReducedMotion(view(), 0, {x: 10}, ['x'], true);
    expect(plan.opacityFade).toEqual([
      {at: 0, value: 1},
      {at: 100, value: 0},
    ]);
    expect(plan.landing?.at).toBe(100);
    // 元素自身 opacity 为 1、无调用拥有 opacity：借用 1（视觉等价，但按官方
    // 语义记为 borrowed，dip 结束后归还样式表）。
    expect(plan.landing?.fadeIn).toEqual({
      to: 1,
      ms: 100,
      isBorrowed: true,
    });
    expect(plan.borrowed).toBe(1);
  });

  it('借用样式表 opacity：dip 从它淡出并回到它', () => {
    const plan = planReducedMotion(
      view({ownOpacity: () => 0.6}),
      0,
      {x: 10},
      ['x'],
      true,
    );
    expect(plan.borrowed).toBe(0.6);
    expect(plan.opacityFade?.[0]?.value).toBe(0.6);
    expect(plan.landing?.fadeIn?.to).toBe(0.6);
    expect(plan.landing?.fadeIn?.isBorrowed).toBe(true);
  });

  it('role=entrance 不命名 opacity：从 0 淡到元素自身 opacity', () => {
    const plan = planReducedMotion(
      view({ownOpacity: () => 0.8}),
      0,
      {y: 20},
      ['y'],
      true,
      'entrance',
    );
    expect(plan.atOnce).toEqual(['y']);
    expect(plan.opacityFade).toEqual([
      {at: 0, value: 0},
      {at: 200, value: 0.8},
    ]);
    expect(plan.borrowed).toBe(0.8);
  });

  it('role=exit 不命名 opacity：淡出到 0，落位后恢复', () => {
    const plan = planReducedMotion(
      view({ownOpacity: () => 0.8}),
      0,
      {y: 20},
      ['y'],
      true,
      'exit',
    );
    expect(plan.opacityFade).toEqual([
      {at: 0, value: 0.8},
      {at: 200, value: 0},
    ]);
    expect(plan.landing?.restore).toBe(0.8);
    expect(plan.landing?.restoreIsBorrowed).toBe(true);
  });

  it('等待中的 dip：命名它返回的 opacity 且无位移的调用 joins', () => {
    const plan = planReducedMotion(
      view({hasWaitingDip: true, opacityHeading: () => 1}),
      0,
      {opacity: 1},
      ['opacity'],
      true,
    );
    expect(plan.joins).toBe(true);
    expect(plan.opacityFade).toBeNull();
  });

  it('等待落位的位移让进入改走 dip', () => {
    const plan = planReducedMotion(
      view({hasPendingLanding: true}),
      0,
      {y: 10, opacity: 1},
      ['y', 'opacity'],
      true,
      'entrance',
    );
    expect(plan.landing?.at).toBe(100);
    expect(plan.opacityFade).toEqual([
      {at: 0, value: 1},
      {at: 100, value: 0},
    ]);
  });
});
