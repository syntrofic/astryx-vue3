// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/privateAttributes/scheme.ts（主题 CSS 生成所需子集）

/**
 * @file privateAttributes.ts
 * @input 根 Theme 绘制所用的 scheme（Theme 强制 light/dark，或页面根自行声明）
 * @output `setRootScheme`（写到 `<html>`）与主题引擎用于构造颜色模式规则的选择器文本
 * @position 私有根 scheme 属性的唯一定义处。Theme.vue 写入；generateThemeRules 读取。
 *            不通过包入口导出。
 */

const ROOT_SCHEME = 'data-astryx-scheme';

/**
 * Marks `<html>` with the scheme the root Theme draws in, or removes the mark
 * when the reader's preference decides.
 */
export function setRootScheme(
  root: HTMLElement,
  scheme: 'light' | 'dark' | null,
): void {
  if (scheme === null) {
    root.removeAttribute(ROOT_SCHEME);
  } else {
    root.setAttribute(ROOT_SCHEME, scheme);
  }
}

/** Matches `<html>` while the root Theme names `scheme`. */
export function rootSchemeIs(scheme: 'light' | 'dark'): string {
  return `html[${ROOT_SCHEME}="${scheme}"]`;
}

/** Matches `<html>` while the root Theme names no scheme. */
export const ROOT_SCHEME_UNNAMED = `html:not([${ROOT_SCHEME}])`;

// -----------------------------------------------------------------------------
// 按压（press）私有属性 —— 主题 :active 规则需要
// 移植自 @astryxdesign/core@0.7.17 src/privateAttributes/press.ts
// -----------------------------------------------------------------------------

const PRESS_ON = '[data-astryx-press="on"]';
const PRESSABLE = '[data-astryx-pressable]';

/** Matches an element while the press controller believes a press on it. */
export const PRESS_BELIEVED_SELECTOR =
  `:is(${PRESS_ON}, ` +
  `${PRESS_ON} :where(:not(${PRESSABLE}, ${PRESS_ON} ${PRESSABLE} *)), ` +
  `:where(:not(${PRESSABLE})):has(${PRESS_ON}))`;

// -----------------------------------------------------------------------------
// 减动效（reduced motion）私有属性
// 移植自 @astryxdesign/core@0.7.17 src/privateAttributes/reducedMotion.stylex.ts
// -----------------------------------------------------------------------------

const REDUCED_MOTION = 'data-astryx-reduced-motion';

/** Spread on a theme's root when the theme reduces motion for everyone. */
export function reducedMotionMarkProps(
  isMarked: boolean,
): Readonly<Record<string, string>> {
  return isMarked ? {[REDUCED_MOTION]: ''} : {};
}

/**
 * Marks or unmarks `<html>` for the root theme, so a layer portaled outside
 * the theme's root reads the mark too.
 */
export function setRootReducedMotionMark(
  root: HTMLElement,
  isMarked: boolean,
): void {
  if (isMarked) {
    root.setAttribute(REDUCED_MOTION, '');
  } else {
    root.removeAttribute(REDUCED_MOTION);
  }
}

/**
 * Whether the theme `element` is in reduces motion for everyone: its root,
 * or `<html>` for the root theme, carries the mark.
 */
export function themeReducesMotion(
  element: Element | null | undefined,
): boolean {
  return element?.closest?.(`[${REDUCED_MOTION}]`) != null;
}
