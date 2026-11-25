// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/layerKeyboardClearance.ts

/**
 * @file layerKeyboardClearance.ts
 * @input 层的盒子、布局视口高度、键盘遮挡
 * @output LAYER_KEYBOARD_CLEARANCE_PX / LAYER_ANCHORED_ATTRIBUTE / keyboardClearanceCap
 * @position Layer runtime 的软键盘 cap 数值：不含 DOM、不含框架。浏览器证明与
 *   Vue composable 可单独 import。
 */

/**
 * 被 cap 的层在软键盘上方结束的距离，CSS px。等于 UIKit 给被键盘覆盖的
 * popover 保留的 clearance。
 *
 * @source measured: UIKit lab, iOS 26.2 simulator, iPhone 17 Pro（见官方注释）。
 */
export const LAYER_KEYBOARD_CLEARANCE_PX = 10;

/**
 * useLayer 渲染在 anchor 定位层上的属性。cap 从已提交的元素上读它，而不是读
 * 某次渲染写入的值；只有 anchor 定位的层会被 cap。
 */
export const LAYER_ANCHORED_ATTRIBUTE = 'data-layer-anchored';

/**
 * 让层在键盘（遮住布局视口底部 `inset` px）上方 `LAYER_KEYBOARD_CLEARANCE_PX`
 * 处结束的 block size；层在自身尺寸下已不被遮挡时返回 null。
 */
export function keyboardClearanceCap(
  box: {top: number; bottom: number},
  viewportHeight: number,
  inset: number,
): number | null {
  if (inset <= 0) {
    return null;
  }
  const limit = viewportHeight - inset - LAYER_KEYBOARD_CLEARANCE_PX;
  if (box.bottom <= limit) {
    return null;
  }
  return Math.max(0, limit - box.top);
}
