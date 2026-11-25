// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/reducedMotion.ts（184 行，核心子集）

/**
 * @file reducedMotion.ts
 * @input Reduce Motion 偏好、主指针、motion 表
 * @output `reducedMotionFade`（animator 不驱动的 motion 用的淡化）、
 *   `playReducedMotionDip`、两条媒体查询常量
 * @position animator 之外的「唯一 Reduce Motion 政策」（design:reduced-motion）：
 *   原始 Web Animations 淡化、CSS transition
 *
 * Reduce Motion 下不移动、不缩放、不弹。粗主指针、或任何指针上由触摸拖拽释放
 * 发起的变化，变成 200ms 的 opacity-only 交叉淡化（`timing.curves.move`）；
 * 其他主指针立即完成。没有主题值或调用点能加长淡化（DR4）。
 *
 * 语义差异（Vue 版）：`playReducedMotionDip` 的 `startTime` 对齐依赖浏览器
 * 把动画排在 fadeOut 结束后；Vue 版用 `Animation.startTime`（同一 API）逐行一致。
 */

import {defaultIsCoarsePointer, defaultPrefersReducedMotion} from './animator';
import {resolveMotion} from './resolveMotion';
import {themeReducesMotion} from './themeReducesMotion';
import {
  reducedMotionCrossFade,
  registerReducedMotionCrossFade,
} from './uikit/timing';

/** 粗主指针上的 Reduce Motion：opacity-only 交叉淡化。 */
export const REDUCED_MOTION_FADE_QUERY =
  '(prefers-reduced-motion: reduce) and (pointer: coarse)';

/** 其他主指针上的 Reduce Motion：变化立即完成。 */
export const REDUCED_MOTION_INSTANT_QUERY =
  '(prefers-reduced-motion: reduce) and (not (pointer: coarse))';

/** Reduce Motion 时要播放的淡化。`duration` 为 0 表示立即完成。 */
export interface ReducedMotionFade {
  readonly duration: number;
  readonly easing: string;
}

/**
 * `element` 此刻一次变化在 Reduce Motion 下的淡化，用于 animator 不驱动的
 * motion（两个标题用 Web Animations 交叉淡化）：不降级时为 null，否则：
 * 粗指针或触摸释放 = 200ms opacity-only 淡化；其他指针 duration 0（立即）。
 */
export function reducedMotionFade(
  element?: Element | null,
  options: {
    /** 变化由触摸拖拽的释放发起（DR2）。 */
    touchRelease?: boolean;
  } = {},
): ReducedMotionFade | null {
  // 主题为所有人降低动效时也算设置。
  if (!defaultPrefersReducedMotion() && !themeReducesMotion(element)) {
    return null;
  }
  registerReducedMotionCrossFade();
  const fades = options.touchRelease === true || defaultIsCoarsePointer();
  if (!fades) {
    return {duration: 0, easing: 'linear'};
  }
  const curve =
    element != null
      ? resolveMotion(element, reducedMotionCrossFade.curve)
      : reducedMotionCrossFade.curve;
  return {
    duration: reducedMotionCrossFade.durationMs,
    easing: `cubic-bezier(${curve.join(', ')})`,
  };
}

/** 一次运行中的 Reduce Motion dip。 */
export interface ReducedMotionDip {
  /** 停止 dip；尚未落位的变化永远不会落位。 */
  cancel(): void;
}

/**
 * 把 `fade` 作为 dip 播在 `element` 上，并在中点运行 `land`：淡出、变化、淡入。
 * 淡出保持在 0 直到 `land` 返回；淡入只在它之后开始，因此变化从不在全不透明时出现。
 *
 * `from` 是淡出起始的 opacity：离场的元素从它当前的位置淡出。
 */
export function playReducedMotionDip(
  element: Element,
  fade: ReducedMotionFade,
  land: () => void,
  from = 1,
): ReducedMotionDip {
  const half = fade.duration / 2;
  let isCancelled = false;
  let fadeIn: Animation | null = null;
  const fadeOut = element.animate(
    [{opacity: from, easing: fade.easing}, {opacity: 0}],
    {duration: half, fill: 'forwards'},
  );
  fadeOut.finished.then(
    () => {
      if (isCancelled) {
        return;
      }
      land();
      // 淡入保持 0 直到开始：长时间停顿后，它的 start 可能晚于执行本帧。
      fadeIn = element.animate(
        [{opacity: 0, easing: fade.easing}, {opacity: 1}],
        {duration: half, fill: 'backwards'},
      );
      const fadeOutEnd = endTime(fadeOut, half);
      if (fadeOutEnd != null) {
        fadeIn.startTime = Math.max(fadeOutEnd, performance.now() - half / 2);
      }
      // 淡入现在持有 opacity，被持有的 0 可以撤销。
      fadeOut.cancel();
    },
    // 被取消的 fadeOut 会 reject `finished`：什么都不落位。
    () => {},
  );
  return {
    cancel() {
      isCancelled = true;
      fadeOut.cancel();
      fadeIn?.cancel();
    },
  };
}

/** `animation` 原计划结束的时刻（ms），未开始为 null。 */
function endTime(animation: Animation, duration: number): number | null {
  const start = animation.startTime;
  return typeof start === 'number' ? start + duration : null;
}
