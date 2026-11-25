// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/isRtlElement.ts + Carousel 内联的 reduced-motion 读取

/**
 * @file carouselDom.ts
 * @output isRtlElement（共享 `composables/gestures/domUtils` 的 re-export）/
 *   prefersReducedMotion / clamp
 * @position Carousel 目录内部 DOM 小工具（官方 `isRtlElement` + 内联的
 *   `matchMedia('(prefers-reduced-motion: reduce)')` 读取的最小投影）。
 *
 * W10 去重：`isRtlElement` 与 `composables/gestures/domUtils.ts` 的实现完全一致，
 * 改为 re-export；reduced-motion 判定复用共享 `composables/mediaQuery` 原语。
 *
 * SSR 安全：没有 DOM 时返回 false / 默认值。
 */

import {isRtlElement as sharedIsRtlElement} from '../../composables/gestures/domUtils';
import {matchesMediaQuery} from '../../composables/mediaQuery';

/** Whether `el` renders right-to-left, per its computed `direction`. */
export const isRtlElement = sharedIsRtlElement;

/** reduce-motion 媒体查询（官方在 scrollBy / scrollToIndex 内联读取的同一查询）。 */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** 官方在 scrollBy / scrollToIndex 里对内联读取 reduced-motion 的等价物。 */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && matchesMediaQuery(window, REDUCED_MOTION_QUERY);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
