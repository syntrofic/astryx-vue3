// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/progressBar.ts（102 行，数值逐字）

/**
 * @file uikit/progressBar.ts
 * @input 无
 * @output `progressBar`（UIProgressView 填充：整条轨道时长/曲线、最小长度、空
 *   填充 alpha；Reduce Motion 脉冲）与 `registerProgressBarTable`
 * @position ProgressBar 在 UIKit 常量表的行（motion/uikit）。长度 pt，时长 ms，
 *   alpha 0..1。
 */

import {registerMotionTable} from '../roles';

export const progressBar = {
  /** setProgress(animated:) 对整条轨道变化（0→1）跑这么久；小变化按时长比例。 */
  fillTrackMs: 1000,
  curves: {
    /** 该动画的曲线：linear；Reduce Motion 下也不变。 */
    fill: [0, 0, 1, 1] as const,
  },
  /** Reduce Motion 下不确定填充停下、原地脉冲 opacity，单程时长（忙循环，tempo 不缩放）。 */
  reducedMotionPulseMs: 2000,
  /** 脉冲最低 opacity。 */
  reducedMotionPulseFloor: 0.84,
  progressView: {
    /** `.default` 样式轨道高度；填充同高。 */
    heightPt: 4,
    /** 进度大于 0 时填充至少有这么多个轨道高（4pt 轨道 → 8pt）。 */
    minimumFillHeights: 2,
    /** 进度 0 时填充透明（alpha 0，但仍保持最小宽度）。 */
    emptyFillAlpha: 0,
  },
} as const;

/** 注册三个 role（自身注册，幂等）。 */
export function registerProgressBarTable(): void {
  registerMotionTable('progress', progressBar, {
    roles: ['fillTrackMs', 'curves.fill', 'reducedMotionPulseMs'],
  });
}
