// Copyright (c) Meta Platforms, Inc. and affiliates.

import {onBeforeUnmount, shallowRef, watch, watchPostEffect, nextTick, type Ref} from 'vue';
import {VelocityTracker} from '../../composables/gestures/VelocityTracker';
import {isCoarsePointer, matchesMediaQuery} from '../../composables/mediaQuery';
import {layoutViewportHeight} from '../../composables/layoutViewport';
import {parentAcrossShadow} from '../../composables/flatTree';
import {isElement, isHTMLElement, isNode} from '../../composables/nodeType';
import {createMotionEngine, SETTLE_THRESHOLD, type Animator} from '../../motion/animator';
import {resolveMoveTiming} from '../../motion/resolveMotion';
import {themeReducesMotion} from '../../motion/themeReducesMotion';
import {supportsWebAnimations} from '../../motion/waapi';
import {resolveSnapPoint} from '../../motion/resolveSnapPoint';
import {rubberBand} from '../../motion/rubberBand';
import {scroll} from '../../motion/uikit/scroll';
import {sheet} from '../../motion/uikit/sheet';
import {springs} from '../../motion/uikit/springs';
import {TAP_WOBBLE} from '../../composables/gestures/constants';
import {
  computeDetentOffsets,
  peekOffsetFor,
  resolveSettleOffset,
  resolveSnapPoints,
  scrimOpacityForOffset,
} from './snapOffsets';
import type {BottomSheetSnapPoint} from './BottomSheet.types';

export const MIN_SHEET_RESERVE = 48;
const DRAG_SLOP = 8;
const CONTENT_END_HANDOFF_SLOP = 4;
const DECELERATION_RATE = 0.998;
const PROJECTION_FACTOR = DECELERATION_RATE / (1 - DECELERATION_RATE);
const PROJECTION_MIN_TRAVEL = 48;
const DISMISS_OVERSHOOT_RATIO = 0.4;
const MAGNET_RANGE = 40;

export interface ScrimFade {
  readonly durationMs: number;
  readonly easing: string;
}

interface GestureOptions {
  panel: Ref<HTMLElement | null>;
  body: Ref<HTMLElement | null>;
  isOpen: () => boolean;
  isExiting: () => boolean;
  isDismissRequestedOpen: () => boolean;
  canDismiss: () => boolean;
  snapPoints: () => readonly BottomSheetSnapPoint[];
  canGrowReserve: () => boolean;
  dismissKeyboard: (element: HTMLElement) => void;
  onDismiss: () => void;
  onSwipeExitSettled: () => void;
  onExpandedChange: (expanded: boolean) => void;
  onScrimOpacity: (opacity: number) => void;
  onScrimFade: (fade: ScrimFade | null) => void;
}

interface Drag {
  id: number;
  touch: boolean;
  /**
   * Driven by the non-passive touch listeners rather than by real pointer
   * events (official `syntheticTouch`). On iOS the finger's `Touch.identifier`
   * names a live pointer, so the pointerup/pointercancel/pointermove that
   * finger also raises carry the drag's own id; they must not drive or end
   * this drag — touchend owns the release.
   */
  synthetic: boolean;
  start: number;
  base: number;
  baseLayout: number;
  origin: number;
  offset: number;
  height: number;
  reserve: number;
  tracker: VelocityTracker;
  naturalEndGap: number;
  captureTarget: HTMLElement | null;
}

/**
 * Mouse/pen contact armed on the scrolling body. Unlike the grab handle, the
 * body does not claim the gesture on pointerdown: a downward pull is promoted
 * only after the official 8px slop while every scroller in the chain remains
 * at its top. This keeps ordinary clicks and upward content scrolling intact.
 */
interface ArmedBody {
  id: number;
  start: number;
  chain: HTMLElement[];
  tracker: VelocityTracker;
}

