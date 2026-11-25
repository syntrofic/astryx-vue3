// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/themeTempo.ts（逐函数等价）

/**
 * @file themeTempo.ts
 * @input 页面上的一个元素
 * @output `themeTempo(element)`：元素所在主题的 tempo
 * @position motion 内核；`resolveMotion.ts` 用它缩放 motion role。
 *
 * 设置了 `tempo` 的主题把（夹取后的）值写到私有自定义属性
 * `--_astryx-motion-tempo`，与它的 duration 令牌并列；未设 tempo 的嵌套主题继承它。
 * 读一次自定义属性不触发布局。无元素 / 无 document / 非正数时返回 1。
 */

/** 主题写入的属性（官方 theme/themeMotion.ts 的 MOTION_TEMPO_PROPERTY）。 */
export const TEMPO_PROPERTY = '--_astryx-motion-tempo';

/**
 * `element` 上播放 motion 的 tempo：主题或适配规则设置的值，否则 1。
 * 不在文档中、或值不是正数时为 1。
 */
export function themeTempo(element: Element | null | undefined): number {
  const view = element?.ownerDocument?.defaultView;
  if (element == null || view == null) {
    return 1;
  }
  const text = view
    .getComputedStyle(element)
    .getPropertyValue(TEMPO_PROPERTY)
    .trim();
  const tempo = text === '' ? Number.NaN : Number(text);
  return Number.isFinite(tempo) && tempo > 0 ? tempo : 1;
}
