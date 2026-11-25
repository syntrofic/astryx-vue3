// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/useToastGesture.ts

/**
 * @file useToastGesture.ts
 * @input 解析后的 toast 关闭方向、计时器暂停/恢复、dismiss 回调、
 *   是否可交互元素判定
 * @output Toast 卡片根 ref + touch/pen 手势 bindings
 * @position Toast 私有手势单元；挂在 Toast 卡片根元素上。
 *
 * 保留的官方行为（阈值逐条照抄）：
 * - 只接受 touch 与 pen（鼠标拖动会与桌面文本选择冲突，关闭按钮始终可用）；
 * - 首动决定意图：横向主导（>slop 且 |dx|>|dy|）或反向 → 放弃手势并恢复计时；
 * - 纵向主导后把原生触摸移动接管（官方由 PanGestureRecognizer claim；Vue 版
 *   在 touchmove 上 preventDefault，见 TEMP-PENDING）；
 * - 拖动实时写 `--_toast-swipe-y/opacity/scale`；
 * - 松手：travel ≥ max(高度*0.4, 48px) 或平均速度 > 1.2px/ms 即关闭，并写
 *   `--_toast-swipe-exit-y`（±120%）交给退场动画；否则复位并恢复计时；
 * - 手势期间暂停自动关闭计时。
 *
 * 共享 PanGestureRecognizer 仲裁单指手势。卡片继续在触摸/笔事件
 * 中绘制位移、计算关闭阈值和管理计时。
 */

import {onBeforeUnmount, ref, watch} from 'vue';
import {PanGestureRecognizer} from '../../composables/gestures/PanGestureRecognizer';
import {useGestureRecognizer} from '../../composables/gestures/useGestureRecognizer';
import type {Ref} from 'vue';

const DRAG_PROMOTION_SLOP = 8;
const SWIPE_DISMISS_RATIO = 0.4;
/** The dismiss distance of a card too short for its height ratio to reach it. */
const SWIPE_DISMISS_MIN_DISTANCE = 48;
/** Average speed, px/ms, at which a release dismisses whatever its travel. */
const FLICK_VELOCITY = 1.2;
const VERTICAL_INTENT_RATIO = 1.2;
const SWIPE_EXIT_DISTANCE = '120%';
const SWIPE_ACTIVE_FADE_MAX = 0.4;
const SWIPE_ACTIVE_SCALE_MAX = 0.02;

export type ToastGestureDirection = 1 | -1;

interface GesturePoint {
  source: 'touch' | 'pen';
  pointerId: number;
  clientX: number;
  clientY: number;
  /** The input event's `timeStamp`, which is when the finger was there. */
  time: number;
}

interface GestureState {
  source: GesturePoint['source'];
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  direction: ToastGestureDirection;
  intent: 'pending' | 'vertical' | 'opposite';
  pausedTimer: boolean;
  surfaceSize: number;
  dismissThreshold: number;
}

export interface UseToastGestureOptions {
  /** 关闭方向：1 = 向下（底部视口），-1 = 向上（顶部视口）。实时读取。 */
  direction: () => ToastGestureDirection;
  /** 是否启用手势（退场中禁用）。 */
  isEnabled: () => boolean;
  /** 是否允许手势暂停计时（官方 canPauseTimer=isAutoHide）。 */
  canPauseTimer: () => boolean;
  isTimerPaused: () => boolean;
  pauseTimer: () => void;
  resumeTimer: () => void;
  /** 手势关闭 → 以 manual 原因 dismiss。 */
  dismiss: () => void;
  /** 命中交互元素（按钮/链接/输入…）时不开始手势。 */
  shouldIgnoreTarget: (
    target: EventTarget | null,
    root: HTMLElement,
  ) => boolean;
}

export interface ToastGestureBindings {
  onPointerDown: (event: PointerEvent) => void;
  onPointerMove: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
  onPointerCancel: (event: PointerEvent) => void;
  onLostPointerCapture: (event: PointerEvent) => void;
  onTouchStart: (event: TouchEvent) => void;
  onTouchMove: (event: TouchEvent) => void;
  onTouchEnd: (event: TouchEvent) => void;
  onTouchCancel: () => void;
}

export interface UseToastGestureResult {
  rootRef: Ref<HTMLDivElement | null>;
  bindings: ToastGestureBindings;
}

function swipeProgressValue(travel: number, surfaceSize: number): number {
  return Math.min(Math.max(travel / surfaceSize, 0), 1);
}

