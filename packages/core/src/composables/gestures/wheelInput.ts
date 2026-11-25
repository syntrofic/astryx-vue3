// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 `src/gestures/GestureHost.ts` 的
// `scrollTypeOf` / `wheelPixels`（GestureHost 完整版暂缓，见
// docs/parity/composables.md；这两个纯函数先独立成模块供 host 与消费方共用）。

/**
 * @file wheelInput.ts
 * @input A WheelEvent
 * @output scrollTypeOf (trackpad continuous vs mouse notched), wheelPixels
 *   (line/page delta conversion)
 * @position Pure wheel helpers under composables/gestures
 */

import type {ScrollType} from './types';
import {WHEEL_LINE_PX} from './constants';

/**
 * The web's best reading of what scrolled: a mouse wheel's notches
 * (`discrete`) or a trackpad's scroll (`continuous`). Input it cannot tell
 * apart counts as a mouse wheel's, which a pan that takes only a trackpad's
 * scroll leaves to the page. These read as a mouse wheel's:
 * - a line- or page-mode delta;
 * - a scroll with Shift held (Shift+wheel);
 * - a pixel delta a hair off a whole pixel (a mouse wheel on Windows);
 * - a scroll with no legacy `wheelDelta` (an engine that sends none);
 * - a delta that is not a third of its legacy `wheelDelta`;
 * - a 120 tick over a 40 px delta.
 * A trackpad's precise deltas, a third of their legacy `wheelDelta` in
 * Chromium and WebKit, read as a trackpad's.
 */
export function scrollTypeOf(wheel: WheelEvent): ScrollType {
  if (wheel.deltaMode !== 0 || wheel.shiftKey) {
    return 'discrete';
  }
  const remainder = (value: number): boolean => {
    const fraction = Math.abs(value - Math.round(value));
    return fraction > 0 && fraction < 0.01;
  };
  if (remainder(wheel.deltaX) || remainder(wheel.deltaY)) {
    return 'discrete';
  }
  const legacy = wheel as WheelEvent & {
    wheelDeltaX?: number;
    wheelDeltaY?: number;
  };
  if (
    typeof legacy.wheelDeltaY !== 'number' ||
    typeof legacy.wheelDeltaX !== 'number'
  ) {
    return 'discrete';
  }
  const precise = (delta: number, legacyDelta: number): boolean =>
    delta === 0
      ? legacyDelta === 0
      : Math.abs(Math.abs(legacyDelta) - 3 * Math.abs(delta)) <=
        Math.max(1.5, 0.05 * Math.abs(delta) * 3);
  if (
    !precise(wheel.deltaY, legacy.wheelDeltaY) ||
    !precise(wheel.deltaX, legacy.wheelDeltaX)
  ) {
    return 'discrete';
  }
  const tick = (delta: number, legacyDelta: number): boolean =>
    legacyDelta !== 0 && legacyDelta % 120 === 0 && delta % 40 === 0;
  return tick(wheel.deltaY, legacy.wheelDeltaY) ||
    tick(wheel.deltaX, legacy.wheelDeltaX)
    ? 'discrete'
    : 'continuous';
}

/** A wheel's deltas in CSS px: a line is `WHEEL_LINE_PX`, a page the viewport. */
export function wheelPixels(
  wheel: WheelEvent,
  view: Window | null,
): {dx: number; dy: number} {
  if (wheel.deltaMode === 1) {
    return {
      dx: wheel.deltaX * WHEEL_LINE_PX,
      dy: wheel.deltaY * WHEEL_LINE_PX,
    };
  }
  if (wheel.deltaMode === 2) {
    return {
      dx: wheel.deltaX * (view?.innerWidth ?? 0),
      dy: wheel.deltaY * (view?.innerHeight ?? 0),
    };
  }
  return {dx: wheel.deltaX, dy: wheel.deltaY};
}
