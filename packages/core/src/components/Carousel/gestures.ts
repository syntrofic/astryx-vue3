// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17：
// - src/motion/animator.ts 的最小等价物（仅 translate 的 x/y；rAF 每帧写内联 style）
//
// **运动数学不再由本文件自建**（W10 motion 去重）：官方 `src/motion/` 的
// projection / resolveSnapPoint / bezier / paging / rubberBand / themeTempo 与
// UIKit 常量表已全量移植到 `packages/core/src/motion/`，本文件改为 re-export
// 共享实现（数值逐字一致）。手势识别/仲裁/速度滤波/ wheel 分段同样复用
// `packages/core/src/composables/gestures/` 的共享内核（官方 `src/gestures/*`
// 的移植）。本文件只保留 Carousel 特有的 DOM 接线：row 上的 pointerdown /
// wheel、window 上的 move/up/cancel，以及每元素 rAF 动画器。

/**
 * @file gestures.ts
 * @input 一个横向滚动行（Carousel 的 scroller）与指针 / 触控板 wheel 输入
 * @output @internal 分页手势与运动原语（共享 `motion/` 的 re-export）+ Carousel
 *   特有的 DOM 接线：每元素 rAF 动画器、指针拖拽与 trackpad 分页手势
 * @position Carousel 目录内部共享模块。官方这些能力分散在 `src/motion/*`、
 *   `src/gestures/*`、`src/hooks/usePager.ts`；**全部 `@internal` 导出**，
 *   不进入 `Carousel/index.ts` 的公共 API。
 *
 * 与官方的差异（登记在 docs/parity/SnapPaging.md）：
 * - 官方 animator 优先用 Web Animations API（合成器播放）；本实现用 rAF 每帧写
 *   内联 `translate`（jsdom 无 `Element.animate`）。语义（位置曲线/速度/停止）
 *   一致，播放线程不同。
 * - 手势层是官方 PanGestureRecognizer + GestureHost 的最小投影：单指针
 *   PointerEvent（touch/pen 拖拽；mouse 只参与 settle 捕获，不拖拽）+ 触控板
 *   wheel（`WheelSegmenter` 逐条移植，做 fingers/momentum 分段与 lift 检测）。
 *   识别/仲裁已接共享 `GestureArena`；pinch 与 native-scroll 竞争判定未接。
 */

// =============================================================================
// 共享手势内核（packages/core/src/composables/gestures）
// =============================================================================

import {
  GestureArena,
  PanGestureRecognizer,
  VelocityTracker,
  WheelSegmenter,
  UIKIT_PAN,
  UIKIT_VELOCITY,
  WHEEL_END_MS,
  WHEEL_FOLLOW_END_MS,
  WHEEL_FOLLOW_END_V_MS,
  WHEEL_LINE_PX,
  scrollTypeOf,
  wheelPixels,
} from '../../composables/gestures';
// 共享 motion 内核：常量表 + 动画器类型（数值/实现均不再在本目录复制）。
import {scroll as scrollTable} from '../../motion/uikit/scroll';
import type {MotionCurve} from '../../motion/animator';

/**
 * Carousel 读取的 UIKit 常量视图：值全部来自共享表
 * （`motion/uikit/gestures.ts` 的手势常量、`motion/uikit/scroll.ts` 的滚动
 * 常量），本对象只做扁平化，便于 SnapPaging 侧按域读取。
 */
export const UIKIT = {
  pan: {
    /** Travel before a pan begins, per axis, px（共享内核 UIKIT_PAN.hysteresis）。 */
    hysteresis: UIKIT_PAN.hysteresis.value,
  },
  velocity: {
    currentWeight: UIKIT_VELOCITY.currentWeight.value,
    scrollReleaseWeight: UIKIT_VELOCITY.scrollReleaseWeight.value,
    stillness: UIKIT_VELOCITY.stillness.value,
  },
  scroll: {
    /** UIScrollView.DecelerationRate.normal（共享表 `scroll.decelerationRate.normal`）。 */
    decelerationRate: scrollTable.decelerationRate.normal,
    /** 橡皮筋系数（共享表 `scroll.rubberBand.coefficient`）。 */
    rubberBandCoefficient: scrollTable.rubberBand.coefficient,
  },
  wheel: {
    followEndMs: WHEEL_FOLLOW_END_MS,
    followEndVerticalMs: WHEEL_FOLLOW_END_V_MS,
    endMs: WHEEL_END_MS,
    linePx: WHEEL_LINE_PX,
  },
} as const;

