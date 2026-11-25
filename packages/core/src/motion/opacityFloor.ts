// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/opacityFloor.ts（18 行）与 frameBlock.ts（16 行）

/**
 * @file opacityFloor.ts
 * @input 无
 * @output `ENTRANCE_OPACITY_FLOOR`
 * @position 从透明淡入的入场用的 motion 常量（Web Animations）。
 *
 * Chromium 在动画开始时跳过恰为 0 的图层绘制；淡到可见后会重新光栅化，前几帧
 * 会显示无内容的图层。从该下限淡入的入场会绘制起始帧。该下限是一个 8 位通道
 * 一步的四分之一，不改变任何像素。
 */

/** 合成器入场淡入的最低 opacity。 */
export const ENTRANCE_OPACITY_FLOOR = 0.001;
