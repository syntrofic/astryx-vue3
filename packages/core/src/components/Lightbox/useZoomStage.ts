// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Lightbox/useZoomStage.ts（752 行）

/** Shared GestureHost adapter for the zoom stage. */
import {onBeforeUnmount, watch} from 'vue';
import {LongPressGestureRecognizer, PanGestureRecognizer, PinchGestureRecognizer, TapGestureRecognizer, UIKIT_PAN, useGestureRecognizer} from '../../composables/gestures';
import {coast as sharedCoast} from '../../motion/coast';
import {decayRestDistance} from '../../motion/decay';
import {
  IDENTITY,
  SETTLE_SPRING,
  ZOOM_MEDIA,
  dismissCommits,
  dismissExitY,
  dismissTransform,
  doubleTapTarget,
  draggedTransform,
  isZoomed,
  overshootScale,
  pinchScaleFor,
  rawForDragged,
  releaseTarget,
  restRange,
  transformKeepingPoint,
  type StagePoint,
  type ZoomGeometry,
  type ZoomTransform,
} from './zoomStage';
import {toSpring} from './motionEngine';
import {
  ZOOM_DRAGGING_ATTRIBUTE,
  type ZoomCore,
  type ZoomStage,
} from './useZoomCore';

export {ZOOM_DRAGGING_ATTRIBUTE, type ZoomStage};

/** 拖拽关闭移动照片时写在舞台上（直到落定）；拥抱照片的舞台据此允许画出界。 */
export const ZOOM_DISMISSING_ATTRIBUTE = 'data-zoom-dismissing';

export interface ZoomStageDismiss {
  /** 现在能否拖拽关闭（图片 + 触摸表现）。 */
  isEnabled: () => boolean;
  /** 拖拽的每次移动：下行位移，pt。 */
  onDrag: (travel: number) => void;
  /** 释放：是否关闭，是否手指。 */
  onRelease: (dismisses: boolean, touch: boolean) => void;
  /** 已关闭的照片离开舞台。 */
  onDismissed: () => void;
}

export interface UseZoomStageOptions {
  stage: () => HTMLElement | null;
  surface: () => HTMLElement | null;
  isEnabled: () => boolean;
  itemKey: () => unknown;
  /** 手指单击落在照片外（舞台或周围空白条）时。 */
  onTapOutside?: (location: StagePoint) => void;
  /** 一次 pan 开始（在遮罩上释放不应关闭）。 */
  onDragStart?: () => void;
  /** 触摸表现：pan 的越界回弹与惯性属于它；否则 1:1 且到边停。 */
  isTouchPresentation?: () => boolean;
  /** 外层 pager 会接管越界拖拽（画廊 + 触摸）。 */
  hasOuterPager?: () => boolean;
  /** pinch/双指 pan 是否可开始（从触点的目标判断，如 caption 上的双指属于页面）。 */
  shouldBeginPinch?: (target: EventTarget | null) => boolean;
  dismiss?: ZoomStageDismiss;
}

export interface ZoomStageWithTouch extends ZoomStage {
  reset(): void;
}

interface PinchSession {
  readonly start: ZoomTransform;
  readonly startPinchScale: number;
  readonly anchor: StagePoint;
  centroid: StagePoint;
  readonly touch: boolean;
}

interface PanSession {
  readonly raw: ZoomTransform;
  readonly translation: StagePoint;
  readonly hasGive: boolean;
}

const EVERY_POINTER = ['touch', 'mouse', 'pen'] as const;