// =============================================================================
// 共享 motion 内核：常量与纯数学（W10 去重；实现见 packages/core/src/motion/）
// =============================================================================

/** UIKit 分页常量（共享 `motion/uikit/paging.ts` 的 measured 值，逐字一致）。 */
export {paging as PAGING} from '../../motion/uikit/paging';

// 纯运动数学：投影 / 停止点选择 / 贝塞尔 / 分页 settle / 橡皮筋 / 主题 tempo。
// 实现与数值全部来自共享 `motion/`；本目录不再保留同源副本。
export {
  projectDistance,
  project,
  selectSnapPoint,
  type SnapSelection,
} from '../../motion/projection';
export {
  resolveSnapPoint,
  type SnapPointProjection,
  type SnapPointRelease,
} from '../../motion/resolveSnapPoint';
export {cubicBezier, type BezierPoints} from '../../motion/bezier';
export {
  pagingSettleVelocity,
  solvePaging,
  solveAnimatedPageScroll,
  type PagingCurve,
} from '../../motion/paging';
export {rubberBand, rubberBandClamp} from '../../motion/rubberBand';
export type {MotionCurve};
export {themeTempo} from '../../motion/themeTempo';

// =============================================================================
// 速度滤波 / wheel 识别 / wheel 分段（共享内核 re-export，给 Carousel 测试与
// useSnapPaging 用；实现见 composables/gestures/VelocityTracker.ts 等）
// =============================================================================

export {VelocityTracker, WheelSegmenter, scrollTypeOf, wheelPixels};
export type {VelocityTrackerOptions} from '../../composables/gestures';

// =============================================================================
// 每元素动画器（官方 motion/animator.ts 的最小等价：translate x/y + rAF）
// =============================================================================

export type MotionProperty = 'x' | 'y';

/** 一次 `play` 的句柄（官方 MotionHandle 的最小投影）。 */
export interface MotionHandle {
  /** 动画真正开始（第一帧）时 resolve。 */
  readonly started: Promise<void>;
  /** 播完 resolve true；被 stop 或替换 resolve false。 */
  readonly finished: Promise<boolean>;
  /** 停止本句柄的通道（不传则全部）。 */
  stop(properties?: ReadonlyArray<MotionProperty>): void;
}

/** 元素动画器接口（官方 Animator 中 SnapPaging 用到的子集）。 */
export interface MotionAnimator {
  get(property: MotionProperty, time?: number): number;
  getVelocity(property: MotionProperty, time?: number): number;
  set(values: {x?: number; y?: number}): void;
  play(
    curves: {x?: MotionCurve; y?: MotionCurve},
    options?: {at?: number},
  ): MotionHandle;
  stop(properties?: ReadonlyArray<MotionProperty>): void;
}

