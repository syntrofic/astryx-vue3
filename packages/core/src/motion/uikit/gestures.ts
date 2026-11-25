// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/gestures.ts（403 行，数值逐字）

/**
 * @file uikit/gestures.ts
 * @input scroll 的 content-touch 延迟、longPress 的数字
 * @output 每个 recognizer/域的常量（UIKIT_TAP / UIKIT_LONG_PRESS / UIKIT_PAN / … /
 *   UIKIT_VELOCITY）、它们的并集 UIKIT_GESTURES、`GestureConstant` 类型与两种
 *   haptic 表
 * @position UIKit 常量表的手势半边；手势/按压/菜单实现读取。
 *
 * 单位 CSS px 与 ms（`width=device-width` 时 1 CSS px = 1 UIKit pt）。每个叶子只有
 * `{value, unit}` 进入 bundle，来源在 JSDoc（完整 `@source` 见官方源文件）。
 * `gestures.test.ts` 会校验按压时钟与 `scroll.delaysContentTouchesMs`、`timing.press`
 * 相等——本 Vue 版由 `uikit/tables.test.ts` 覆盖。
 */

import {DELAYS_CONTENT_TOUCHES_MS} from './scroll';
import {
  LONG_PRESS_ALLOWABLE_MOVEMENT_PX,
  LONG_PRESS_DURATION_MS,
} from './longPress';

export type GestureConstantUnit =
  | 'px'
  | 'ms'
  | 'px/s'
  | 'rad'
  | 'ratio'
  | 'count';

/** 一个手势数值与它的单位。 */
export interface GestureConstant<T = number> {
  readonly value: T;
  readonly unit: GestureConstantUnit;
}

