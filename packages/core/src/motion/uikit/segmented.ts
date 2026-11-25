// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/segmented.ts（99 行，数值逐字）

/**
 * @file uikit/segmented.ts
 * @input 无
 * @output `segmentedControl`（UISegmentedControl 的选中滑线 spring、拖拽过冲、
 *   lift）与 `registerSegmentedTable`（两个 spring 成为内部 motion role）
 * @position UIKit 常量表的 segmented 域（motion/uikit）；SegmentedControl 的
 *   触摸表现读取。
 */

import {registerMotionTable} from '../roles';

export const segmentedControl = {
  /** 选中指示器从旧段滑到新段的 spring（response 0.40s、ζ 0.85）。 */
  selectionSpring: {response: 0.4, dampingRatio: 0.85},
  /** 拖拽手指越过首/末段中心后镜片还能跟多远（pt）。 */
  dragOvershoot: 11,
  /** 手指按住选中段时镜片放大的量（宽、高，pt）。 */
  liftGrowth: [24, 16] as const,
  /** 镜片放大/回弹的 spring（临界阻尼，约 0.27s 到 99%）。 */
  lift: {response: 0.25, dampingRatio: 1},
} as const;

/** 注册 `selectionSpring` / `lift` 为内部 motion role（幂等）。 */
export function registerSegmentedTable(): void {
  registerMotionTable('segmented', segmentedControl, {
    roles: ['selectionSpring', 'lift'],
  });
}
