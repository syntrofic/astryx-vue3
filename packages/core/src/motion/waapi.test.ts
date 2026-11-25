// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file waapi.test.ts
 * @input motion/waapi.ts（合成器关键帧烘焙）
 * @output 网格/二分细化在容差内、关键帧数上限、线性曲线的采样数、通道映射、
 *   无 Web Animations 环境的能力判定
 */

import {describe, expect, it} from 'vitest';
import {
  bakeSamples,
  CHANNEL_OF,
  CHANNEL_PROPERTIES,
  SAMPLE_TOLERANCE,
  supportsWebAnimations,
} from './waapi';

describe('supportsWebAnimations', () => {
  it('jsdom 无 KeyframeEffect 时为 false', () => {
    expect(supportsWebAnimations(document.createElement('div'))).toBe(false);
    expect(supportsWebAnimations(null)).toBe(false);
  });
});

describe('通道映射', () => {
  it('x/y → translate，rotate/scale/opacity 各自通道', () => {
    expect(CHANNEL_OF.x).toBe('translate');
    expect(CHANNEL_OF.y).toBe('translate');
    expect(CHANNEL_OF.rotate).toBe('rotate');
    expect(CHANNEL_OF.scaleX).toBe('scale');
    expect(CHANNEL_OF.opacity).toBe('opacity');
    expect(CHANNEL_PROPERTIES.translate).toEqual(['x', 'y']);
    expect(SAMPLE_TOLERANCE.x).toBe(0.25);
    expect(SAMPLE_TOLERANCE.opacity).toBe(0.004);
  });
});

describe('bakeSamples', () => {
  it('线性曲线只需网格采样（误差为 0）', () => {
    const samples = bakeSamples(
      300,
      t => [t / 3, 100 - t / 3],
      [0.25, 0.25],
    );
    // 30Hz 网格：300ms → 9 段 → 10 个关键帧。
    expect(samples.length).toBe(10);
    expect(samples[0]).toEqual({offset: 0, values: [0, 100]});
    expect(samples[samples.length - 1]?.offset).toBe(1);
    expect(samples[samples.length - 1]?.values).toEqual([100, 0]);
  });

  it('曲线在容差内被细化，关键帧线性插值可还原', () => {
    const spring = (t: number) => {
      // 快出慢收：前 1/3 走 80%，其余慢慢靠近 100。
      const p = Math.min(1, t / 300);
      return [100 * (1 - Math.exp(-8 * p))];
    };
    const samples = bakeSamples(300, spring, [0.1]);
    expect(samples.length).toBeGreaterThan(10);
    // 任意中点误差都在容差内。
    for (let i = 0; i < samples.length - 1; i++) {
      const a = samples[i]!;
      const b = samples[i + 1]!;
      const midOffset = (a.offset + b.offset) / 2;
      const linear = ((a.values[0] as number) + (b.values[0] as number)) / 2;
      const actual = spring(midOffset * 300)[0] as number;
      expect(Math.abs(actual - linear)).toBeLessThanOrEqual(0.1 + 1e-9);
    }
  });

  it('关键帧 offset 单调递增且首尾为 0/1', () => {
    const samples = bakeSamples(
      500,
      t => [Math.sin((t / 500) * Math.PI) * 50],
      [0.01],
    );
    expect(samples[0]?.offset).toBe(0);
    expect(samples[samples.length - 1]?.offset).toBe(1);
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i]!.offset).toBeGreaterThan(samples[i - 1]!.offset);
    }
  });

  it('时长 0 返回端点对', () => {
    const samples = bakeSamples(0, () => [5], [0.1]);
    expect(samples.length).toBe(2);
    expect(samples[0]?.values).toEqual([5]);
  });
});
