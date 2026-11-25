// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file math.test.ts
 * @input 官方 motion 纯数学模块的移植（projection/decay/rubberBand/paging/
 *   resolveSnapPoint/progress/coast）
 * @output 闭式/积分结果的独立校验：投影与 coast 静止点一致、橡皮筋互逆、
 *   paging 落点、释放策略、进度映射与 companion 曲线、coast 的边弹簧
 */

import {describe, expect, it} from 'vitest';
import {coast} from './coast';
import {decayRestDistance, solveDecay} from './decay';
import {solveAnimatedPageScroll, solvePaging, pagingSettleVelocity} from './paging';
import {progressCurve, mapProgress, mapRange, presentedProgressVelocity} from './progress';
import {project, projectDistance, selectSnapPoint} from './projection';
import {resolveSnapPoint} from './resolveSnapPoint';
import {
  rubberBand,
  rubberBandClamp,
  rubberBandInverse,
  rubberBandSlope,
  rubberBandUnclamp,
} from './rubberBand';
import {scroll} from './uikit/scroll';

describe('projection（WWDC18）', () => {
  it('projectDistance 与 UIScrollView 减速率一致', () => {
    // 2000 px/s 在 normal 0.998 下 998 px（(2000/1000)·0.998/0.002）。
    expect(projectDistance(2000)).toBeCloseTo(998, 6);
    expect(project(320, 900)).toBeCloseTo(320 + 449.1, 6);
  });

  it('非法减速率抛 RangeError', () => {
    expect(() => projectDistance(1, 0)).toThrow(RangeError);
    expect(() => projectDistance(1, 1)).toThrow(RangeError);
  });

  it('selectSnapPoint 取投影最近点，平手去运动方向', () => {
    expect(
      selectSnapPoint([0, 300, 600], {position: 320, velocity: 900}).value,
    ).toBe(600);
    // 平手：位置正好在两中间，速度为 0 → 取前一个。
    expect(selectSnapPoint([0, 300], {position: 150, velocity: 0}).index).toBe(0);
    // maxSteps 限制。
    expect(
      selectSnapPoint([0, 300, 600, 900], {
        position: 0,
        velocity: 5000,
        fromIndex: 0,
        maxSteps: 1,
      }).index,
    ).toBe(1);
  });
});

describe('decay（UIScrollView 动量 coast）', () => {
  it('静止点与 WWDC18 投影一致（误差 0.1%）', () => {
    const curve = solveDecay({from: 0, velocity: 2000});
    // 连续形式比几何级数投影长 0.1%（官方 README 同述）。
    expect(Math.abs(curve.rest / projectDistance(2000) - 1)).toBeLessThan(0.002);
    expect(decayRestDistance(2000)).toBeCloseTo(curve.rest, 9);
  });

  it('值是速度的积分、速度单调衰减', () => {
    const curve = solveDecay({from: 10, velocity: -1500});
    expect(curve.value(0)).toBe(10);
    expect(curve.velocity(0)).toBe(-1500);
    let previous = Math.abs(curve.velocity(0));
    for (const t of [0.01, 0.05, 0.1, 0.3]) {
      const speed = Math.abs(curve.velocity(t));
      expect(speed).toBeLessThan(previous);
      previous = speed;
    }
  });

  it('timeToReach / timeToSpeed / settleTime 语义', () => {
    const curve = solveDecay({from: 0, velocity: 1000});
    const reach = curve.timeToReach(100);
    expect(reach).not.toBeNull();
    expect(curve.value(reach as number)).toBeCloseTo(100, 6);
    expect(curve.timeToReach(-1)).toBeNull();
    expect(curve.timeToReach(curve.rest)).toBeNull();
    expect(curve.timeToSpeed(1000)).toBe(0);
    const settle = curve.settleTime(1);
    expect(Math.abs(curve.rest - curve.value(settle))).toBeLessThan(1.1);
  });
});

describe('rubberBand（UIScrollView 阻力）', () => {
  it('边缘斜率为系数，趋近但不达到 dimension', () => {
    expect(rubberBandSlope(0, 400)).toBeCloseTo(
      scroll.rubberBand.coefficient,
      9,
    );
    expect(rubberBand(10000, 400)).toBeLessThan(400);
    expect(rubberBand(100, 400)).toBeCloseTo(
      (1 - 1 / ((100 * 0.55) / 400 + 1)) * 400,
      9,
    );
  });

  it('正负号保持，逆函数互逆', () => {
    for (const overflow of [-237, -20, 20, 237]) {
      const displayed = rubberBand(overflow, 874);
      expect(rubberBandInverse(displayed, 874)).toBeCloseTo(overflow, 6);
    }
    expect(rubberBandInverse(874, 874)).toBe(Infinity);
    expect(rubberBandInverse(-874, 874)).toBe(-Infinity);
  });

  it('clamp / unclamp 互逆，区间内不变', () => {
    expect(rubberBandClamp(150, 0, 300, 400)).toBe(150);
    const displayed = rubberBandClamp(-50, 0, 300, 400);
    expect(displayed).toBeLessThan(0);
    expect(rubberBandUnclamp(displayed, 0, 300, 400)).toBeCloseTo(-50, 6);
  });
});

