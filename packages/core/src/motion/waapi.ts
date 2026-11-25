// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/animator.ts 的「合成器关键帧」路径（子集）

/**
 * @file waapi.ts
 * @input 一段闭式曲线（每个时刻的通道值）与每通道的采样容差
 * @output `supportsWebAnimations`、`bakeSamples`（把曲线烘焙成线性关键帧）、
 *   `CHANNEL_OF` / `Channel`（属性的合成器通道）
 * @position animator 的播放层：浏览器有 Web Animations 时，曲线烘焙成关键帧交给
 *   合成器；没有时 animator 退回 rAF 逐帧写内联样式。
 *
 * 与官方一致的采样策略（官方 animator.ts 的 SAMPLE_TOLERANCE / SAMPLE_GRID_MS）：
 * 关键帧先落在 30Hz 网格上，二分细化到线性插值误差低于每通道容差（整数像素的
 * 四分之一、0.05°、尺寸的 0.0005、8 位 alpha 的一步），最多 1200 帧。线性段
 * 直接映射到 Core Animation 关键帧动画，因此 iOS 上也能进合成器。
 */

import type {MotionProperty} from './animator';

/** 合成器的通道：translate / rotate / scale / opacity。 */
export type Channel = 'translate' | 'rotate' | 'scale' | 'opacity';

/** 属性到通道。 */
export const CHANNEL_OF: Readonly<Record<MotionProperty, Channel>> = {
  x: 'translate',
  y: 'translate',
  rotate: 'rotate',
  scaleX: 'scale',
  scaleY: 'scale',
  opacity: 'opacity',
};

/** 通道包含的属性。 */
export const CHANNEL_PROPERTIES: Readonly<Record<Channel, MotionProperty[]>> = {
  translate: ['x', 'y'],
  rotate: ['rotate'],
  scale: ['scaleX', 'scaleY'],
  opacity: ['opacity'],
};

/** 每通道的采样容差（与官方 animator.ts 的 SAMPLE_TOLERANCE 一致）。 */
export const SAMPLE_TOLERANCE: Readonly<Record<MotionProperty, number>> = {
  x: 0.25,
  y: 0.25,
  rotate: 0.05,
  scaleX: 0.0005,
  scaleY: 0.0005,
  opacity: 0.004,
};

/** 关键帧从该网格开始（ms），再按需二分。 */
const SAMPLE_GRID_MS = 1000 / 30;
/** 一条曲线最多这么多关键帧。 */
const MAX_KEYFRAMES = 1200;

/** 浏览器是否支持 Web Animations（`Element.animate` + `KeyframeEffect`）。 */
export function supportsWebAnimations(
  element?: Element | null,
): element is HTMLElement {
  const scope = element?.ownerDocument.defaultView ?? globalThis;
  if (typeof scope.Element === 'undefined' || typeof scope.KeyframeEffect === 'undefined') return false;
  return typeof (element ?? scope.Element.prototype).animate === 'function';
}

/** 一个烘焙点：时间占整段的比例（0..1）与各分量值。 */
export interface SamplePoint {
  readonly offset: number;
  readonly values: ReadonlyArray<number>;
}

/**
 * 把 `sampleAt(t ms)` 的多分量曲线烘焙成线性关键帧：30Hz 网格起步，二分细化
 * 直到每个分量的线性插值误差都在对应容差内。`durationMs` 为 0 时只返回终点。
 */
export function bakeSamples(
  durationMs: number,
  sampleAt: (tMs: number) => ReadonlyArray<number>,
  tolerances: ReadonlyArray<number>,
): SamplePoint[] {
  const duration = Math.max(0, durationMs);
  if (duration === 0) {
    return [{offset: 0, values: sampleAt(0)}, {offset: 0, values: sampleAt(0)}];
  }
  const grid = Math.max(1, Math.ceil(duration / SAMPLE_GRID_MS));
  const times: number[] = [];
  for (let i = 0; i <= grid; i++) {
    times.push((i / grid) * duration);
  }
  const samples = times.map(t => sampleAt(t));
  const feasible = (index: number): boolean => {
    const a = samples[index] as ReadonlyArray<number>;
    const b = samples[index + 1] as ReadonlyArray<number>;
    const mid = sampleAt(((times[index] as number) + (times[index + 1] as number)) / 2);
    for (let c = 0; c < tolerances.length; c++) {
      const tolerance = tolerances[c] as number;
      const linear = ((a[c] as number) + (b[c] as number)) / 2;
      if (Math.abs((mid[c] as number) - linear) > tolerance) {
        return false;
      }
    }
    return true;
  };
  // 二分细化：对每个网格段反复插入中点，直到误差达标或到上限。
  for (let index = 0; index < times.length - 1; ) {
    if (times.length >= MAX_KEYFRAMES || feasible(index)) {
      index += 1;
      continue;
    }
    const mid = ((times[index] as number) + (times[index + 1] as number)) / 2;
    times.splice(index + 1, 0, mid);
    samples.splice(index + 1, 0, sampleAt(mid));
  }
  return times.map((time, index) => ({
    offset: time / duration,
    values: samples[index] as ReadonlyArray<number>,
  }));
}
