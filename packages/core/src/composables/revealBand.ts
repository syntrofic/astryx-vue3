// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/keyboard/revealBand.ts

/**
 * @file revealBand.ts
 * @input 一个盒子的 top / bottom 与一个安全带的 safeTop / safeBottom，CSS px
 * @output distanceIntoBand：把盒子带回安全带内所需的滚动距离
 * @position 键盘模块内部；输入框 reveal 与 Tall BottomSheet 的 reveal 共用。
 */

/**
 * 让 `top`–`bottom` 的盒子落进 `safeTop`–`safeBottom` 的安全带，内容需要滚动的
 * 距离，CSS px。正数向上滚、负数向下滚；盒子已在内或安全带为空时为 0。比安全带
 * 还高的盒子保留其 bottom 边在内。
 *
 * @example
 * ```ts
 * const distance = distanceIntoBand(rect.top, rect.bottom, 0, keyboardTop - 17);
 * ```
 */
export function distanceIntoBand(
  top: number,
  bottom: number,
  safeTop: number,
  safeBottom: number,
): number {
  if (safeBottom <= safeTop) {
    return 0;
  }
  if (bottom > safeBottom) {
    return bottom - safeBottom;
  }
  if (top < safeTop) {
    return top - safeTop;
  }
  return 0;
}
