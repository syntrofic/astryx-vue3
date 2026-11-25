// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/slider.ts（105 行，数值逐字）

/**
 * @file uikit/slider.ts
 * @input springs 表的 `SLIDER_RELEASE_SPRING`
 * @output `slider`：UISlider 的触摸目标、跟手规则、释放 coast、lift、drop 与端点触觉
 * @position UIKit 常量表的 slider 域（motion/uikit）；长度 pt（= CSS px）。
 */

import {SLIDER_RELEASE_SPRING} from './springs';

export const slider = {
  /** 拇指触摸目标（以拇指为中心的方形，pt）。 */
  thumbHitTarget: 48,
  /** 沿轨道每单位手指位移的值范围：每轨道长度一个完整范围。 */
  trackingGain: 1,
  /** 松手后的 coast：拇指与值从松手处弹到投影目标（临界阻尼，不超调）。 */
  releaseSpring: SLIDER_RELEASE_SPRING,
  /** coast 动量投影的每毫秒衰减率（不是 UIScrollView 的 0.998）。 */
  releaseProjectionRate: 0.996,
  /** coast 走投影距离的比例（0.4）。 */
  releaseProjectionShare: 0.4,
  /** 手指下拇指的放大倍数（37×24 → 57.35×37.2 pt）。 */
  liftScale: 1.55,
  /** lift：手指落下时拇指放大。 */
  liftSpring: {response: 0.215, dampingRatio: 0.6},
  /** drop：手指抬起时缩回静止尺寸（与 coast 同时进行）。 */
  dropSpring: {response: 0.5, dampingRatio: 0.7},
  /** 每次到达端点时的反馈（进入一次一次），UIKit 播 "Micro Tap Medium"。 */
  endHaptic: 'impactMedium',
} as const;
