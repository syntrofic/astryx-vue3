// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts（motion）
 * @output motion 子系统的内部汇总导出：数学（spring/bezier/linearEasing/decay/
 *   projection/rubberBand/paging/progress/coast）、角色与主题（roles/resolveMotion/
 *   themeTempo/themeReducesMotion/themeTiming）、UIKit/Android 常量表、animator、
 *   Reduce Motion 政策、布局动画（animatedLayout）、DOM 副本工具
 *   （presentation/inertClone/carryAnimations/transientCopy）
 * @position 对应官方 `src/motion/`（16,874 行）的已移植子集。**不**从
 *   `packages/core/src/index.ts` 导出（官方同样不从包入口导出 motion）；组件与
 *   composable 通过相对路径或 `@syntrofic/core/motion` 内部导入。
 *   未移植清单见 docs/parity/composables.md §6。
 */

// ---- 纯数学 ----
export {
  springFromDurationBounce,
  springFromResponse,
  springFromPhysics,
  naturalFrequency,
  dampingRatioOf,
  responseOf,
  durationBounceOf,
  responseDampingOf,
  toSpring,
  relativeVelocity,
  absoluteVelocity,
  solveSpring,
  solveSpringTowardRamp,
  settlingDuration,
  springFromUIKitDampingDuration,
  SETTLING_EPSILON,
  type Spring,
  type DurationBounce,
  type ResponseDamping,
  type SpringDescription,
  type SpringCurve,
  type SpringRampCurve,
} from './spring';
export {cubicBezier, type BezierPoints} from './bezier';
export {linearEasing, sampleCount} from './linearEasing';
export {
  project,
  projectDistance,
  selectSnapPoint,
  type SnapSelection,
} from './projection';
export {
  solveDecay,
  decayRestDistance,
  type DecayCurve,
} from './decay';
export {
  rubberBand,
  rubberBandInverse,
  rubberBandSlope,
  rubberBandClamp,
  rubberBandUnclamp,
} from './rubberBand';
export {
  solvePaging,
  pagingSettleVelocity,
  solveAnimatedPageScroll,
  type PagingCurve,
} from './paging';
export {resolveSnapPoint, type SnapPointProjection, type SnapPointRelease} from './resolveSnapPoint';
export {
  progressCurve,
  mapProgress,
  mapRange,
  presentedProgressVelocity,
  type ProgressChannel,
} from './progress';
export {coast, type CoastOptions} from './coast';
export {ENTRANCE_OPACITY_FLOOR} from './opacityFloor';
export {LATE_START_MS} from './frameBlock';

// ---- 角色 / 解析 / 主题 ----
export {
  registerMotionTable,
  registerSpringRole,
  motionRole,
  motionRoleIn,
  motionRoleOf,
  listMotionRoles,
  formatMotionRoleValue,
  parseMotionRoleValue,
  parseCssEasing,
  isMotionRoleId,
  motionRoleVariable,
  __resetMotionRolesForTest,
  type MotionCurvePoints,
  type MotionRole,
  type MotionRoleKind,
} from './roles';
export {
  resolveMotion,
  resolveSettleMs,
  resolveMoveTiming,
  type SpringMove,
} from './resolveMotion';
export {themeTempo, TEMPO_PROPERTY} from './themeTempo';
export {
  themeReducesMotion,
  REDUCED_MOTION_ATTRIBUTE,
} from './themeReducesMotion';
export {
  readThemeTiming,
  readThemeTimingOrInstant,
  readThemeTokens,
  readThemeTokenText,
  resolveTiming,
  easedProgress,
  declaredTimingTokens,
  type ResolvedTiming,
  type ThemeTimingTokens,
} from './themeTiming';

// ---- 常量表（motion/uikit、motion/android）----
export * from './uikit/index';
export * as androidKeyboard from './android/keyboard';

// ---- animator / Reduce Motion ----
export {
  createMotionEngine,
  animatorFor,
  motionNow,
  defaultPrefersReducedMotion,
  defaultIsCoarsePointer,
  SETTLE_THRESHOLD,
  type Animator,
  type ConfiguredAnimatorOptions as AnimatorOptions,
  type AnimateOptions,
  type MotionCurve,
  type MotionHandle,
  type MotionProperty,
  type MotionValues,
  type SetOptions,
  type SpringTransition,
} from './animator';
export {
  reducedMotionFade,
  playReducedMotionDip,
  REDUCED_MOTION_FADE_QUERY,
  REDUCED_MOTION_INSTANT_QUERY,
  type ReducedMotionDip,
  type ReducedMotionFade,
} from './reducedMotion';

export {
  supportsWebAnimations,
  bakeSamples,
  CHANNEL_OF,
  CHANNEL_PROPERTIES,
  SAMPLE_TOLERANCE,
  type Channel,
  type SamplePoint,
} from './waapi';
export {
  planReducedMotion,
  TRAVEL_PROPERTIES,
  type FadePoint,
  type PlannedLanding,
  type ReducedMotionPlan,
  type ReducedMotionView,
} from './reducedMotionPlan';

// ---- 布局动画 ----
export {
  createAnimatedLayout,
  reportLayoutChange,
  playLayoutChange,
  playLayoutFrames,
  holdLayoutExit,
  releaseLayoutExit,
  applyLayoutChangeTransition,
  layoutStartFor,
  holdLayoutSwap,
  playLayoutSwap,
  holdLayoutEdge,
  playLayoutEdge,
  __resetAnimatedLayoutForTest,
  type AnimatedLayout,
  type LayoutChange,
  type LayoutEdge,
  type LayoutEdgeHold,
  type LayoutEdgeMotion,
  type LayoutEdgeParts,
  type LayoutRide,
  type LayoutSwap,
  type LayoutSwapMotion,
} from './animatedLayout';

// ---- 呈现/克隆/副本（DOM 工具）----
export {
  batchPresented,
  watchPresentedElements,
  registerPresentedOffset,
  presentedElements,
  presentedOffsetOf,
  writePresentedResolve,
  clearPresentedResolve,
  resolvePresented,
  type PresentedOffset,
  type PresentedSource,
} from './presentation';
export {inertClone, paintedBackground} from './inertClone';
export {
  saveAnimation,
  saveAnimations,
  restoreAnimations,
  carryAnimations,
  type SavedAnimation,
  type SavedAnimations,
} from './carryAnimations';
export {
  isCopyable,
  inertCopy,
  restoreScrollOffsets,
  keepInherited,
  placeOver,
  visiblePartCopy,
  wrapText,
} from './transientCopy';