interface BeginOptions {
  tracker?: VelocityTracker;
  captureTarget?: HTMLElement | null;
  sampleY?: number;
  /** The drag belongs to the non-passive touch path (official syntheticTouch). */
  synthetic?: boolean;
}

interface BodyTouch {
  id: number;
  x: number;
  y: number;
  top: boolean;
  bottom: boolean;
  endY: number | null;
  originAtContentEnd: boolean;
  chain: HTMLElement[];
  tracker: VelocityTracker;
}

function isScrollable(element: HTMLElement): boolean {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  return style != null && /auto|scroll|overlay/.test(style.overflowY) &&
    element.scrollHeight > element.clientHeight + 1;
}

function scrollChain(target: EventTarget | null, body: HTMLElement): HTMLElement[] | null {
  const chain: HTMLElement[] = [];
  for (let node = isNode(target) ? target : null; node && node !== body; node = parentAcrossShadow(node)) {
    if (isElement(node) && node.matches('[popover], dialog')) return null;
    if (isHTMLElement(node) && isScrollable(node)) chain.push(node);
  }
  if (isScrollable(body)) chain.push(body);
  return chain;
}

const atTop = (chain: HTMLElement[]) => chain.every(node => node.scrollTop <= 1);
const atBottom = (chain: HTMLElement[]) => chain.every(node =>
  node.scrollHeight - node.clientHeight - node.scrollTop <= 1,
);

function magnetize(value: number, targets: readonly number[]): number {
  let nearest = targets[0] ?? 0;
  for (const target of targets) {
    if (Math.abs(value - target) < Math.abs(value - nearest)) nearest = target;
  }
  const distance = Math.abs(value - nearest);
  if (distance >= MAGNET_RANGE) return value;
  const ratio = distance / MAGNET_RANGE;
  return value + (nearest - value) * (1 - ratio * ratio);
}

export function sheetReducesMotion(panel: HTMLElement): boolean {
  return themeReducesMotion(panel) ||
    matchesMediaQuery(panel.ownerDocument.defaultView, '(prefers-reduced-motion: reduce)');
}