function clearTransientStyles(root: HTMLElement): void {
  root.style.removeProperty('transition-duration');
  root.style.removeProperty('--_toast-swipe-y');
  root.style.removeProperty('--_toast-swipe-exit-y');
  root.style.removeProperty('--_toast-swipe-opacity');
  root.style.removeProperty('--_toast-swipe-scale');
}

export function useToastGesture(
  options: UseToastGestureOptions,
): UseToastGestureResult {
  const rootRef = ref<HTMLDivElement | null>(null);
  let gesture: GestureState | null = null;
  const claim = useGestureRecognizer(
    rootRef,
    () => new PanGestureRecognizer({
      name: 'toast-swipe',
      direction: options.direction() === 1 ? 'down' : 'up',
      firstMoveDecides: true,
      maximumNumberOfTouches: 1,
      hysteresis: Number.POSITIVE_INFINITY,
      cancelsTouchesInView: false,
      shouldReceiveTouch: (_recognizer, touch) => {
        const root = rootRef.value;
        return touch.pointerType === 'touch' && root != null &&
          !options.shouldIgnoreTarget(touch.target as EventTarget | null, root);
      },
    }),
    undefined,
    {isEnabled: options.isEnabled, manageStyle: false},
  );
  watch(options.direction, direction => {
    claim.setDirection(direction === 1 ? 'down' : 'up');
  });

  const resetGesture = (shouldResume: boolean): void => {
    const root = rootRef.value;
    const state = gesture;
    gesture = null;
    if (root) {
      clearTransientStyles(root);
    }
    if (shouldResume && state?.pausedTimer) {
      options.resumeTimer();
    }
  };

  watch(options.isEnabled, enabled => {
    if (!enabled && gesture != null) resetGesture(true);
  });

  const beginGesture = (
    point: GesturePoint,
    target: EventTarget | null,
  ): boolean => {
    const root = rootRef.value;
    if (
      !root ||
      !options.isEnabled() ||
      gesture != null ||
      options.shouldIgnoreTarget(target, root)
    ) {
      return false;
    }
    const pausedTimer = options.canPauseTimer() && !options.isTimerPaused();
    if (pausedTimer) {
      options.pauseTimer();
    }
    const surfaceSize = Math.max(root.getBoundingClientRect().height, 1);
    gesture = {
      source: point.source,
      pointerId: point.pointerId,
      startX: point.clientX,
      startY: point.clientY,
      startTime: point.time,
      direction: options.direction(),
      intent: 'pending',
      pausedTimer,
      surfaceSize,
      dismissThreshold: Math.max(
        surfaceSize * SWIPE_DISMISS_RATIO,
        SWIPE_DISMISS_MIN_DISTANCE,
      ),
    };
    return true;
  };

  const moveGesture = (
    point: GesturePoint,
    preventDefault?: () => void,
    releaseCapture?: () => void,
  ): void => {
    const state = gesture;
    const root = rootRef.value;
    if (
      !state ||
      !root ||
      point.source !== state.source ||
      point.pointerId !== state.pointerId
    ) {
      return;
    }
    const deltaX = point.clientX - state.startX;
    const deltaY = point.clientY - state.startY;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    if (state.intent === 'pending') {
      if (absX > DRAG_PROMOTION_SLOP && absX > absY) {
        releaseCapture?.();
        resetGesture(true);
        return;
      }
      if (
        absY <= DRAG_PROMOTION_SLOP ||
        absY <= absX * VERTICAL_INTENT_RATIO
      ) {
        return;
      }
      state.intent = deltaY * state.direction > 0 ? 'vertical' : 'opposite';
      if (state.intent === 'opposite') {
        releaseCapture?.();
        resetGesture(true);
        return;
      }
      root.style.setProperty('transition-duration', '0s');
    }
    preventDefault?.();
    const travel = Math.max(0, deltaY * state.direction);
    const progress = swipeProgressValue(travel, state.surfaceSize);
    root.style.setProperty(
      '--_toast-swipe-y',
      `${travel * state.direction}px`,
    );
    root.style.setProperty(
      '--_toast-swipe-opacity',
      (1 - progress * SWIPE_ACTIVE_FADE_MAX).toFixed(3),
    );
    root.style.setProperty(
      '--_toast-swipe-scale',
      (1 - progress * SWIPE_ACTIVE_SCALE_MAX).toFixed(3),
    );
  };

  const endGesture = (point: GesturePoint): void => {
    const state = gesture;
    const root = rootRef.value;
    if (
      !state ||
      !root ||
      point.source !== state.source ||
      point.pointerId !== state.pointerId
    ) {
      return;
    }
    const travel = Math.max(
      0,
      (point.clientY - state.startY) * state.direction,
    );
    const elapsed = Math.max(1, point.time - state.startTime);
    // A flick needs no travel floor. Intent turns vertical only past the 8 px
    // slop toward the edge.
    const isDismissed =
      state.intent === 'vertical' &&
      (travel >= state.dismissThreshold || travel / elapsed > FLICK_VELOCITY);

    gesture = null;
    root.style.removeProperty('transition-duration');
    if (isDismissed) {
      clearTransientStyles(root);
      root.style.setProperty(
        '--_toast-swipe-exit-y',
        state.direction === 1
          ? SWIPE_EXIT_DISTANCE
          : `calc(-1 * ${SWIPE_EXIT_DISTANCE})`,
      );
      options.dismiss();
      return;
    }
    clearTransientStyles(root);
    if (state.pausedTimer) {
      options.resumeTimer();
    }
  };

  const handlePointerDown = (event: PointerEvent): void => {
    if (
      event.pointerType === 'pen' &&
      (event.button == null || event.button === 0) &&
      beginGesture(
        {
          source: 'pen',
          pointerId: event.pointerId,
          clientX: event.clientX,
          clientY: event.clientY,
          time: event.timeStamp,
        },
        event.target,
      )
    ) {
      rootRef.value?.setPointerCapture?.(event.pointerId);
    }
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType !== 'pen') {
      return;
    }
    moveGesture(
      {
        source: 'pen',
        pointerId: event.pointerId,
        clientX: event.clientX,
        clientY: event.clientY,
        time: event.timeStamp,
      },
      () => event.preventDefault(),
      () => rootRef.value?.releasePointerCapture?.(event.pointerId),
    );
  };

  const handlePointerUp = (event: PointerEvent): void => {
    if (event.pointerType !== 'pen') {
      return;
    }
    rootRef.value?.releasePointerCapture?.(event.pointerId);
    endGesture({
      source: 'pen',
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      time: event.timeStamp,
    });
  };

  const handlePointerCancel = (event: PointerEvent): void => {
    if (
      event.pointerType === 'pen' &&
      gesture?.source === 'pen' &&
      gesture?.pointerId === event.pointerId
    ) {
      resetGesture(true);
    }
  };

  const touchPoint = (
    touch: Touch,
    event: TouchEvent,
  ): GesturePoint => ({
    source: 'touch',
    pointerId: touch.identifier,
    clientX: touch.clientX,
    clientY: touch.clientY,
    time: event.timeStamp,
  });

  const changedTouch = (event: TouchEvent): Touch | undefined => {
    const pointerId = gesture?.source === 'touch' ? gesture.pointerId : null;
    return pointerId == null
      ? undefined
      : Array.from(event.changedTouches).find(
          touch => touch.identifier === pointerId,
        );
  };

  const handleTouchStart = (event: TouchEvent): void => {
    if (!options.isEnabled()) {
      return;
    }
    if (event.touches.length !== 1) {
      // A second contact means the browser may be handling pinch zoom or
      // two-finger scrolling. Abandon any accepted one-finger swipe.
      resetGesture(true);
      return;
    }
    const touch = event.changedTouches[0];
    if (touch != null) {
      beginGesture(touchPoint(touch, event), event.target);
    }
  };

  const handleTouchMove = (event: TouchEvent): void => {
    if (!options.isEnabled()) {
      return;
    }
    if (event.touches.length !== 1) {
      resetGesture(true);
      return;
    }
    const touch = changedTouch(event);
    if (touch) {
      moveGesture(touchPoint(touch, event), () => event.preventDefault());
    }
  };

  const handleTouchEnd = (event: TouchEvent): void => {
    if (!options.isEnabled()) {
      return;
    }
    if (event.touches.length > 0) {
      resetGesture(true);
      return;
    }
    const touch = changedTouch(event);
    if (touch) {
      endGesture(touchPoint(touch, event));
    } else {
      resetGesture(true);
    }
  };

  const handleTouchCancel = (): void => {
    if (options.isEnabled()) {
      resetGesture(true);
    }
  };

  onBeforeUnmount(() => {
    resetGesture(false);
  });

  return {
    rootRef,
    bindings: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
      onLostPointerCapture: handlePointerCancel,
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
      onTouchCancel: handleTouchCancel,
    },
  };
}
