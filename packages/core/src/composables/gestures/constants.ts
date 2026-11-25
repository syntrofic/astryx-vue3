// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 `src/motion/uikit/gestures.ts`（手势常量组）、
// `src/motion/uikit/longPress.ts`、`src/motion/uikit/scroll.ts` 的
// `DELAYS_CONTENT_TOUCHES_MS`，以及 `src/gestures/tapWobble.ts`。
//
// 官方这些常量住在 `src/motion/uikit/gestures.ts`（403 行），但只有手势内核读取；
// `src/motion/` 其余部分（springs/projection/paging…）尚未移植。本文件把
// **手势常量组逐条搬运**到这里，值、单位、`@source` 来源与官方一致；等 motion
// 运行时移植后，本文件应改为 re-export（登记于 docs/parity/composables.md）。

/**
 * @file constants.ts
 * @input Nothing: plain data only
 * @output Exports the UIKit gesture constants the recognizers read
 *   (UIKIT_TAP / LONG_PRESS / PAN / SWIPE / PINCH / SCREEN_EDGE_PAN /
 *   VELOCITY / PRESS), the wheel-stream constants, and TAP_WOBBLE
 * @position The one place a gesture number lives. No recognizer carries a
 *   gesture number of its own (`architecture:component-style-authoring` INV6).
 *
 * Units are CSS pixels and milliseconds. On a phone with
 * `width=device-width`, one CSS pixel is one UIKit point, so a UIKit distance
 * in points is the same number here.
 *
 * SYNC: 官方 `motion/uikit/gestures.ts` 变化时同步本文件；`gestures.test.ts`
 * 会核对关键数值。
 */

export type GestureConstantUnit =
  | 'px'
  | 'ms'
  | 'px/s'
  | 'rad'
  | 'ratio'
  | 'count';

/** A gesture number and its unit. */
export interface GestureConstant<T = number> {
  readonly value: T;
  readonly unit: GestureConstantUnit;
}

// =============================================================================
// motion/uikit/longPress.ts（唯一来源；常量表从这里取值）
// =============================================================================

/** How long a finger rests before a long press begins, ms. */
export const LONG_PRESS_DURATION_MS = 500;

/** How far the finger may travel before a pending long press fails, px. */
export const LONG_PRESS_ALLOWABLE_MOVEMENT_PX = 10;

// =============================================================================
// motion/uikit/scroll.ts（只搬手势内核读取的值）
// =============================================================================

/** UIScrollView.delaysContentTouches: a touch in a scroller highlights after this, ms. */
export const DELAYS_CONTENT_TOUCHES_MS = 150;

// =============================================================================
// motion/uikit/gestures.ts（手势组）
// =============================================================================