/** 当前时钟（浏览器里与 rAF 时间戳同源；无 performance 时退回 Date）。 */
function now(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

/** 从内联 `translate` 文本读 x/y（`none`/空 → 0）。 */
function readTranslate(text: string): {x: number; y: number} {
  const trimmed = text.trim();
  if (trimmed === '' || trimmed === 'none') {
    return {x: 0, y: 0};
  }
  const numbers = (trimmed.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  return {x: numbers[0] ?? 0, y: numbers[1] ?? 0};
}

interface ChannelRun {
  readonly curve: MotionCurve;
  readonly start: number;
  readonly resolveFinished: (arrived: boolean) => void;
  startedResolved: boolean;
  readonly resolveStarted: () => void;
}

/** 单个元素的动画状态；由 `animatorFor` 共享。 */
class ElementAnimator implements MotionAnimator {
  private readonly element: HTMLElement | null;
  private readonly values: {x: number; y: number};
  private readonly runs = new Map<MotionProperty, ChannelRun>();
  private frameId: number | null = null;

  constructor(element: HTMLElement | null) {
    this.element = element;
    const inline =
      element == null ? '' : element.style.getPropertyValue('translate');
    this.values = readTranslate(inline);
  }

  get(property: MotionProperty, time?: number): number {
    const run = this.runs.get(property);
    if (run != null && time != null) {
      const elapsed = Math.max(0, (time - run.start) / 1000);
      return run.curve.at(Math.min(elapsed, run.curve.duration));
    }
    return this.values[property];
  }

  getVelocity(property: MotionProperty, time?: number): number {
    const run = this.runs.get(property);
    if (run == null) {
      return 0;
    }
    const elapsed =
      time != null ? Math.max(0, (time - run.start) / 1000) : this.elapsedOf(run);
    return run.curve.velocity(Math.min(elapsed, run.curve.duration));
  }

  set(values: {x?: number; y?: number}): void {
    let changed = false;
    if (values.x != null && values.x !== this.values.x) {
      this.values.x = values.x;
      changed = true;
    }
    if (values.y != null && values.y !== this.values.y) {
      this.values.y = values.y;
      changed = true;
    }
    if (!changed) {
      return;
    }
    if (values.x != null) {
      this.endRun('x', false);
    }
    if (values.y != null) {
      this.endRun('y', false);
    }
    this.write();
  }

  play(
    curves: {x?: MotionCurve; y?: MotionCurve},
    options: {at?: number} = {},
  ): MotionHandle {
    const start = options.at ?? now();
    const ownRuns = new Map<MotionProperty, ChannelRun>();
    const finishedPromises: Promise<boolean>[] = [];
    let startedResolved = false;
    let resolveStartedOnce: () => void = () => {};
    const started = new Promise<void>(resolve => {
      resolveStartedOnce = () => {
        if (!startedResolved) {
          startedResolved = true;
          resolve();
        }
      };
    });
    for (const property of ['x', 'y'] as const) {
      const curve = curves[property];
      if (curve == null) {
        continue;
      }
      this.endRun(property, false);
      let resolveFinished: (arrived: boolean) => void = () => {};
      const finished = new Promise<boolean>(resolve => {
        resolveFinished = resolve;
      });
      finishedPromises.push(finished);
      const run: ChannelRun = {
        curve,
        start,
        resolveFinished,
        startedResolved: false,
        resolveStarted: resolveStartedOnce,
      };
      this.runs.set(property, run);
      ownRuns.set(property, run);
    }
    if (ownRuns.size === 0) {
      resolveStartedOnce();
      return {started, finished: Promise.resolve(true), stop: () => {}};
    }
    const canAnimate = typeof requestAnimationFrame === 'function';
    if (!canAnimate) {
      // SSR/无帧环境：直接落到终点（官方在无 animate 时也直接写内联值）。
      for (const [property, run] of ownRuns) {
        this.values[property] = run.curve.at(run.curve.duration);
        this.endRun(property, true);
      }
      resolveStartedOnce();
      this.write();
    } else {
      this.schedule();
    }
    return {
      started,
      finished: Promise.all(finishedPromises).then(results => results.every(Boolean)),
      stop: properties => {
        for (const [property, run] of ownRuns) {
          if (properties == null || properties.includes(property)) {
            this.endRun(property, false);
            if (this.runs.get(property) === run) {
              this.runs.delete(property);
            }
          }
        }
      },
    };
  }

  stop(properties?: ReadonlyArray<MotionProperty>): void {
    const targets: MotionProperty[] =
      properties == null ? (['x', 'y'] as const).slice() : [...properties];
    for (const property of targets) {
      this.endRun(property, false);
    }
  }

  /** 一帧：推进所有通道；没有运行中的通道时停止调度。 */
  private onFrame(time: number): void {
    this.frameId = null;
    const finished: Array<[MotionProperty, ChannelRun]> = [];
    for (const [property, run] of this.runs) {
      if (!run.startedResolved) {
        run.startedResolved = true;
        run.resolveStarted();
      }
      const elapsed = Math.max(0, (time - run.start) / 1000);
      if (elapsed >= run.curve.duration) {
        this.values[property] = run.curve.at(run.curve.duration);
        finished.push([property, run]);
      } else {
        this.values[property] = run.curve.at(elapsed);
      }
    }
    if (finished.length > 0 || this.runs.size > 0) {
      this.write();
    }
    for (const [property, run] of finished) {
      if (this.runs.get(property) === run) {
        this.runs.delete(property);
      }
      run.resolveFinished(true);
    }
    if (this.runs.size > 0) {
      this.schedule();
    }
  }

  private elapsedOf(run: ChannelRun): number {
    return Math.max(0, (now() - run.start) / 1000);
  }

  private schedule(): void {
    if (this.frameId != null || typeof requestAnimationFrame !== 'function') {
      return;
    }
    this.frameId = requestAnimationFrame(time => this.onFrame(time));
  }

  private cancelFrame(): void {
    if (this.frameId != null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = null;
  }

  private endRun(property: MotionProperty, arrived: boolean): void {
    const run = this.runs.get(property);
    if (run == null) {
      return;
    }
    this.runs.delete(property);
    if (this.runs.size === 0) {
      this.cancelFrame();
    }
    if (!run.startedResolved) {
      run.startedResolved = true;
      run.resolveStarted();
    }
    run.resolveFinished(arrived);
  }

  private write(): void {
    const element = this.element;
    if (element == null) {
      return;
    }
    const x = round(this.values.x, 3);
    const y = round(this.values.y, 3);
    // 官方完全相同的 identity 文本；非 identity 为 `<x>px <y>px`。
    const text = x === 0 && y === 0 ? 'none' : `${x}px ${y}px`;
    element.style.setProperty('translate', text);
  }
}

const sharedAnimators = new WeakMap<HTMLElement, ElementAnimator>();

/**
 * 该元素共享的动画器（官方 `animatorFor`）。同一元素上的多条曲线共享
 * translate 轨，后写覆盖先写。
 */
export function animatorFor(element: HTMLElement): MotionAnimator {
  let animator = sharedAnimators.get(element);
  if (animator == null) {
    animator = new ElementAnimator(element);
    sharedAnimators.set(element, animator);
  }
  return animator;
}

/** 元素当前的内联 translate x（settle 中被动画器驱动时即当前呈现值）。 */
export function elementTranslateOf(element: Element): number {
  const style = (element as HTMLElement).style;
  const inline = style?.getPropertyValue('translate') ?? '';
  const view = element.ownerDocument?.defaultView;
  const computed =
    view != null && typeof view.getComputedStyle === 'function'
      ? view.getComputedStyle(element).translate
      : '';
  const text =
    computed !== '' && computed !== 'none' ? computed : inline;
  const {x} = readTranslate(text);
  return x;
}

// =============================================================================
// 手势输入：单指针拖拽 + 触控板 wheel
// 仲裁/识别/速度滤波由共享内核（GestureArena + PanGestureRecognizer +
// WheelSegmenter）完成；本段只负责 PointerEvent / wheel 到 arena 的接线。
// =============================================================================

/** 驱动一次拖拽的输入：指针（touch/pen/mouse）或触控板滚动。 */
export type PanInput = 'touch' | 'pen' | 'mouse' | 'scroll';

/** 手势回调；位移与速度都是“物理方向”（手指向右为正），px / px/s。 */
export interface PagingGestureCallbacks {
  /** 指针按下（任何类型）；用于 settle 捕获。 */
  onPressStart?(input: PanInput): void;
  /** 指针抬起（未成为拖拽，或拖拽结束后）；用于捕获后的落点。 */
  onPressEnd?(): void;
  /** 拖拽开始（越过 10px 迟滞、水平方向判定通过）。 */
  onBegin?(input: PanInput): void;
  /** 拖拽移动；`translation` 已去掉迟滞距离。 */
  onChange?(translation: number, input: PanInput): void;
  /** 拖拽释放；`velocity` 为滚动面释放速度。 */
  onEnd?(velocity: number, input: PanInput): void;
  /** 拖拽取消（pointercancel / cancel()）。 */
  onCancel?(): void;
  /** 是否接管触控板横向 wheel（false 时留给其它监听者/原生滚动）。 */
  canTakeWheel?(): boolean;
}

/** 手势控制器。 */
export interface PagingGestureController {
  /** 移除监听、清除定时器；进行中的拖拽按取消处理。 */
  destroy(): void;
  /** 取消进行中的拖拽（不触发 onCancel 的 settle 语义由调用方决定）。 */
  cancel(): void;
  /** 是否有进行中的拖拽。 */
  readonly isDragging: boolean;
}

/** 一个被跟踪的指针按压。 */
interface PointerContact {
  readonly id: number;
  readonly pointerId: number;
  readonly input: PanInput;
  /** Whether the arena tracks this contact (touch/pen only). */
  readonly feedsArena: boolean;
}

/** 一次触控板 wheel 手势（手指阶段或 momentum 阶段）。 */
interface WheelGestureState {
  readonly id: number;
  x: number;
  y: number;
  last: number;
  lifted: boolean;
  endTimer: ReturnType<typeof setTimeout> | null;
}

/**
 * 在 `element` 上创建分页手势：touch/pen 指针拖拽 + 触控板横向 wheel。
 * mouse 不拖拽（官方 `allowedPointerTypes: ['touch','pen']`；鼠标拖拽留给
 * 原生滚动），但参与 settle 捕获。鼠标 notched wheel 与纵向 wheel 一律留给
 * 浏览器原生滚动。
 */
export function createPagingGestures(
  element: HTMLElement,
  callbacks: PagingGestureCallbacks,
): PagingGestureController {
  const view = element.ownerDocument?.defaultView ?? null;
  // 内核：arena 仲裁 + 官方 PanGestureRecognizer（水平、10px 迟滞、
  // touch/pen 指针、continuous 触控板滚动）+ wheel 分段器。
  const arena = new GestureArena();
  const pan = new PanGestureRecognizer({
    name: 'carousel-paging',
    direction: 'horizontal',
    allowedPointerTypes: ['touch', 'pen'],
    allowedScrollTypes: ['continuous'],
  });
  const segmenter = new WheelSegmenter();
  let contact: PointerContact | null = null;
  let wheel: WheelGestureState | null = null;
  let nextId = 1;
  let dragging = false;
  let dragInput: PanInput = 'touch';
  let destroyed = false;

  const inputOf = (pointerType: string): 'touch' | 'pen' | 'mouse' =>
    pointerType === 'touch'
      ? 'touch'
      : pointerType === 'pen'
        ? 'pen'
        : 'mouse';

  const timeNow = (): number => now();

  pan.addListener(recognizer => {
    const state = recognizer.state;
    const touch = recognizer.trackedTouches[0];
    if (state === 'began') {
      dragInput =
        touch?.scrollType != null
          ? 'scroll'
          : inputOf(touch?.pointerType ?? 'touch');
      dragging = true;
      callbacks.onBegin?.(dragInput);
      callbacks.onChange?.(recognizer.translation().x, dragInput);
      return;
    }
    if (state === 'changed') {
      callbacks.onChange?.(recognizer.translation().x, dragInput);
      return;
    }
    if (state === 'ended') {
      const velocity =
        dragInput === 'scroll'
          ? recognizer.scrollVelocity().x
          : recognizer.velocity().x;
      dragging = false;
      callbacks.onEnd?.(velocity, dragInput);
      return;
    }
    if (state === 'cancelled' && dragging) {
      dragging = false;
      callbacks.onCancel?.();
    }
  });

  // ---- 指针 --------------------------------------------------------------

  function listenToPointerMoves(listen: boolean): void {
    if (view == null) {
      return;
    }
    if (listen) {
      view.addEventListener('pointermove', onPointerMove);
      view.addEventListener('pointerup', onPointerUp);
      view.addEventListener('pointercancel', onPointerCancel);
    } else {
      view.removeEventListener('pointermove', onPointerMove);
      view.removeEventListener('pointerup', onPointerUp);
      view.removeEventListener('pointercancel', onPointerCancel);
    }
  }

  function onPointerDown(event: PointerEvent): void {
    if (destroyed || contact != null) {
      return;
    }
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    const input = inputOf(event.pointerType);
    const feedsArena = input === 'touch' || input === 'pen';
    const id = feedsArena ? nextId++ : 0;
    contact = {id, pointerId: event.pointerId, input, feedsArena};
    callbacks.onPressStart?.(input);
    if (feedsArena) {
      arena.began([
        {
          id,
          x: event.clientX,
          y: event.clientY,
          time: timeNow(),
          pointerType: input,
          target: event.target,
          recognizers: [pan],
        },
      ]);
    }
    if (typeof element.setPointerCapture === 'function') {
      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // jsdom / detached 元素没有指针捕获，window 监听兜底。
      }
    }
    listenToPointerMoves(true);
  }

  function onPointerMove(event: PointerEvent): void {
    const state = contact;
    if (destroyed || state == null || event.pointerId !== state.pointerId) {
      return;
    }
    if (!state.feedsArena) {
      return;
    }
    arena.moved([
      {
        id: state.id,
        x: event.clientX,
        y: event.clientY,
        time: timeNow(),
      },
    ]);
  }

  function onPointerUp(event: PointerEvent): void {
    const state = contact;
    if (destroyed || state == null || event.pointerId !== state.pointerId) {
      return;
    }
    if (state.feedsArena) {
      arena.ended([
        {
          id: state.id,
          x: event.clientX,
          y: event.clientY,
          time: timeNow(),
        },
      ]);
    }
    callbacks.onPressEnd?.();
    finishPointer();
  }

  function onPointerCancel(event: PointerEvent): void {
    const state = contact;
    if (destroyed || state == null || event.pointerId !== state.pointerId) {
      return;
    }
    if (state.feedsArena) {
      // The browser took the contact for a scroll/zoom: the pan is cancelled.
      arena.browserTookOver([state.id], timeNow());
    }
    callbacks.onPressEnd?.();
    finishPointer();
  }

  function finishPointer(): void {
    const state = contact;
    contact = null;
    listenToPointerMoves(false);
    if (state == null) {
      return;
    }
    if (typeof element.releasePointerCapture === 'function') {
      try {
        element.releasePointerCapture(state.pointerId);
      } catch {
        // 同上：没有捕获时忽略。
      }
    }
  }

  // ---- 触控板 wheel ------------------------------------------------------

  function endWheel(endTime?: number): void {
    const state = wheel;
    wheel = null;
    if (state == null) {
      return;
    }
    if (state.endTimer != null) {
      clearTimeout(state.endTimer);
      state.endTimer = null;
    }
    if (state.lifted) {
      return;
    }
    // A trackpad scroll whose fingers stop releases still, past the velocity's
    // stillness interval: the pan's release is stamped at its last wheel plus
    // its follow window (as SimGestureHost.endWheel does).
    const end = state.last + UIKIT.wheel.followEndMs;
    const time =
      endTime == null ? end : Math.max(state.last, Math.min(end, endTime));
    arena.ended([{id: state.id, x: state.x, y: state.y, time}]);
  }

  function onWheel(event: WheelEvent): void {
    if (destroyed || event.ctrlKey) {
      return;
    }
    const type = scrollTypeOf(event);
    if (type !== 'continuous') {
      return;
    }
    const {dx, dy} = wheelPixels(event, view);
    if (!(Math.abs(dx) > Math.abs(dy)) || dx === 0) {
      return;
    }
    if (
      wheel == null &&
      callbacks.canTakeWheel != null &&
      !callbacks.canTakeWheel()
    ) {
      return;
    }
    // 触控板横向滚动由分页器接管；占住浏览器原生滚动。
    event.preventDefault();
    const time = timeNow();
    const segment = segmenter.push(time, dx, UIKIT.wheel.followEndMs, true);
    if (segment.boundary != null && wheel != null) {
      endWheel(time);
    }
    if (wheel == null) {
      const id = nextId++;
      arena.began([
        {
          id,
          x: event.clientX,
          y: event.clientY,
          time,
          // Scroll input is no pointer: the pan's allowedScrollTypes admits
          // it whatever its pointer kind.
          pointerType: 'mouse',
          target: event.target,
          scrollType: 'continuous',
          recognizers: [pan],
        },
      ]);
      wheel = {
        id,
        x: event.clientX,
        y: event.clientY,
        last: time,
        lifted: false,
        endTimer: null,
      };
      callbacks.onPressStart?.('scroll');
    }
    const state = wheel;
    if (state.lifted) {
      return;
    }
    // The contacts move by the negated wheel travel (as GestureHost feeds a
    // trackpad scroll), so the pan's translation is the fingers' direction.
    state.x -= dx;
    state.y -= dy;
    state.last = time;
    arena.moved([{id: state.id, x: state.x, y: state.y, time}]);
    if (state.endTimer != null) {
      clearTimeout(state.endTimer);
      state.endTimer = null;
    }
    if (segment.liftNow) {
      // 手指抬起：立即以当前速度释放（flick），后续 momentum 不再驱动。
      arena.ended([{id: state.id, x: state.x, y: state.y, time}]);
      state.lifted = true;
      callbacks.onPressEnd?.();
      return;
    }
    state.endTimer = setTimeout(() => {
      const current = wheel;
      if (current !== state) {
        return;
      }
      state.endTimer = null;
      endWheel();
      callbacks.onPressEnd?.();
    }, UIKIT.wheel.followEndMs);
  }

  element.addEventListener('pointerdown', onPointerDown);
  element.addEventListener('wheel', onWheel, {passive: false});

  return {
    get isDragging() {
      return dragging;
    },
    cancel() {
      const state = contact;
      if (state != null) {
        if (state.feedsArena) {
          arena.cancelled([state.id], timeNow());
        }
        callbacks.onPressEnd?.();
        finishPointer();
      }
      endWheel();
      if (wheel != null) {
        wheel = null;
      }
    },
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('wheel', onWheel);
      const state = contact;
      if (state != null) {
        if (state.feedsArena) {
          arena.cancelled([state.id], timeNow());
        }
        finishPointer();
      }
      // A destroy ends the wheel without a release: nothing settles from a
      // gesture whose owner is going away.
      if (wheel?.endTimer != null) {
        clearTimeout(wheel.endTimer);
      }
      wheel = null;
    },
  };
}
