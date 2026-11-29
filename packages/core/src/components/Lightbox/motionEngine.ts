// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file motionEngine.ts（Lightbox 兼容适配层）
 * @input 共享 motion 内核（`packages/core/src/motion/`）
 * @output Lightbox 既有消费方使用的旧接口：createMotionEngine / solveSpring /
 *   toSpring / MotionEngine / MotionHandle / MotionCurve / 类型
 * @position **W10 起本文件不再是私有内核**：旧的 720 行 rAF 副本已删除，这里只是
 *   共享 animator 的适配层（旧调用形状 `animate(values, {spring, velocity,
 *   touchRelease})` → 共享 `animate(to, {spring, velocity}, {touchRelease})`）。
 *
 * 收益（相对旧私有副本）：
 * - spring 经 `resolveMotion` 按**主题 tempo** 解析（旧版固定 tempo=1）；
 * - Reduce Motion 走共享 `reducedMotionPlan`（借用样式表 opacity / dip joins）；
 * - 浏览器有 Web Animations 时曲线交给合成器播放（旧的这份副本只有 rAF）。
 *
 * 差异（登记 docs/parity/Lightbox.md）：句柄 `finished` 保持 `Promise<void>`
 *（共享句柄为 `Promise<boolean>`，这里 `.then(() => undefined)`）；`isMoving()`
 * 由包装层维护的未落定句柄数近似。
 */

import {
  createMotionEngine as createSharedEngine,
  type Animator,
  type AnimateOptions as SharedAnimateOptions,
  type MotionCurve as SharedMotionCurve,
  type MotionHandle as SharedMotionHandle,
  type MotionProperty as SharedMotionProperty,
  type MotionValues as SharedMotionValues,
} from '../../motion/animator';
import {
  solveSpring as solveSharedSpring,
  toSpring as toSharedSpring,
  type DurationBounce,
  type ResponseDamping,
  type Spring,
  type SpringCurve,
  type SpringDescription,
} from '../../motion/spring';

// ---- 数学与类型（与共享内核同一实现）------------------------------------

export {
  solveSharedSpring as solveSpring,
  toSharedSpring as toSpring,
};
export type {
  DurationBounce as DurationBounceSpring,
  ResponseDamping as ResponseDampingSpring,
  Spring,
  SpringCurve,
  SpringDescription,
};
export {springFromDurationBounce, springFromResponse, springFromPhysics} from '../../motion/spring';

/** 旧的曲线类型（共享的 MotionCurve 同形）。 */
export type MotionCurve = SharedMotionCurve;
export type MotionProperty = SharedMotionProperty;
export type MotionValues = SharedMotionValues;

/** 旧句柄：`finished` 只表示落定（不区分是否被打断）。 */
export interface MotionHandle {
  readonly started: Promise<number>;
  readonly finished: Promise<void>;
  stop(): void;
  /** 呈现值（共享句柄的扩展，旧类型没有但兼容）。 */
  value?(property: MotionProperty, time?: number): number;
  velocity?(property: MotionProperty, time?: number): number;
  curve?(property: MotionProperty | 'scale'): MotionCurve | null;
  retarget?(
    to: MotionValues,
    transition?: {spring: SpringDescription; velocity?: MotionValues},
    options?: PlayOptions,
  ): MotionHandle;
}

/** 旧 animate 选项：spring 与速度放在一起。 */
export interface AnimateOptions {
  readonly spring: SpringDescription;
  readonly velocity?: MotionValues;
  readonly touchRelease?: boolean;
  readonly crossfadeAs?: 'entrance' | 'exit';
}

/** 旧 play 选项。 */
export interface PlayOptions {
  readonly touchRelease?: boolean;
}

export interface MotionEngineOptions {
  readonly cssProperties?: Partial<Record<MotionProperty | 'scale', string>>;
  readonly initial?: MotionValues;
}

