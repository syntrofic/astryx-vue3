// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/bezier.ts（逐函数等价）

/**
 * @file bezier.ts
 * @input 三次贝塞尔控制点 [x1, y1, x2, y2]（CSS `cubic-bezier()`）
 * @output `cubicBezier`、`BezierPoints`：x（时间进度）→ y（缓动进度）
 * @position motion 内核的纯数学层；无 DOM、无 Vue、SSR 安全
 *
 * 曲线从 (0,0) 到 (1,1)，两个控制点给定。牛顿法解 x，失败时二分回退，
 * 与浏览器引擎播放 CSS `cubic-bezier()` 的算法一致。
 */

export type BezierPoints = readonly [number, number, number, number];

/** `points` 定义的时序函数：时间进度 → 缓动进度。 */
export function cubicBezier([x1, y1, x2, y2]: BezierPoints): (
  x: number,
) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const solveT = (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const error = sampleX(t) - x;
      if (Math.abs(error) < 1e-7) {
        return t;
      }
      const slope = slopeX(t);
      if (Math.abs(slope) < 1e-6) {
        break;
      }
      t -= error / slope;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 60; i++) {
      const value = sampleX(t);
      if (Math.abs(value - x) < 1e-7) {
        break;
      }
      if (value < x) {
        lo = t;
      } else {
        hi = t;
      }
      t = (lo + hi) / 2;
    }
    return t;
  };
  return x => (x <= 0 ? 0 : x >= 1 ? 1 : sampleY(solveT(x)));
}
