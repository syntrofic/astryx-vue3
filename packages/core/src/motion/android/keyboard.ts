// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/android/keyboard.ts（96 行）

/**
 * @file android/keyboard.ts
 * @input 无
 * @output `keyboard`：Android（Chrome + Gboard）软键盘的 slide 时长与曲线，
 *   以及它们相对 Chrome 上报与 blur 的起始偏移
 * @position Android 常量表的 keyboard 域，由 `keyboardModel.ts` 读取
 *
 * 数值来自 Android 15 模拟器 + Chromium 158 + Gboard 的逐帧录屏。键盘自己的
 * motion，不是 motion role：系统按它们移动键盘，页面用别的曲线就会与键盘脱节。
 * 完整 `@source` 见官方源文件。
 */

export const keyboard = {
  /** Gboard 滑上的时长，ms（首帧到静止顶边）。 */
  showMs: 267,
  /** Gboard 滑上的曲线（cubic-bezier 控制点）：快出、长缓。 */
  showCurve: [0.1, 0, 0, 1] as const,
  /** Gboard 开始滑上后多久 Chrome 的上报触发，ms（上报回拨量）。 */
  showReportLagMs: 25,
  /** Gboard 滑下的时长，ms。 */
  hideMs: 167,
  /** Gboard 滑下的曲线：第一帧慢、随后快。 */
  hideCurve: [0.3, 0.1, 0.2, 0.9] as const,
  /** 聚焦控件 blur 后多久 Gboard 开始滑下，ms。 */
  hideAfterBlurMs: 16,
  /** Gboard 开始滑下后多久 Chrome 的上报触发，ms。 */
  hideReportLagMs: 33,
} as const;