export interface MotionEngine {
  readonly element: HTMLElement | null;
  /** 底层共享 animator：共享数学（motion/coast 读呈现值与元素）需要它。 */
  readonly shared: Animator;
  attach(element: HTMLElement | null): void;
  animate(values: MotionValues, options: AnimateOptions): MotionHandle;
  play(
    curves: Partial<Record<MotionProperty | 'scale', MotionCurve>>,
    options?: PlayOptions,
  ): MotionHandle;
  /** 动量曲线（官方 Animator.decay：动量在 Reduce Motion 下保持运动）。 */
  decay(
    curves: Partial<Record<'x' | 'y', MotionCurve>>,
    options?: PlayOptions,
  ): MotionHandle;
  set(values: MotionValues, options?: {promote?: boolean}): void;
  rebase(deltas: MotionValues): void;
  get(property: MotionProperty | 'scale', at?: number): number;
  getVelocity(property: MotionProperty | 'scale', at?: number): number;
  isMoving(): boolean;
  atRest(channels?: MotionProperty[]): Promise<void>;
  stop(channels?: MotionProperty[]): void;
  dispose(): void;
  reducedMotion(options?: {touchRelease?: boolean}): 'off' | 'on';
}

function adaptHandle(handle: SharedMotionHandle): MotionHandle {
  const adapted: MotionHandle = {
    started: handle.started,
    finished: handle.finished.then(() => undefined),
    stop: () => handle.stop(),
    value: (property, time) => handle.value(property, time),
    velocity: (property, time) => handle.velocity(property, time),
    curve: property => handle.curve(property),
    retarget: (to, transition, options) =>
      adaptHandle(
        handle.retarget(
          to,
          transition == null
            ? undefined
            : {spring: transition.spring, velocity: transition.velocity},
          options as SharedAnimateOptions | undefined,
        ),
      ),
  };
  return adapted;
}

/** 创建一个运动内核（旧接口，共享实现）。 */
export function createMotionEngine(
  element: HTMLElement | null,
  options: MotionEngineOptions = {},
): MotionEngine {
  const animator: Animator = createSharedEngine(element, {
    cssProperties: options.cssProperties,
    initial: options.initial,
  });
  // 未落定的句柄数，用于 isMoving()（共享 animator 不公开该状态）。
  let moving = 0;
  const track = (handle: SharedMotionHandle): SharedMotionHandle => {
    moving += 1;
    void handle.finished.then(
      () => {
        moving = Math.max(0, moving - 1);
      },
      () => {
        moving = Math.max(0, moving - 1);
      },
    );
    return handle;
  };
  return {
    get element() {
      return animator.element;
    },
    shared: animator,
    attach(next) {
      animator.attach(next);
    },
    animate(values, animateOptions) {
      return adaptHandle(
        track(
          animator.animate(
            values,
            {spring: animateOptions.spring, velocity: animateOptions.velocity},
            {touchRelease: animateOptions.touchRelease, crossfadeAs: animateOptions.crossfadeAs},
          ),
        ),
      );
    },
    play(curves, playOptions) {
      return adaptHandle(
        track(animator.play(curves, {touchRelease: playOptions?.touchRelease})),
      );
    },
    decay(curves, decayOptions) {
      return adaptHandle(
        track(animator.decay(curves, {touchRelease: decayOptions?.touchRelease})),
      );
    },
    set(values, setOptions) {
      animator.set(values, setOptions);
    },
    rebase(deltas) {
      animator.rebase(deltas);
    },
    get(property, at) {
      return animator.get(property, at);
    },
    getVelocity(property, at) {
      return animator.getVelocity(property, at);
    },
    isMoving() {
      return moving > 0;
    },
    atRest(channels) {
      return animator.atRest(channels);
    },
    stop(channels) {
      animator.stop(channels);
    },
    dispose() {
      animator.dispose();
    },
    reducedMotion(options) {
      return animator.reducedMotion(options) === 'off' ? 'off' : 'on';
    },
  };
}
