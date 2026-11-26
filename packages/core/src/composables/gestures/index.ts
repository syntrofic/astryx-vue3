// Copyright (c) Meta Platforms, Inc. and affiliates.
// gestures 目录的 barrel（内部共享用；`composables/index.ts` 的公共导出由 Lead 维护）。
// 对照官方 `src/gestures/index.ts`（80 行）：官方 core 自身的 barrel，不从包入口导出。

/**
 * @file index.ts
 * @input The modules of composables/gestures
 * @output Re-exports the gesture system for core's own components
 * @position Core's gesture barrel. The internal entry keeps source-copied
 *   components on the installed gesture kernel.
 */

export {GestureArena, browserClock} from './GestureArena';
export type {
  ArenaBeganInput,
  ClickDisposition,
  GestureArenaOptions,
  GestureClock,
} from './GestureArena';
export {GestureHost, getGestureHost} from './useGestureHost';
export type {AttachOptions, GestureHostOptions} from './useGestureHost';
export {
  GestureRecognizer,
  isActive,
  isTerminal,
  isTransitionAllowed,
  ALL_NATIVE_TOUCH,
  MANIPULATION,
} from './GestureRecognizer';
export type {
  GestureListener,
  GestureRecognizerOptions,
  GestureTransitionListener,
  NativeTouchBehavior,
  RecognizerKind,
  SelectionLock,
} from './GestureRecognizer';
export {
  attachTapHaptic,
  canVibrate,
  HAPTIC_VIBRATION_PATTERNS,
  playHaptic,
  supportsSwitchControl,
} from './haptics';
export type {HapticFeedbackKind} from './haptics';
export {LongPressGestureRecognizer} from './LongPressGestureRecognizer';
export type {LongPressGestureRecognizerOptions} from './LongPressGestureRecognizer';
export {createNativeScrollProbe, canElementScroll, parseTouchAction} from './nativeScroll';
export type {AllowedPans} from './nativeScroll';
export {PanGestureRecognizer} from './PanGestureRecognizer';
export type {
  PanDirection,
  PanGestureRecognizerOptions,
} from './PanGestureRecognizer';
export {PinchGestureRecognizer} from './PinchGestureRecognizer';
export type {PinchGestureRecognizerOptions} from './PinchGestureRecognizer';
export {PRESS_PROFILES, createPressTracker} from './PressTracker';
export type {
  ControlEvent,
  PressBounds,
  PressHighlightDelay,
  PressProfile,
  PressProfileName,
  PressTracker,
  PressTrackerOptions,
} from './PressTracker';
export {ScreenEdgePanGestureRecognizer} from './ScreenEdgePanGestureRecognizer';
export type {
  ScreenEdge,
  ScreenEdgePanGestureRecognizerOptions,
} from './ScreenEdgePanGestureRecognizer';
export {SwipeGestureRecognizer} from './SwipeGestureRecognizer';
export type {
  SwipeDirection,
  SwipeGestureRecognizerOptions,
} from './SwipeGestureRecognizer';
export {TapGestureRecognizer} from './TapGestureRecognizer';
export type {TapGestureRecognizerOptions} from './TapGestureRecognizer';
export {
  combinedNativeBehavior,
  deriveTouchAction,
  gestureHostStyle,
  intersectTouchAction,
} from './touchAction';
export type {GestureHostStyle} from './touchAction';
export {markTouchAction, unmarkTouchAction, TOUCH_ACTION_ATTRIBUTE} from './touchActionRule';
export type * from './types';
export {DEFAULT_ENVIRONMENT, type GestureTouch, type Point, type PointerKind, type TouchSample} from './types';
export {useGestureRecognizer} from './useGestureRecognizer';
export type {UseGestureRecognizerOptions} from './useGestureRecognizer';
export {usePressTracker} from './usePressTracker';
export type {UsePressTrackerOptions} from './usePressTracker';
export {VelocityTracker} from './VelocityTracker';
export type {VelocityTrackerOptions} from './VelocityTracker';
export {createPan, createPanGesture} from './createPanGesture';
export type {
  Pan,
  PanEvent,
  PanGesture,
  PanGestureEvent,
  PanGestureOptions,
  PanGestureState,
  PanInput,
  PanOptions,
  PanState,
} from './createPanGesture';
export {scrollTypeOf, wheelPixels} from './wheelInput';
export {WheelSegmenter, isBunched} from './wheelSegmenter';
export type {
  WheelBoundary,
  WheelPhase,
  WheelSegment,
} from './wheelSegmenter';
export {
  UIKIT_LONG_PRESS,
  UIKIT_PAN,
  UIKIT_PINCH,
  UIKIT_PRESS,
  UIKIT_SCREEN_EDGE_PAN,
  UIKIT_SWIPE,
  UIKIT_TAP,
  UIKIT_VELOCITY,
  LONG_PRESS_ALLOWABLE_MOVEMENT_PX,
  LONG_PRESS_DURATION_MS,
  TAP_WOBBLE,
  WHEEL_END_MS,
  WHEEL_FOLLOW_END_MS,
  WHEEL_FOLLOW_END_V_MS,
  WHEEL_LINE_PX,
  WHEEL_PINCH_SPAN,
} from './constants';
export type {GestureConstant, GestureConstantUnit} from './constants';
export {
  isSyncingGestures,
  syncingGestures,
  useIsUnmountedRef,
} from './gestureSync';
export {lockSelection, locksSelectionFor} from './selectionLock';