export const UIKIT_TAP = {
  /**
   * How far each finger may travel from where it landed before a tap fails.
   * @source measured: UIKit lab, iOS 26.2 simulator (UITapGestureRecognizer
   *   _allowableMovement 45; 44 pt taps, 46 pt fails)
   */
  allowableMovement: {value: 45, unit: 'px'},
  /**
   * Longest interval between one tap lifting and the next landing.
   * @source measured: UIKit lab, iOS 26.2 simulator (0.35 s; 330 ms
   *   double-taps, 370 ms does not)
   */
  maximumIntervalBetweenTaps: {value: 350, unit: 'ms'},
  /**
   * How far a later tap may land from the first one of the sequence.
   * @source measured: UIKit lab, iOS 26.2 simulator (44 pt double-taps, 46
   *   does not)
   */
  allowableSeparation: {value: 45, unit: 'px'},
  /**
   * Longest a finger may stay down and still tap.
   * @source measured: UIKit lab, iOS 26.2 simulator (1.4 s taps, 1.6 s does
   *   not)
   */
  maximumTapDuration: {value: 1500, unit: 'ms'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_LONG_PRESS = {
  /**
   * UILongPressGestureRecognizer.minimumPressDuration default.
   * @source apple-docs; measured: UIKit lab iOS 26.2 (0.5 s)
   */
  minimumPressDuration: {value: LONG_PRESS_DURATION_MS, unit: 'ms'},
  /**
   * UILongPressGestureRecognizer.allowableMovement default, a distance.
   * @source apple-docs; measured: UIKit lab iOS 26.2 ((7, 7) begins,
   *   (7.2, 7.2) fails)
   */
  allowableMovement: {value: LONG_PRESS_ALLOWABLE_MOVEMENT_PX, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_PAN = {
  /**
   * Travel before a pan begins, PER AXIS: |dx| or |dy| reaching it.
   * @source measured: UIKit lab, iOS 26.2 (UIPanGestureRecognizer
   *   _hysteresis 10; translation is 0 at .began)
   */
  hysteresis: {value: 10, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_SWIPE = {
  /**
   * Travel along the swipe direction before a swipe is recognized.
   * @source measured: UIKit lab, iOS 26.2 (minimum primary movement 50; 40 pt
   *   does not)
   */
  minimumDistance: {value: 50, unit: 'px'},
  /**
   * Longest a swipe may take before it fails.
   * @source measured: UIKit lab, iOS 26.2 (maximum duration 0.5 s)
   */
  maximumDuration: {value: 500, unit: 'ms'},
  /**
   * Travel across the swipe direction that fails it.
   * @source measured: UIKit lab, iOS 26.2 (maximum secondary movement 50)
   */
  maximumSecondaryMovement: {value: 50, unit: 'px'},
  /**
   * How the minimum movement relaxes over time. Read, not modelled.
   * @source measured: UIKit lab, iOS 26.2 (rateOfMinimumMovementDecay 0.06)
   */
  minimumMovementDecay: {value: 0.06, unit: 'ratio'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_PINCH = {
  /**
   * Change of the distance between two fingers before a pinch begins.
   * @source measured: UIKit lab, iOS 26.2 (_hysteresis 8)
   */
  hysteresis: {value: 8, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_SCREEN_EDGE_PAN = {
  /**
   * Width of the band at the screen edge a touch must land in.
   * @source measured: UIKit lab, iOS 26.2 (_edgeRegionSize 40.2)
   */
  edgeRegion: {value: 40.2, unit: 'px'},
  /**
   * Travel before an edge pan begins.
   * @source measured: UIKit lab, iOS 26.2 (hysteresis ivar 15)
   */
  hysteresis: {value: 15, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_PRESS = {
  /** UIScrollView.delaysContentTouches, ms. @source measured: Settings/Contacts iOS 26.2 */
  contentTouchDelay: {value: DELAYS_CONTENT_TOUCHES_MS, unit: 'ms'},
  /** A tap shorter than the delay shows the highlight at the lift for this long. @source measured */
  quickTapFlash: {value: 100, unit: 'ms'},
  /** Travel at which a press is a scroll, not a press. @source measured: Mobile Safari iOS 26.2 */
  slop: {value: 10, unit: 'px'},
  /** A touch this soon after a finger-driven scroll moved is a brake. @source measured */
  scrollBrake: {value: 150, unit: 'ms'},
  /** How long after a finger was down a scroll can still be that finger's momentum. @source GUESS M-G19 */
  momentumMemory: {value: 3000, unit: 'ms'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_VELOCITY = {
  /**
   * UIPanGestureRecognizer.velocity(in:) filter: this times the newest
   * interval's velocity plus the rest times the previous one.
   * @source measured: UIKit lab, iOS 26.2 (fitted to 69 velocity values)
   */
  currentWeight: {value: 0.2, unit: 'ratio'},
  /**
   * A scrolling surface's release (paging, a wheel) is this times the newest
   * pan value plus the rest times the previous one.
   * @source GUESS M-G14 (architecture:interaction-modality INV10)
   */
  scrollReleaseWeight: {value: 0.25, unit: 'ratio'},
  /**
   * A contact that has not moved for longer than this before it lifts
   * releases at 0.
   * @source GUESS M-G16 (Android/Flutter VelocityTracker treat 40 ms as stopped)
   */
  stillness: {value: 40, unit: 'ms'},
} as const satisfies Record<string, GestureConstant>;

/**
 * A tap's wobble, px. WebKit ends a touch's click when one of its moves is
 * cancelled, so a pan or a pull leaves moves inside this distance to the
 * browser. Mobile Safari commits its native pan on a kept move this long.
 * @source measured: Mobile Safari, iOS 26.2 simulator, HID swipes down a
 *   BottomSheet's list at its top (4 px kept commits nothing, 5 px commits)
 */
export const TAP_WOBBLE = 5;

// =============================================================================
// Wheel streams（官方 GestureHost.ts 的模块常量）
// =============================================================================

/** A trackpad horizontal wheel stream ends this long after its last wheel, ms. */
export const WHEEL_FOLLOW_END_MS = 220;
/** A trackpad vertical wheel stream ends this long after its last wheel, ms. */
export const WHEEL_FOLLOW_END_V_MS = 180;
/** A pinch or a mouse notched wheel ends this long after its last wheel, ms. */
export const WHEEL_END_MS = 100;
/** A line-mode wheel's line, px, as the platforms scroll it. */
export const WHEEL_LINE_PX = 40;
/** The span a ctrl-wheel pinch's two contacts start at, px. */
export const WHEEL_PINCH_SPAN = 100;

/**
 * How long after its last wheel a wheel gesture ends, ms.
 */
export function wheelEndMs(
  kind: 'pan' | 'pinch',
  scrollType: 'continuous' | 'discrete',
  isHorizontal: boolean,
): number {
  if (kind === 'pinch' || scrollType !== 'continuous') {
    return WHEEL_END_MS;
  }
  return isHorizontal ? WHEEL_FOLLOW_END_MS : WHEEL_FOLLOW_END_V_MS;
}