describe('paging（UIKit 分页 settle）', () => {
  it('从静止落到页上，速度归零', () => {
    const curve = solvePaging({from: 100, velocity: 0, to: 402});
    expect(curve.at(curve.duration)).toBe(402);
    expect(curve.velocity(curve.duration)).toBe(0);
    expect(curve.duration).toBeGreaterThan(0.1);
    expect(curve.duration).toBeLessThan(1.5);
  });

  it('释放速度低于 velocityFloor 归零', () => {
    expect(pagingSettleVelocity(200)).toBe(0);
    expect(pagingSettleVelocity(-400)).toBe(-400);
  });

  it('tempo 拉伸时长而保持形状', () => {
    const normal = solvePaging({from: 0, velocity: 0, to: 402});
    const slow = solvePaging({from: 0, velocity: 0, to: 402, tempo: 2});
    expect(slow.duration).toBeGreaterThan(normal.duration * 1.5);
    expect(slow.at(slow.duration)).toBe(402);
  });

  it('animatedScroll 从静止是曲线本身，重定向保留速度', () => {
    const plain = solveAnimatedPageScroll({from: 0, to: 402});
    expect(plain.at(plain.duration)).toBeCloseTo(402, 6);
    expect(plain.duration).toBeCloseTo(0.3, 9);
    const retarget = solveAnimatedPageScroll({
      from: 100,
      to: 402,
      velocity: 600,
    });
    expect(retarget.velocity(0)).toBe(600);
    expect(retarget.at(retarget.duration)).toBeCloseTo(402, 6);
  });
});

describe('resolveSnapPoint（释放策略）', () => {
  const base = {
    points: [0, 300, 640],
    flickThreshold: 1008,
    tolerance: 1,
  };

  it('flick 至少前进一个点（即使投影更近当前点）', () => {
    expect(
      resolveSnapPoint({
        ...base,
        position: 300,
        velocity: 1200,
        projection: {seconds: 0.1, minSpeed: 250},
        start: 0,
      }).index,
    ).toBe(2);
  });

  it('慢释放按投影落点', () => {
    const result = resolveSnapPoint({
      ...base,
      position: 310,
      velocity: 100,
      projection: {seconds: 0.1, minSpeed: 250},
    });
    expect(result.index).toBe(1);
    expect(result.projected).toBeCloseTo(310, 6);
  });

  it('朝起点回拉取消', () => {
    expect(
      resolveSnapPoint({
        ...base,
        position: 400,
        velocity: -50,
        start: 300,
      }).index,
    ).toBe(1);
  });

  it('fromIndex + maxSteps 限制一次释放的页数', () => {
    expect(
      resolveSnapPoint({
        ...base,
        position: 0,
        velocity: 5000,
        fromIndex: 0,
        maxSteps: 1,
        flickPastProjection: true,
        projection: {seconds: 0.1},
      }).index,
    ).toBe(1);
  });
});

describe('progress（路径与 companion）', () => {
  it('progressCurve 从 0 到 1 并落定', () => {
    const curve = progressCurve({duration: 0.3, bounce: 0});
    expect(curve.at(0)).toBeCloseTo(0, 6);
    expect(curve.at(curve.duration)).toBe(1);
    expect(curve.velocity(curve.duration)).toBe(0);
  });

  it('mapRange 两端精确、可反向、可夹取', () => {
    const map = mapRange([300, 0], [0, 1]);
    expect(map(300)).toBe(0);
    expect(map(0)).toBe(1);
    // 越过 input 起点（300）一侧被夹到 output 起点 0。
    expect(map(600)).toBe(0);
    expect(mapRange([0, 1], [0, 10], {clamp: false})(2)).toBe(20);
  });

  it('mapProgress 的速度按链式法则', () => {
    const driver = {
      duration: 0.2,
      at: (t: number) => t / 0.2,
      velocity: () => 5,
    };
    const mapped = mapProgress(driver, x => x * x);
    expect(mapped.at(0.1)).toBeCloseTo(0.25, 6);
    expect(mapped.velocity(0.1)).toBeCloseTo(2 * 0.5 * 5, 5);
  });

  it('presentedProgressVelocity 投影呈现速度', () => {
    const animator = {getVelocity: () => 2};
    const channels = [
      {property: 'x' as const, at: (p: number) => p * 100, weight: 1},
      {property: 'opacity' as const, at: (p: number) => p, weight: 100},
    ];
    const velocity = presentedProgressVelocity(animator, channels);
    // 两个通道加权后的切线都是 100，投影 = (200 + 20000) / (100² + 100²) = 1.01。
    expect(velocity).toBeCloseTo(1.01, 6);
  });
});

describe('coast（动量曲线）', () => {
  function fakeAnimator(values: Record<string, number>) {
    return {
      element: null,
      get: (property: 'x' | 'y') => values[property] ?? 0,
    } as unknown as Parameters<typeof coast>[0];
  }

  it('边界内为 coast，静止点是投影处', () => {
    const curves = coast(fakeAnimator({x: 0}), {x: 2000});
    const curve = curves.x;
    expect(curve).toBeDefined();
    expect(curve?.at(curve.duration)).toBeCloseTo(projectDistance(2000), -1);
    expect(curve?.isTransition).toBeUndefined();
  });

  it('越界释放直接弹回，标记 isTransition（Reduce Motion 政策）', () => {
    const curves = coast(fakeAnimator({y: -80}), {y: -1200}, {
      bounds: {y: {min: 0, max: 1000}},
    });
    const curve = curves.y;
    expect(curve?.isTransition).toBe(true);
    expect(curve?.at(curve.duration)).toBe(0);
  });

  it('冲到边界把速度交给边缘 spring，最终落在边上', () => {
    const curves = coast(fakeAnimator({x: 0}), {x: 5000}, {
      bounds: {x: {min: 0, max: 500}},
    });
    const curve = curves.x;
    expect(curve?.at(curve.duration)).toBe(500);
    expect(Math.abs((curve?.at(curve.duration / 2) as number) - 500)).toBeLessThan(
      50,
    );
  });

  it('零速度原地静止', () => {
    const curves = coast(fakeAnimator({x: 120}), {x: 0});
    expect(curves.x?.at(0)).toBe(120);
    expect(curves.x?.duration).toBe(0);
  });
});
