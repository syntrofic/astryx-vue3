import {
  animatorFor as sharedAnimatorFor,
  createMotionEngine as createConfiguredMotionEngine,
  type Animator,
  type AnimatorOptions,
} from '../motion/animator';

export function createMotionEngine(element: HTMLElement | null, options?: AnimatorOptions): Animator {
  return createConfiguredMotionEngine(element, {...options, keepsSpringTarget: true});
}
export function animatorFor(element: HTMLElement, options?: AnimatorOptions): Animator {
  return sharedAnimatorFor(element, {...options, keepsSpringTarget: true});
}

export {browserClock, GestureArena} from '../composables/gestures/GestureArena';
export {ALL_NATIVE_TOUCH, GestureRecognizer, isActive, isTerminal, isTransitionAllowed, MANIPULATION} from '../composables/gestures/GestureRecognizer';
export {angleBetween, centroid, distance, travel, unwrapAngle} from '../composables/gestures/geometry';
export {LongPressGestureRecognizer} from '../composables/gestures/LongPressGestureRecognizer';
export {TapGestureRecognizer} from '../composables/gestures/TapGestureRecognizer';
export {DEFAULT_ENVIRONMENT, type GestureEventContext, type GestureTouch, type PointerKind} from '../composables/gestures/types';
export {PanGestureRecognizer, type PanGestureRecognizerOptions} from '../composables/gestures/PanGestureRecognizer';
export {useGestureRecognizer} from '../composables/gestures/useGestureRecognizer';
export type {AnimateOptions, Animator as MotionEngine, AnimatorOptions as MotionEngineOptions, MotionCurve, MotionHandle} from '../motion/animator';
export {cubicBezier} from '../motion/bezier';
export {mapProgress} from '../motion/progress';
export {parseCssEasing, parseMotionRoleValue} from '../motion/roles';
export {rubberBand, rubberBandInverse, rubberBandSlope} from '../motion/rubberBand';
export {scroll} from '../motion/uikit/scroll';
export {isRtlElement} from '../composables/isRtlElement';
export {UIKIT_GESTURES} from '../motion/uikit/gestures';
export {useTouchPresentation} from '../composables/useTouchPresentation';
export {TOUCH_QUERY, isCoarsePointer} from '../composables/mediaQuery';
export {ScreenEdgePanGestureRecognizer} from '../composables/gestures/ScreenEdgePanGestureRecognizer';
export {resolveMotion} from '../motion/resolveMotion';
export {solveSpring, toSpring, type SpringDescription} from '../motion/spring';
export {navigation} from '../motion/uikit/navigation';
export {timing} from '../motion/uikit/timing';
export {NAVIGATION_BAR_ELEMENTS_SPRING, NAVIGATION_INTERACTIVE_POP_FINISH_SPRING, NAVIGATION_POP_SPRING, NAVIGATION_PUSH_SPRING} from '../motion/uikit/springs';
export {focusForLastInput, isFocusLost, prepareFocusReturnOnRemoval} from '../utils/focusReturn';
export {useInteractionModalityTracking} from '../utils/interactionModality';
export {useFingerScroll, type UseFingerScrollOptions} from '../composables/useFingerScroll';
export {getGestureHost} from '../composables/gestures/useGestureHost';
export {reducedMotionFade} from '../motion/reducedMotion';
export {useTouchHitArea} from '../composables/useTouchHitArea';
export {touchHitAreaStyles} from './touchHitArea.stylex';
export {useActionGroupTracking, type ActionGroupTrackingOptions} from '../composables/useActionGroupTracking';
export {measureLogicalScrollAxis} from '../composables/scrollGeometry';
export {useGroupPressTracking, GROUP_PRESS_POINTERS} from '../composables/useGroupPressTracking';
export {pressGroupItemProps} from '../utils/pressGroupItem';
export {playReducedMotionCrossFade, type ReducedMotionCrossFade} from '../motion/reducedMotionCrossFade';
export {useFocusAcrossSwap} from '../utils/useFocusAcrossSwap';
