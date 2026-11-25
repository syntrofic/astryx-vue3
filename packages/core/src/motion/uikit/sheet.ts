// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/sheet.ts（76 行，数值逐字）

/**
 * @file uikit/sheet.ts
 * @input 无
 * @output `sheet`：UISheetPresentationController 的释放常量（何时算 flick、
 *   距 detent 多近算在其上、投影多久、低于什么速度不投影）
 * @position UIKit 常量表的 sheet 域（motion/uikit）；其 spring 是
 *   `springs.sheetPresent/.sheetDismiss/.sheetDetent/.sheetReleaseFast/
 *   .sheetDismissSwipe`。速度单位 pt/s（= CSS px/s）。
 */

export const sheet = {
  release: {
    /** 释放速度（pt/s，任一方向）从该值起算 flick；同时切换 fast settle spring。 */
    fastSpeed: 1008,
    /** 投影时长（秒）：`offset + velocity × this`，关闭位置也算一个位置。 */
    projectionSeconds: 0.1,
    /** 低于此速度（pt/s）不投影：吸附到松手位置最近的位置。 */
    minProjectionSpeed: 250,
    /** flick 偏移距离某位置多近（pt）算在其上，于是再前进一个位置。 */
    detentTolerance: 1,
  },
} as const;
