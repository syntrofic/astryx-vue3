// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/popover.ts（71 行，数值逐字）

/**
 * @file uikit/popover.ts
 * @input 无
 * @output `popover`：popover 从源点长出/缩回时的形状与两者时长
 * @position UIKit 常量表的 popover 域（motion/uikit）；内部常量，不是 motion role。
 *
 * 数值来自 iOS 26.2 模拟器（UIPopoverPresentationController 关闭 adaptation）。
 * 长度单位 pt（= CSS px）。
 */

export const popover = {
  /** popover 从源点长出/缩回的均匀缩放（源点为其与源相接处）。 */
  collapsedScale: 0.01,
  /** 开始生长、缩回结束时离源的长度（下方 popover 即高度）；盒子与 scale 一起长。 */
  collapsedLengthPx: 100,
  /** 生长到结束时长的参考（CA spring duration 0.4937s 的 98% 在 206ms）。 */
  growMs: 206,
  /** 缩小到结束时长的参考（dismiss spring 0.51566s 的 98% 在 249ms）。 */
  shrinkMs: 249,
} as const;
