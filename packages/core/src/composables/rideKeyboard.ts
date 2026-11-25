// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/keyboard/rideKeyboard.ts（100 行）

/**
 * @file rideKeyboard.ts
 * @input 一个 animator、目标值与一次键盘 transition（start + guide 发布的曲线）
 * @output `rideKeyboard`：让元素跟随键盘自己的 motion 移动
 * @position 键盘模块内部；guide 的订阅者（useMobileKeyboard / useChatKeyboard）
 *   对每次 transition 调用它。
 *
 * Android 键盘按 Gboard 的 slide 上/下移动（motion/android/keyboard.ts 的实测）。
 * transition 发布这条 slide（`curve`），ride 就播放它；每次 ride 都从 transition
 * 的 `start` 起算，所以晚加入 slide 的内容落在键盘此刻的位置。非动画 transition
 * 或已结束的 slide 立即落位。这些是键盘自己的 motion，不是 motion role：系统按
 * 它们移动键盘，页面用别的曲线就会与键盘脱节。
 */

import type {
  Animator,
  MotionCurve,
  MotionHandle,
  MotionProperty,
  MotionValues,
} from '../motion/animator';
import {cubicBezier} from '../motion/bezier';
import type {KeyboardTransition} from './keyboardModel';

/** ride 如何处理 Reduce Motion。 */
export interface RideOptions {
  /** Reduce Motion 下立即落位并淡入；否则用 animator 自己的 Reduce Motion 政策。 */
  readonly entrance?: boolean;
}

/**
 * 用键盘的 motion 把 `animator` 的元素移到 `to`：从 `transition.start` 播放
 * transition 的曲线；键盘跳变时立即落位。
 */
export function rideKeyboard(
  animator: Animator,
  to: MotionValues,
  transition: KeyboardTransition,
  {entrance = false}: RideOptions = {},
): MotionHandle | null {
  // 忙碌任务后的一帧仍绘制该任务起始的动画：ride 设置已结束的 slide，保证没有
  // 一帧显示元素没到目标。
  const now =
    typeof performance === 'undefined' ? Date.now() : performance.now();
  if (
    !transition.animated ||
    transition.curve == null ||
    now >= transition.start + transition.curve.durationMs
  ) {
    animator.set(to);
    return null;
  }
  // Reduce Motion 下不移动：animator 默认在触摸屏上交叉淡化、其他指针立即移动；
  // entrance 立即落位并淡入。
  const options = entrance
    ? {at: transition.start, crossfadeAs: 'entrance' as const}
    : {at: transition.start};
  const span = transition.curve.durationMs / 1000;
  const ease = cubicBezier(transition.curve.points);
  const curves: Partial<Record<MotionProperty, MotionCurve>> = {};
  for (const [property, target] of Object.entries(to) as [
    MotionProperty,
    number,
  ][]) {
    const from = animator.get(property, transition.start);
    const at = (t: number) =>
      from + (target - from) * ease(Math.min(1, Math.max(0, t / span)));
    curves[property] = {
      duration: span,
      at,
      velocity: t => {
        if (t >= span) {
          return 0;
        }
        const a = Math.max(0, t - 0.001);
        const b = Math.min(span, t + 0.001);
        return (at(b) - at(a)) / (b - a);
      },
    };
  }
  return animator.play(curves, options);
}
