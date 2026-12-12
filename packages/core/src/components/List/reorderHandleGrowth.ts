// Copyright (c) Meta Platforms, Inc. and affiliates.
import {centeredGrowth, MIN_TOUCH_TARGET, type HitInsets, type HitRect} from '../../composables/hitArea';

/** Keep the first and last handles inside the list even on a coarse pointer. */
export function reorderHandleGrowth(
  target: HitRect,
  toLayout: (rect: HitRect) => HitRect,
  element: HTMLElement,
): HitInsets {
  const full = centeredGrowth(target, MIN_TOUCH_TARGET);
  const list = element.closest('ul, ol');
  if (!list) return full;
  const {top, bottom, left, right} = list.getBoundingClientRect();
  const box = toLayout({top, bottom, left, right});
  return {
    ...full,
    top: Math.max(0, Math.min(full.top, target.top - box.top)),
    bottom: Math.max(0, Math.min(full.bottom, box.bottom - target.bottom)),
  };
}
