// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/paging.ts（196 行，数值逐字）

/**
 * @file uikit/paging.ts
 * @input 无
 * @output `paging`（分页 UIScrollView 的积分器/释放策略/catch/动画滚动）与
 *   `registerPagingTable`（自身注册，幂等）
 * @position UIKit 常量表的 paging 域（motion/uikit）；`motion/paging.ts` 读取。
 *
 * 数值来自 iOS 26.2 模拟器实测；完整 `@source` 见官方源文件。
 */

import {registerMotionTable} from '../roles';

export const paging = {
  integrator: {
    /** 每 1ms 步长、每点距目标页添加的速度（pt/step²）。 */
    springPull: 0.000284858,
    /** 每步保留的速度比例（`_pagingFriction` = `_defaultPagingFriction`）。 */
    friction: 0.970815,
    /** 每秒积分步数：60Hz floor(16.67ms)=16、120Hz=8 → 960。 */
    stepsPerSecond: 960,
    /** 剩余距离小于此值且速度小于 `restSpeed` 时精确落到页上。 */
    restDistance: 0.5,
    /** 可结束 settle 的每步速度阈值（pt/step）。 */
    restSpeed: 0.05,
  },
  release: {
    /** 松手慢于此速度时吸附到内容位置最近的页：过半页则下一页。 */
    commitFraction: 0.5,
    /** 松手至少这么快（pt/s）时按速度方向翻页（阈值，不是投影）。 */
    advanceSpeed: 300,
    /** 低于此速度（pt/s）的 settle 速度归零。 */
    velocityFloor: 225,
    /** 一次释放最多可翻的页数（从按下页起算）。 */
    maxPagesFromStart: 1,
  },
  /** 落在 settle 中的分页上的手指不会立刻停住：再跑这么久后内容跟手。 */
  catchStopMs: 85,
  /** sheet 内水平分页只接受 atan(1/2) 内的拖拽（26.6°）。 */
  panAxisRatio: 2,
  /** 垂直滚动视图内：|dx| ≥ 该比例 × |dy| 时由 pager 接管。 */
  nestedPanAxisRatio: 1,
  animatedScroll: {
    /** `setContentOffset(_:animated:)` 的时长，ms（一页与五页相同）。 */
    durationMs: 300,
    /** 其曲线：正弦 ease-in-out 的三次贝塞尔近似。 */
    curve: [0.364212, 0, 0.635788, 1] as const,
  },
  /** 越界时按 scroll.rubberBand 跟手，d = 页宽。 */
  rubberBandDimension: 'pageWidth',
} as const;

/** 注册本表（无 role；自身注册，幂等）。 */
export function registerPagingTable(): void {
  registerMotionTable('paging', paging, {
    // 触摸仲裁，不是 motion。
    exclude: ['catchStopMs'],
  });
}

registerPagingTable();