export function useZoomStage(
  core: ZoomCore,
  options: UseZoomStageOptions,
): ZoomStageWithTouch {
  const {
    animator,
    geometryRef,
    targetRef,
    measure,
    toStage,
    current,
    write,
    setTarget,
    setZoomed,
    settleTo,
    isMoving,
    isAtEdgeOf,
  } = core;

  let pinch: PinchSession | null = null;
  let pan: PanSession | null = null;
  let dismiss: ZoomGeometry | null = null;
  let leaving = false;
  let caught = false;
  let draggedSinceCatch = false;
  let catchIsTouch = false;
  let dismissIsTouch = false;
  const hasGive = () => options.isTouchPresentation?.() === true;

  /** 缩放的动量滑行（触摸表现）：UIScrollView 的减速 + 到边回弹。 */
  const coast = (geometry: ZoomGeometry, speed: {x: number; y: number}): void => {
    const from = current();
    // Reduce Motion 下 coast 也保持动量与边缘落定：那是用户自己的运动，iOS 在
    // Reduce Motion 下同样让滚动减速。animator 的政策不动 `decay`（DR2/DEC-2）。
    const range = restRange(geometry, from.scale);
    const vx = range.x.min === range.x.max ? 0 : speed.x;
    const vy = range.y.min === range.y.max ? 0 : speed.y;
    const rest = (value: number, v: number, r: {min: number; max: number}): number =>
      Math.min(r.max, Math.max(r.min, value + decayRestDistance(v)));
    setTarget({
      x: rest(from.x, vx, range.x),
      y: rest(from.y, vy, range.y),
      scale: from.scale,
    });
    setZoomed(isZoomed(geometry, from));
    animator.decay(
      sharedCoast(animator.shared, {x: vx, y: vy}, {bounds: {x: range.x, y: range.y}}),
    );
  };

  const endDismiss = (cancelled: boolean, travel: number, speed: StagePoint): void => {
    const dismissOptions = options.dismiss;
    const session = dismiss;
    dismiss = null;
    if (session == null || dismissOptions == null) return;
    const geometry = session;
    const shown = current();
    const dismisses = !cancelled && dismissCommits(travel, speed.y);
    dismissOptions.onRelease(dismisses, dismissIsTouch);
    if (dismisses) {
      leaving = true;
      const view = options.stage()?.ownerDocument.defaultView;
      const y = dismissExitY(
        geometry,
        shown,
        view != null ? toStage({x: 0, y: view.innerHeight}).y : geometry.height,
      );
      setTarget({...shown, y});
      const handle = animator.animate(
        {x: shown.x, y},
        {
          spring: ZOOM_MEDIA.dismiss.dismissPositionSpring,
          velocity: {x: speed.x, y: speed.y},
          touchRelease: dismissIsTouch,
          crossfadeAs: 'exit',
        },
      );
      void handle.finished.then(() => {
        if (leaving) dismissOptions.onDismissed();
      });
      return;
    }
    setTarget(IDENTITY);
    const settle = toSpring(SETTLE_SPRING);
    const position = animator.animate(
      {x: 0, y: 0},
      {spring: settle, velocity: {x: speed.x, y: speed.y}, touchRelease: dismissIsTouch},
    );
    const size = animator.animate(
      {scale: 1},
      {spring: settle, touchRelease: dismissIsTouch},
    );
    void Promise.all([position.finished, size.finished]).then(() => {
      if (dismiss == null && !leaving) {
        options.stage()?.removeAttribute(ZOOM_DISMISSING_ATTRIBUTE);
      }
    });
  };

  /** 手指单击：照片外则报告（Lightbox 关闭），caption 上的不算。 */
  const handleSingleTap = (touch: StagePoint): void => {
    const onTapOutside = options.onTapOutside;
    if (onTapOutside == null) return;
    const geometry = measure();
    if (geometry == null) return;
    const point = toStage({x: touch.x, y: touch.y});
    const {x, y, scale} = current();
    const left = geometry.fit.x + x;
    const top = geometry.fit.y + y;
    const onPhoto =
      point.x >= left &&
      point.x <= left + geometry.fit.width * scale &&
      point.y >= top &&
      point.y <= top + geometry.fit.height * scale;
    if (onPhoto) return;
    const caption = options
      .surface()
      ?.querySelector('[data-current] [data-lightbox-caption]');
    const rect = caption?.getBoundingClientRect();
    if (
      rect != null &&
      touch.x >= rect.left &&
      touch.x <= rect.right &&
      touch.y >= rect.top &&
      touch.y <= rect.bottom
    ) {
      return;
    }
    onTapOutside(point);
  };

  // 官方 reset：只把一张已关闭离开的照片放回适配尺寸；不在离开中时无操作。
  const reset = (): void => {
    if (!leaving) return;
    leaving = false;
    dismiss = null;
    animator.stop();
    animator.set({x: 0, y: 0, scale: 1, opacity: 1});
    setTarget(IDENTITY);
    options.stage()?.removeAttribute(ZOOM_DISMISSING_ATTRIBUTE);
  };

  function isStageTarget(target: unknown): boolean {
    return !(target instanceof Element && target.closest('[data-lightbox-caption], button, a, [data-lightbox-chrome]'));
  }
  const pinchGesture = new PinchGestureRecognizer({
    name: 'Lightbox.zoomPinch',
    // 仅手指：笔不 pinch；ctrl+wheel 的 pinch 是滚动输入，不受指针类型过滤
    // （官方 PINCH_POINTERS = ['touch']）。
    allowedPointerTypes: ['touch'],
    allowedScrollTypes: ['continuous', 'discrete'],
    shouldReceiveTouch: (_recognizer, touch) => isStageTarget(touch.target),
    shouldBegin: recognizer => !leaving &&
      options.shouldBeginPinch?.(recognizer.trackedTouches[0]?.target as EventTarget | null) !== false,
  });
  const panGesture = new PanGestureRecognizer({
    name: 'Lightbox.zoomPan',
    maximumNumberOfTouches: 2,
    allowedPointerTypes: EVERY_POINTER,
    allowedScrollTypes: ['continuous'],
    shouldReceiveTouch: (_recognizer, touch) => isStageTarget(touch.target),
    shouldBegin: recognizer => {
      if (leaving) return false;
      if (recognizer.numberOfTouches > 1) {
        return options.shouldBeginPinch?.(recognizer.trackedTouches[0]?.target as EventTarget | null) !== false;
      }
      const geometry = measure();
      if (!geometry || !isZoomed(geometry, current())) return false;
      const {x, y} = recognizer.totalTranslation();
      return !(options.hasOuterPager?.() && Math.abs(x) >= Math.abs(y) &&
        isAtEdgeOf(geometry, x < 0 ? 'left' : 'right'));
    },
    hysteresis: touch => touch.pointerType !== 'touch' && geometryRef.current &&
      isZoomed(geometryRef.current, current()) ? 0 : UIKIT_PAN.hysteresis.value,
  });
  const touchDown = new LongPressGestureRecognizer({
    name: 'lightbox-zoom-touch-down',
    minimumPressDuration: 0,
    allowableMovement: Infinity,
    cancelsTouchesInView: false,
    delaysTouchesEnded: false,
    allowedPointerTypes: EVERY_POINTER,
    shouldReceiveTouch: (_recognizer, touch) => isStageTarget(touch.target),
    shouldBegin: () => !leaving && isMoving(),
  });
  const dismissPan = new PanGestureRecognizer({
    name: 'Lightbox.dismissPan',
    maximumNumberOfTouches: 1,
    allowedPointerTypes: EVERY_POINTER,
    allowedScrollTypes: ['continuous'],
    shouldReceiveTouch: (_recognizer, touch) => isStageTarget(touch.target),
    shouldBegin: recognizer => {
      if (!options.dismiss?.isEnabled() || leaving) return false;
      const geometry = measure();
      if (!geometry || isZoomed(geometry, targetRef.current)) return false;
      const {x, y} = recognizer.totalTranslation();
      return y > 0 && y >= Math.abs(x);
    },
  });

  pinchGesture.recognizeSimultaneouslyWith(panGesture);
  const recognizerOptions = {isEnabled: options.isEnabled, manageStyle: false};
  useGestureRecognizer(options.surface, () => pinchGesture, recognizer => {
    if (recognizer.state === 'began') {
      const geometry = measure();
      if (!geometry) return;
      draggedSinceCatch = true;
      animator.stop();
      const start = current();
      const anchor = toStage(recognizer.focalPoint());
      pinch = {start, startPinchScale: pinchScaleFor(geometry, start.scale), anchor,
        centroid: anchor, touch: recognizer.trackedTouches[0]?.pointerType === 'touch'};
    }
    const session = pinch;
    const geometry = geometryRef.current;
    const active = recognizer.state === 'began' || recognizer.state === 'changed';
    if (!active) pinch = null;
    if (!session || !geometry) return;
    const raw = session.startPinchScale * recognizer.scale;
    if (active) {
      session.centroid = toStage(recognizer.focalPoint());
      write(transformKeepingPoint(geometry, session.start, session.anchor, session.centroid, overshootScale(geometry, raw)));
      return;
    }
    const shown = current();
    const target = releaseTarget(geometry, shown, session.centroid);
    if (target.x !== shown.x || target.y !== shown.y || target.scale !== shown.scale) {
      pan = null;
      const step = raw * 1e-4;
      const give = (overshootScale(geometry, raw + step) - overshootScale(geometry, raw - step)) / (2 * step);
      settleTo(geometry, target, {
        touchRelease: session.touch,
        scaleVelocity: recognizer.state === 'ended' ? give * session.startPinchScale * recognizer.velocity : 0,
      });
    } else if (panGesture.state === 'began' || panGesture.state === 'changed') {
      const give = hasGive();
      pan = {raw: rawForDragged(geometry, shown), hasGive: give,
        translation: give ? panGesture.translation() : panGesture.totalTranslation()};
      setZoomed(isZoomed(geometry, shown));
    } else {
      coast(geometry, {x: 0, y: 0});
    }
  }, recognizerOptions);

  useGestureRecognizer(options.surface, () => panGesture, recognizer => {
    if (recognizer.state === 'began') {
      const geometry = measure();
      if (!geometry) return;
      draggedSinceCatch = true;
      animator.stop();
      options.onDragStart?.();
      const shown = current();
      if (isZoomed(geometry, shown)) options.stage()?.setAttribute(ZOOM_DRAGGING_ATTRIBUTE, '');
      pan = {raw: rawForDragged(geometry, shown), translation: {x: 0, y: 0}, hasGive: hasGive()};
    }
    const session = pan;
    const geometry = geometryRef.current;
    if (recognizer.state === 'began' || recognizer.state === 'changed') {
      if (pinch || !session || !geometry) return;
      const translation = session.hasGive ? recognizer.translation() : recognizer.totalTranslation();
      const raw = {
        x: session.raw.x + translation.x - session.translation.x,
        y: session.raw.y + translation.y - session.translation.y,
        scale: session.raw.scale,
      };
      if (session.hasGive) {
        write(draggedTransform(geometry, raw));
      } else {
        const range = restRange(geometry, raw.scale);
        write({x: Math.min(range.x.max, Math.max(range.x.min, raw.x)),
          y: Math.min(range.y.max, Math.max(range.y.min, raw.y)), scale: raw.scale});
      }
      return;
    }
    options.stage()?.removeAttribute(ZOOM_DRAGGING_ATTRIBUTE);
    pan = null;
    if (!pinch && session && geometry) {
      coast(geometry, recognizer.state === 'ended' && session.hasGive ? recognizer.scrollVelocity() : {x: 0, y: 0});
    }
  }, recognizerOptions);

  useGestureRecognizer(options.surface, () => touchDown, recognizer => {
    if (recognizer.state === 'began') {
      catchIsTouch = recognizer.trackedTouches[0]?.pointerType === 'touch';
      draggedSinceCatch = false;
      caught = true;
      const shown = current();
      animator.stop();
      setTarget(shown);
      return;
    }
    if (recognizer.state === 'changed') return;
    const shouldSettle = caught && !draggedSinceCatch;
    caught = false;
    if (!shouldSettle) return;
    const geometry = geometryRef.current ?? measure();
    if (!geometry) return;
    const shown = current();
    const limit = releaseTarget(geometry, shown, {x: geometry.width / 2, y: geometry.height / 2});
    if (limit !== shown) settleTo(geometry, limit, {touchRelease: catchIsTouch});
    else coast(geometry, {x: 0, y: 0});
  }, recognizerOptions);

  useGestureRecognizer(options.surface, () => dismissPan, recognizer => {
    if (recognizer.state === 'began') {
      const geometry = measure();
      if (!geometry || !options.dismiss) return;
      dismiss = geometry;
      draggedSinceCatch = true;
      dismissIsTouch = recognizer.trackedTouches[0]?.pointerType === 'touch';
      animator.stop();
      options.onDragStart?.();
      options.stage()?.setAttribute(ZOOM_DISMISSING_ATTRIBUTE, '');
    }
    if (!dismiss) return;
    const translation = recognizer.translation();
    if (recognizer.state === 'began' || recognizer.state === 'changed') {
      write(dismissTransform(dismiss, translation.x, translation.y));
      options.dismiss?.onDrag(Math.max(0, translation.y));
    } else {
      endDismiss(recognizer.state !== 'ended', translation.y, recognizer.velocity());
    }
  // 拖拽关闭独立于缩放自己的开关：无缩放（hasZoom=false）的触摸查看器同样
  // 下滑关闭（官方 useZoomStage.ts:722 只读 dismiss.isEnabled）。
  }, {isEnabled: () => options.dismiss?.isEnabled() === true, manageStyle: false});

  const canTap = (tap: TapGestureRecognizer): boolean => {
    const target = tap.trackedTouches[0]?.target;
    return !leaving && pan == null && pinch == null && dismiss == null && isStageTarget(target);
  };
  const doubleTap = new TapGestureRecognizer({
    name: 'lightbox-zoom-double-tap',
    numberOfTapsRequired: 2,
    allowedPointerTypes: ['touch'],
    shouldReceiveTouch: (_recognizer, touch) => isStageTarget(touch.target),
    shouldBegin: canTap,
  });
  const singleTap = new TapGestureRecognizer({
    name: 'lightbox-zoom-tap',
    allowedPointerTypes: ['touch'],
    shouldReceiveTouch: (_recognizer, touch) => isStageTarget(touch.target),
    shouldBegin: canTap,
  });
  singleTap.requireToFail(doubleTap);
  for (const recognizer of [pinchGesture, panGesture, singleTap, doubleTap, dismissPan]) {
    touchDown.recognizeSimultaneouslyWith(recognizer);
  }
  useGestureRecognizer(options.surface, () => doubleTap, tap => {
    if (tap.state !== 'ended') return;
    const geometry = measure();
    if (geometry) {
      settleTo(geometry, doubleTapTarget(geometry, current(), toStage(tap.location())));
    }
  }, recognizerOptions);
  useGestureRecognizer(options.surface, () => singleTap, tap => {
    if (tap.state === 'ended') handleSingleTap(tap.location());
  }, recognizerOptions);

  // 换项：进行中的拖拽关闭结束，舞台重新裁剪照片；core 自己把照片放回适配
  // 尺寸（官方 useZoomStage.ts:727 的 itemKey effect，不取消识别器）。
  watch(options.itemKey, () => {
    dismiss = null;
    leaving = false;
    options.stage()?.removeAttribute(ZOOM_DISMISSING_ATTRIBUTE);
  }, {flush: 'post'});

  const api: ZoomStageWithTouch = {
    ...core.api,
    reset,
  };
  onBeforeUnmount(reset);
  return api;
}
