// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/privateAttributes/reducedMotion.stylex.ts

/**
 * @file reducedMotion.ts（主题标记读取）
 * @input 主题是否对所有人降低动效
 * @output `themeReducesMotion(element)` 与标记属性名
 * @position motion 内核读取「主题为所有人降低动效」的标记；与官方
 *   `privateAttributes/reducedMotion.stylex.ts` 同语义（属性名一致）。
 *
 * 官方主题模块在 `reducedMotion` 解析为 `'always'` 时给主题根（root theme 还给
 * `<html>`）写 `data-astryx-reduced-motion`；animator、reducedMotionFade 与布局
 * glide 把它当作读者的 Reduce Motion 设置。
 */

/** 主题为自己降低动效时写在根上的私有属性。 */
export const REDUCED_MOTION_ATTRIBUTE = 'data-astryx-reduced-motion';

/** `element` 所在主题是否对所有人降低动效（自身或祖先带标记，root theme 在 `<html>`）。 */
export function themeReducesMotion(
  element: Element | null | undefined,
): boolean {
  return element?.closest?.(`[${REDUCED_MOTION_ATTRIBUTE}]`) != null;
}