export const UIKIT_TAP = {
  /** 每个手指可移动多远仍算 tap。 */
  allowableMovement: {value: 45, unit: 'px'},
  /** 一次 tap 抬起与下一次落下的最长间隔。 */
  maximumIntervalBetweenTaps: {value: 350, unit: 'ms'},
  /** 后续 tap 可落在首个 tap 多远内。 */
  allowableSeparation: {value: 45, unit: 'px'},
  /** 手指可按住多久仍算 tap。 */
  maximumTapDuration: {value: 1500, unit: 'ms'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_LONG_PRESS = {
  /** UILongPressGestureRecognizer.minimumPressDuration 默认。 */
  minimumPressDuration: {value: LONG_PRESS_DURATION_MS, unit: 'ms'},
  /** UILongPressGestureRecognizer.allowableMovement 默认。 */
  allowableMovement: {value: LONG_PRESS_ALLOWABLE_MOVEMENT_PX, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_PAN = {
  /** pan 开始前的移动（每轴）：|dx| 或 |dy| 达到它（开始时 translation 重置）。 */
  hysteresis: {value: 10, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_SWIPE = {
  /** 识别 swipe 前的沿方向移动。 */
  minimumDistance: {value: 50, unit: 'px'},
  /** swipe 失败前的最长时长。 */
  maximumDuration: {value: 500, unit: 'ms'},
  /** 使 swipe 失败的横向移动。 */
  maximumSecondaryMovement: {value: 50, unit: 'px'},
  /** 最小移动随时间的放松率（已读取，未建模）。 */
  minimumMovementDecay: {value: 0.06, unit: 'ratio'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_PINCH = {
  /** 两指间距变化多少后 pinch 开始。 */
  hysteresis: {value: 8, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_ROTATION = {
  /** 两指向量旋转多少后 rotation 开始（5° = 0.08726646259971647 rad）。 */
  hysteresis: {value: 0.08726646259971647, unit: 'rad'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_SCREEN_EDGE_PAN = {
  /** 屏幕边缘 touch 必须落入的带宽。 */
  edgeRegion: {value: 40.2, unit: 'px'},
  /** edge pan 开始前的移动。 */
  hysteresis: {value: 15, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_CONTROL = {
  /** UIControl 在边界外多远仍保持 press（drag out 边界）。 */
  trackingExpansion: {value: 70, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_PRESS = {
  /** UIScrollView.delaysContentTouches：滚动容器内按多久才高亮。 */
  contentTouchDelay: {value: DELAYS_CONTENT_TOUCHES_MS, unit: 'ms'},
  /** 短于该延迟的 tap 在抬起时以全强度闪这么久。 */
  quickTapFlash: {value: 100, unit: 'ms'},
  /** 移动多少即算滚动而非按压。 */
  slop: {value: 10, unit: 'px'},
  /** 手指驱动的滚动结束后这么久内的触摸是刹车，不是按压。 */
  scrollBrake: {value: 150, unit: 'ms'},
  /** 手指按下后多久内滚动仍可能是它的动量。 */
  momentumMemory: {value: 3000, unit: 'ms'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_MENU_PRESS = {
  /** 滚动视图内按钮在 content-touch 延迟期间可漂移多少仍可打开菜单。 */
  holdOpenSlop: {value: 13, unit: 'px'},
  /** 菜单在按住的手指下打开后，手指要移动多远才开始选择。 */
  handoff: {value: 10, unit: 'px'},
} as const satisfies Record<string, GestureConstant>;

export const UIKIT_VELOCITY = {
  /** UIPanGestureRecognizer.velocity(in:) 滤波：新事件瞬时速度的权重。 */
  currentWeight: {value: 0.2, unit: 'ratio'},
  /** 滚动面释放速度 = 该权重 × 最新 pan 值 + 其余 × 上一个值。 */
  scrollReleaseWeight: {value: 0.25, unit: 'ratio'},
  /** 超过这么久未移动的触点在抬起时以 0 释放。 */
  stillness: {value: 40, unit: 'ms'},
} as const satisfies Record<string, GestureConstant>;

/** 过时点击窗口（由 clickGuard 拥有；UIKIT_GESTURES 不含它）。 */
export const UIKIT_CLICK = {
  /** touch 被吞后等待浏览器 click 的最长时间。 */
  strayClickWindow: {value: 400, unit: 'ms'},
} as const satisfies Record<string, GestureConstant>;

/** 所有组在一个对象里（读多组时用；只读一组应直接 import 该组以利 tree-shake）。 */
export const UIKIT_GESTURES = {
  tap: UIKIT_TAP,
  longPress: UIKIT_LONG_PRESS,
  pan: UIKIT_PAN,
  swipe: UIKIT_SWIPE,
  pinch: UIKIT_PINCH,
  rotation: UIKIT_ROTATION,
  screenEdgePan: UIKIT_SCREEN_EDGE_PAN,
  control: UIKIT_CONTROL,
  press: UIKIT_PRESS,
  menuPress: UIKIT_MENU_PRESS,
  velocity: UIKIT_VELOCITY,
} as const;

/** UIKit 反馈生成器提供的反馈种类。 */
export const HAPTIC_FEEDBACK_KINDS = [
  'selection',
  'impactLight',
  'impactMedium',
  'impactHeavy',
  'impactSoft',
  'impactRigid',
  'notificationSuccess',
  'notificationWarning',
  'notificationError',
] as const;

export type HapticFeedbackKind = (typeof HAPTIC_FEEDBACK_KINDS)[number];

/** `navigator.vibrate` 的替代 pattern（只有相对强弱有意义，不是 UIKit 数值）。 */
export const HAPTIC_VIBRATION_PATTERNS: Record<
  HapticFeedbackKind,
  GestureConstant<ReadonlyArray<number>>
> = {
  selection: {value: [5], unit: 'ms'},
  impactLight: {value: [8], unit: 'ms'},
  impactMedium: {value: [12], unit: 'ms'},
  impactHeavy: {value: [18], unit: 'ms'},
  impactSoft: {value: [10], unit: 'ms'},
  impactRigid: {value: [6], unit: 'ms'},
  notificationSuccess: {value: [8, 60, 12], unit: 'ms'},
  notificationWarning: {value: [12, 80, 12], unit: 'ms'},
  notificationError: {value: [12, 50, 12, 50, 18], unit: 'ms'},
};
