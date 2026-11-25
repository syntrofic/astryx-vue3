// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/picker.ts（119 行，数值逐字）

/**
 * @file uikit/picker.ts
 * @input 无
 * @output `picker`（UIPickerView 的行距/高度/橡皮筋/释放/吸附/点击旋转/选择 tick）与
 *   `registerPickerTable`（自身注册；`tapSpin.durationMs` 是 role）
 * @position UIKit 常量表的 picker 域（motion/uikit）；DateInput 的
 *   wheelPhysics/wheelStrip/PickerWheel 读取。
 */

import {registerMotionTable} from '../roles';

export const picker = {
  geometry: {
    /** 行距：每列的表里行位于 k × 32 pt。 */
    rowHeight: 32,
    /** picker 的高度（固有内容尺寸）。 */
    height: 216,
    /** 越过首/末行的橡皮筋 d（列 tableView 高 291pt）。 */
    rubberBandDimension: 291,
  },
  release: {
    /** coast 结束时的速度（pt/ms）。 */
    stopSpeed: 0.0089,
    /** 低于此释放速度（pt/ms）时行内释放不带速度，吸附而不是 coast。 */
    minimumSpeed: 0.25,
  },
  /** 无速度释放（或已在行上的 coast）每毫秒覆盖剩余距离的比例：e^(−0.011t)。 */
  snapRate: 0.011,
  tapSpin: {
    /** 点击一行时滚轮转到它的时长（setContentOffset animated，curves.move）。 */
    durationMs: 300,
  },
  selectionTick: {
    /** 每有一行的中心进入 band 中心就一次选择触觉，间隔不超过此值。 */
    minimumIntervalMs: 40,
  },
} as const;

/** 注册 `picker.tapSpin.durationMs` 为内部 motion role（幂等）。 */
export function registerPickerTable(): void {
  registerMotionTable('picker', picker, {roles: ['tapSpin.durationMs']});
}

registerPickerTable();