export function useSheetGestures(options: GestureOptions) {
  const reserve = shallowRef(MIN_SHEET_RESERVE);
  let animator: Animator | null = null;
  let drag: Drag | null = null;
  let armedBody: ArmedBody | null = null;
  let bodyTouch: BodyTouch | null = null;
  let settledOffset = 0;
  let settledLayout = 0;
  let settledIndex = 0;
  let settling = false;
  let pendingDismissal: {state: Drag; velocity: number} | null = null;
  const isSwipeExiting = shallowRef(false);
  const isCrossFadeExit = shallowRef(false);

  function updateReserve(): void {
    const view = options.panel.value?.ownerDocument.defaultView;
    reserve.value = view && options.canGrowReserve() && isCoarsePointer(view)
      ? Math.max(MIN_SHEET_RESERVE, Math.ceil(layoutViewportHeight(view) * 0.4))
      : MIN_SHEET_RESERVE;
  }

  function detents(height: number, inset: number) {
    const visibleHeight = Math.max(1, height - inset);
    const view = options.panel.value?.ownerDocument.defaultView;
    const snapHeights = resolveSnapPoints(options.snapPoints(), view ? layoutViewportHeight(view) : visibleHeight);
    const offsets = computeDetentOffsets(visibleHeight, snapHeights);
    const floor = offsets.at(-1) ?? 0;
    return {
      offsets,
      floor,
      peek: peekOffsetFor(offsets, visibleHeight),
      dismissed: visibleHeight,
      dismissLine: floor + (visibleHeight - floor) * DISMISS_OVERSHOOT_RATIO,
    };
  }

  function writeLayout(height: number, offset: number, layout: number, preserve: number): void {
    const element = options.panel.value;
    if (!element) return;
    // Height and transform are written in the same task so the detent's
    // layout split cannot put the panel a frame away from the finger.
    element.style.height = layout > 0 ? `${Math.max(0, height - layout)}px` : '';
    element.style.maxHeight = layout > 0 ? 'none' : '';
    element.style.transform = offset === layout ? '' : `translateY(${offset - layout}px)`;
    const body = options.body.value;
    if (body) body.style.paddingBlockEnd = preserve > 0 ? `${preserve}px` : '';
  }

  function settle(state: Drag, target: number, velocity: number): void {
    const panel = options.panel.value;
    if (!panel) return;
    const points = detents(state.height, state.reserve);
    const targetLayout = target === points.peek ? 0 : target;
    const oldScrollTop = options.body.value?.scrollTop;
    const preserve = Math.max(0, state.baseLayout - targetLayout - state.naturalEndGap);
    settledLayout = targetLayout;
    settledOffset = target;
    options.onExpandedChange(target === 0);
    settledIndex = Math.max(0, points.offsets.indexOf(target));
    writeLayout(state.height, target, targetLayout, preserve);
    if (oldScrollTop !== undefined && options.body.value) options.body.value.scrollTop = oldScrollTop;
    panel.style.transition = '';
    options.onScrimOpacity(scrimOpacityForOffset(target, points.offsets, points.dismissLine, points.peek));

    animator ??= createMotionEngine(panel);
    animator.set({y: state.offset - target}, {promote: false});
    settling = true;
    const handle = animator.animate({y: 0}, {
      spring: state.touch && Math.abs(velocity) >= sheet.release.fastSpeed
        ? springs.sheetReleaseFast
        : springs.sheetDetent,
      velocity: {y: velocity},
    }, {touchRelease: state.touch});
    void handle.finished.then(finished => {
      if (!finished) return;
      settling = false;
      if (options.body.value) options.body.value.style.paddingBlockEnd = '';
    });
    if (target !== state.base && animator.reducedMotion({touchRelease: state.touch}) === 'off') {
      panel.ownerDocument.defaultView?.navigator.vibrate?.(8);
    }
  }

  function begin(
    id: number,
    y: number,
    time: number,
    touch: boolean,
    beginOptions: BeginOptions = {},
  ): void {
    const element = options.panel.value;
    if (!element || drag || !options.isOpen()) return;
    const tracker = beginOptions.tracker ?? new VelocityTracker();
    const captureTarget = beginOptions.captureTarget ?? null;
    const sampleY = beginOptions.sampleY ?? y;
    const synthetic = beginOptions.synthetic ?? false;
    const base = settledOffset;
    const shown = base + (settling ? animator?.get('y') ?? 0 : 0);
    settling = false;
    animator?.set({y: 0}, {promote: false});
    const body = options.body.value;
    const paddingEnd = body?.ownerDocument.defaultView?.getComputedStyle(body).paddingBlockEnd;
    const currentInset = paddingEnd ? parseFloat(paddingEnd) || 0 : 0;
    const naturalEndGap = body ? Math.max(0, body.scrollHeight - body.clientHeight - currentInset - body.scrollTop) : 0;
    const currentReserve = reserve.value;
    drag = {
      id, touch, synthetic, start: y, base, baseLayout: settledLayout, origin: shown, offset: shown,
      height: element.offsetHeight + settledLayout, reserve: currentReserve, tracker, naturalEndGap,
      captureTarget,
    };
    element.style.transition = 'none';
    // Never capture for a synthetic touch drag. The id came from
    // `Touch.identifier`, which on iOS names a live pointer: the capture
    // succeeds, WebKit takes it straight back for its own gesture handling,
    // and the `lostpointercapture` a millisecond later cancels the drag that
    // just started. Touch drags need no capture — the listener is on the
    // scroller itself.
    if (!synthetic) captureTarget?.setPointerCapture?.(id);
    tracker.add(0, sampleY, time);
    options.dismissKeyboard(element);
  }

  function move(id: number, y: number, time: number): void {
    const state = drag;
    if (!state || state.id !== id) return;
    state.tracker.add(0, y, time);
    const points = detents(state.height, state.reserve);
    const raw = state.origin + y - state.start;
    state.offset = raw < 0
      ? state.touch
        ? Math.max(-state.reserve, rubberBand(raw, Math.max(1, state.height - state.reserve), scroll.rubberBand.coefficient))
        : Math.max(-48, raw * 0.35)
      : raw > points.floor ? raw : magnetize(raw, points.offsets);
    const layout = state.offset < state.base ? 0 : state.baseLayout;
    const preservation = Math.max(0, state.baseLayout - layout - state.naturalEndGap);
    writeLayout(state.height, state.offset, layout, preservation);
    options.onScrimOpacity(scrimOpacityForOffset(state.offset, points.offsets, points.dismissLine, points.peek));
  }

  function release(id: number, y: number, time: number, cancelled = false): void {
    const state = drag;
    if (!state || state.id !== id) return;
    // Clear first: releasing capture can synchronously dispatch
    // lostpointercapture, which must observe that this drag is already done.
    // Official endDrag: the release velocity, measured up to the lift. A lift
    // at a new position is the last sample; a finger that held still for
    // longer than the stillness interval before the lift releases nothing in
    // motion.
    if (state.tracker.lastSample?.y !== y) {
      state.tracker.add(0, y, time);
    }
    const velocity = state.tracker.velocity(time).y;
    drag = null;
    if (!state.synthetic && state.captureTarget?.hasPointerCapture?.(id)) {
      state.captureTarget.releasePointerCapture?.(id);
    }
    const points = detents(state.height, state.reserve);
    const travel = Math.abs(y - state.start);
    // Official endDrag: a release is judged from the raw drag travel
    // (baseOffset + delta, clamped at fully open), never the rendered offset —
    // magnetize() and the rubber band distort that one away from the finger,
    // so near a detent the nearest snap point would never be the dismissed
    // position.
    const rawPosition = Math.max(0, state.base + (y - state.start));
    let target = state.base;
    if (!cancelled) {
      if (state.touch) {
        // Official touch release: UIKit's sheet values, with closed counted as
        // one position. A flick lands on the first position at or past its
        // projection. A release that moves back toward where the drag began
        // cancels to that detent.
        const releases = [...points.offsets, points.dismissed];
        const config = sheet.release;
        const {index} = resolveSnapPoint({
          points: releases,
          position: rawPosition,
          velocity,
          flickThreshold: travel > DRAG_SLOP ? config.fastSpeed : Infinity,
          tolerance: config.detentTolerance,
          flickPastProjection: true,
          projection: {seconds: config.projectionSeconds, minSpeed: config.minProjectionSpeed},
          start: state.base,
        });
        target = releases[index] ?? state.base;
      } else {
        const projected = travel > PROJECTION_MIN_TRAVEL
          ? rawPosition + (velocity / 1000) * PROJECTION_FACTOR
          : rawPosition;
        const direction = Math.sign(y - state.start);
        target = direction > 0 && projected > points.dismissLine ? points.dismissed : resolveSettleOffset(
          Math.min(Math.max(projected, 0), points.floor), points.offsets, direction, state.base,
        );
      }
    }
    if (target === points.dismissed && options.canDismiss()) {
      const attempt = {state, velocity};
      pendingDismissal = attempt;
      options.onDismiss();
      // A controlled owner can refuse dismissal; return to the last detent.
      void nextTick(() => {
        if (pendingDismissal === attempt && options.isDismissRequestedOpen()) {
          pendingDismissal = null;
          settle(state, state.base, 0);
        }
      });
      return;
    }
    settle(state, Math.min(target, points.floor), cancelled ? 0 : velocity);
  }

  function pointerDown(event: PointerEvent): void {
    if ((event.button != null && event.button !== 0) ||
      (event.isPrimary === false && event.pointerType === 'touch')) return;
    // The handle has no native focus action. Keep a tap from moving focus off
    // a form control; real travel dismisses the keyboard in begin().
    event.preventDefault();
    begin(
      event.pointerId,
      event.clientY,
      event.timeStamp,
      event.pointerType === 'touch',
      {captureTarget: event.currentTarget as HTMLElement},
    );
  }

  function pointerMove(event: PointerEvent): void {
    // Same finger, real pointer event: the touch path already drives this
    // drag. Let it own the drag rather than driving it twice (official
    // handlePointerMove).
    if (drag?.synthetic) return;
    move(event.pointerId, event.clientY, event.timeStamp);
  }

  function pointerEnd(event: PointerEvent): void {
    // `pointercancel` fires for the finger the moment WebKit claims the
    // gesture; ending a touch drag on it settles the sheet mid-pull, and a
    // pointerup would end it a frame before the touchend that owns the
    // release. Real pointer events never end a touch-path drag (official
    // endDrag / handleBodyEnd).
    if (drag?.synthetic) return;
    release(event.pointerId, event.clientY, event.timeStamp, event.type === 'pointercancel' || event.type === 'lostpointercapture');
  }

  /**
   * Official mouse/pen body path: a downward pull at the top of every nested
   * scroller is first armed, then promoted past DRAG_SLOP. Touch contacts are
   * disarmed again by touchStart below, whose non-passive listener owns the
   * scroll↔sheet handoff for fingers.
   */
  function bodyPointerDown(event: PointerEvent): void {
    if ((event.button != null && event.button !== 0) ||
      (event.isPrimary === false && event.pointerType === 'touch')) return;
    const body = options.body.value;
    if (!body || drag || !options.isOpen()) return;
    const chain = scrollChain(event.composedPath()[0] ?? event.target, body);
    if (!chain || !atTop(chain)) {
      armedBody = null;
      return;
    }
    const tracker = new VelocityTracker();
    tracker.add(0, event.clientY, event.timeStamp);
    armedBody = {
      id: event.pointerId,
      start: event.clientY,
      chain,
      tracker,
    };
  }

  function bodyPointerMove(event: PointerEvent): void {
    if (drag) {
      // A touch-path drag is driven by the non-passive touchmove listener;
      // the finger's real pointermove must not drive it a second time.
      if (!drag.synthetic) move(event.pointerId, event.clientY, event.timeStamp);
      return;
    }
    const armed = armedBody;
    if (!armed || armed.id !== event.pointerId) return;
    const delta = event.clientY - armed.start;
    armed.tracker.add(0, event.clientY, event.timeStamp);
    if (delta > DRAG_SLOP && atTop(armed.chain)) {
      armedBody = null;
      begin(
        event.pointerId,
        armed.start,
        event.timeStamp,
        event.pointerType === 'touch',
        {
          tracker: armed.tracker,
          captureTarget: event.currentTarget as HTMLElement,
          sampleY: event.clientY,
        },
      );
      move(event.pointerId, event.clientY, event.timeStamp);
    } else if (delta < 0) {
      // Upward movement is content scrolling, not a sheet pull.
      armedBody = null;
    }
  }

  function bodyPointerEnd(event: PointerEvent): void {
    armedBody = null;
    if (drag) pointerEnd(event);
  }

  function touchStart(event: TouchEvent): void {
    // A contact that produces TouchEvents belongs to the non-passive touch
    // path. It may already have armed the pointer path before touchstart
    // arrived; that arm must not compete for the same finger.
    armedBody = null;
    const body = options.body.value;
    const touch = event.changedTouches[0];
    if (!body || !touch || !options.isOpen() || event.touches.length !== 1) return;
    const chain = scrollChain(event.composedPath()[0] ?? event.target, body);
    if (!chain) return;
    const tracker = new VelocityTracker();
    tracker.add(0, touch.clientY, event.timeStamp);
    bodyTouch = {
      id: touch.identifier, x: touch.clientX, y: touch.clientY, top: atTop(chain),
      bottom: atBottom(chain) && (settledOffset > 0 || chain.length === 0),
      endY: null, originAtContentEnd: false, chain, tracker,
    };
  }

  function touchMove(event: TouchEvent): void {
    const armed = bodyTouch;
    if (!armed) return;
    const touch = Array.from(event.changedTouches).find(entry => entry.identifier === armed.id);
    if (!touch) return;
    if (event.touches.length > 1) {
      release(armed.id, touch.clientY, event.timeStamp, true);
      bodyTouch = null;
      return;
    }
    if (drag?.id === armed.id) {
      if (armed.originAtContentEnd && armed.endY !== null && touch.clientY >= armed.endY) {
        release(armed.id, touch.clientY, event.timeStamp, true);
        armed.endY = null;
        armed.originAtContentEnd = false;
        return;
      }
      if (event.cancelable && !armed.originAtContentEnd) event.preventDefault();
      move(armed.id, touch.clientY, event.timeStamp);
      return;
    }
    const dy = touch.clientY - armed.y;
    const dx = Math.abs(touch.clientX - armed.x);
    const vertical = Math.abs(dy) > dx;
    armed.tracker.add(0, touch.clientY, event.timeStamp);
    const hitsEdge = armed.top && dy > 0 && atTop(armed.chain) ||
      armed.bottom && dy < 0 && atBottom(armed.chain);
    if (hitsEdge && vertical && Math.abs(dy) >= TAP_WOBBLE && event.cancelable) event.preventDefault();
    if (hitsEdge && vertical && Math.abs(dy) > DRAG_SLOP) {
      begin(armed.id, armed.y, event.timeStamp, true, {tracker: armed.tracker, synthetic: true});
      move(armed.id, touch.clientY, event.timeStamp);
      return;
    }
    if (Math.max(Math.abs(dy), dx) > DRAG_SLOP) {
      armed.top = false;
      armed.bottom = false;
      if (!vertical) {
        bodyTouch = null;
        return;
      }
    }
    if (vertical && dy < 0 && atBottom(armed.chain)) {
      armed.endY ??= touch.clientY;
      if (touch.clientY < armed.endY - CONTENT_END_HANDOFF_SLOP) {
        armed.originAtContentEnd = true;
        begin(armed.id, armed.endY, event.timeStamp, true, {tracker: armed.tracker, synthetic: true});
        move(armed.id, touch.clientY, event.timeStamp);
      }
    } else {
      armed.endY = null;
    }
  }

  function touchEnd(event: TouchEvent): void {
    // Official onTouchEnd: touchend owns the release of a touch-path drag,
    // keyed on the drag's own id so the lift still lands when the armed
    // hand-off state was spent mid-gesture.
    bodyTouch = null;
    const state = drag;
    if (!state?.synthetic) return;
    const touch = Array.from(event.changedTouches).find(entry => entry.identifier === state.id);
    if (touch) {
      release(state.id, touch.clientY, event.timeStamp, event.type === 'touchcancel');
    } else if (event.touches.length === 0) {
      // Some interrupted multi-touch sequences omit the active touch from
      // changedTouches. If no fingers remain, the drag cannot finish later.
      release(state.id, state.start, event.timeStamp, true);
    }
  }

  function reanchor(): void {
    if (!options.isOpen() || drag || settling || !options.panel.value) return;
    const height = options.panel.value.offsetHeight + settledLayout;
    const points = detents(height, reserve.value);
    const offset = points.offsets[Math.min(settledIndex, points.offsets.length - 1)] ?? 0;
    settledLayout = offset === points.peek ? 0 : offset;
    settledOffset = offset;
    options.onExpandedChange(offset === 0);
    writeLayout(height, offset, settledLayout, 0);
    options.onScrimOpacity(scrimOpacityForOffset(offset, points.offsets, points.dismissLine, points.peek));
  }

  watchPostEffect(onCleanup => {
    const view = options.panel.value?.ownerDocument.defaultView;
    if (!view) return;
    const resize = () => { updateReserve(); reanchor(); };
    updateReserve();
    view.addEventListener('resize', resize);
    view.addEventListener('orientationchange', resize);
    onCleanup(() => {
      view.removeEventListener('resize', resize);
      view.removeEventListener('orientationchange', resize);
    });
  });
  watch(options.snapPoints, reanchor, {flush: 'post'});
  watch([options.isOpen, options.isExiting], ([open, exiting]) => {
    const panel = options.panel.value;
    if (open) {
      options.onScrimFade(null);
      if (isCrossFadeExit.value) writeLayout(0, 0, 0, 0);
      isCrossFadeExit.value = false;
      if (isSwipeExiting.value && panel) {
        animator?.dispose();
        animator = null;
        panel.style.transition = '';
      }
      isSwipeExiting.value = false;
      return;
    }
    const releaseMotion = pendingDismissal;
    drag = null;
    armedBody = null;
    bodyTouch = null;
    settledOffset = settledLayout = settledIndex = 0;
    options.onExpandedChange(true);
    settling = false;
    pendingDismissal = null;
    isSwipeExiting.value = false;
    animator?.dispose();
    animator = null;
    if (!panel) return;
    const reduced = sheetReducesMotion(panel);
    const touchRelease = releaseMotion?.state.touch === true;
    isCrossFadeExit.value = exiting && reduced &&
      (isCoarsePointer(panel.ownerDocument.defaultView) || touchRelease);
    // The opacity exit starts where the finger left the sheet. Keep its
    // inline transform until it goes hidden or is reopened during the fade.
    if (!isCrossFadeExit.value || !touchRelease) writeLayout(0, 0, 0, 0);
    if (exiting && releaseMotion?.state.touch && !reduced && supportsWebAnimations(panel)) {
      const {state, velocity} = releaseMotion;
      panel.style.transition = 'none';
      isSwipeExiting.value = true;
      const distance = Math.max(0, state.height - state.offset);
      const initialVelocity = Math.max(0, velocity);
      animator = createMotionEngine(panel);
      animator.set({y: -distance}, {promote: false});
      const viewportHeight = panel.ownerDocument.defaultView?.innerHeight ?? 0;
      const visibleDistance = Math.max(0, viewportHeight - panel.getBoundingClientRect().top);
      options.onScrimFade(resolveMoveTiming(panel, springs.sheetDismissSwipe, {
        from: 0, to: distance, velocity: initialVelocity, epsilon: SETTLE_THRESHOLD.y,
      }, Math.min(distance, visibleDistance)));
      options.onScrimOpacity(0);
      const handle = animator.animate({y: 0}, {
        spring: springs.sheetDismissSwipe,
        velocity: {y: initialVelocity},
      }, {touchRelease: true});
      void handle.finished.then(finished => {
        if (!finished || !isSwipeExiting.value) return;
        // The swipe exit has landed on the closed position. Clearing the flag
        // is what lets the panel report the exit motion complete, so the host
        // can finish the dismissal (unpresent, restore focus); the settle
        // notification mirrors it for hosts that track the gesture itself.
        isSwipeExiting.value = false;
        options.onSwipeExitSettled();
      });
    } else {
      panel.style.transition = '';
    }
  }, {flush: 'sync'});
  onBeforeUnmount(() => {
    options.onScrimFade(null);
    animator?.dispose();
  });

  function interruptSwipeExit(): void {
    if (!isSwipeExiting.value) return;
    isSwipeExiting.value = false;
    options.onScrimFade(null);
    animator?.dispose();
    animator = null;
    if (options.panel.value) options.panel.value.style.transition = '';
  }

  return {
    reserve,
    isCrossFadeExit,
    isSwipeExiting,
    interruptSwipeExit,
    pointerDown,
    pointerMove,
    pointerEnd,
    bodyPointerDown,
    bodyPointerMove,
    bodyPointerEnd,
    touchStart,
    touchMove,
    touchEnd,
  };
}
