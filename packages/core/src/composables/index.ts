// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @output @syntrofic/core/composables 的汇总导出
 * @position 与官方 `src/hooks/index.ts` 的公开面 + 内部工具对应。每个 composable
 *   文件头都注明官方来源与语义差异；未移植项见 docs/parity/composables.md。
 */

// ---- SSR 安全基础 ----
export {
  mergeRefs,
  useMergedRefs,
  type VueRef,
  type MergedRefValue,
} from './useMergedRefs';
export {
  useCommittedRef,
  useCommittedRefInto,
  asCommittedRef,
  type CommittedRef,
} from './useCommittedRef';
export {
  useIsomorphicLayoutEffect,
  type IsomorphicLayoutEffect,
} from './useIsomorphicLayoutEffect';
export {useIsHydrating} from './useIsHydrating';

// ---- 状态 ----
export {
  useControllableState,
  type UseControllableStateOptions,
  type SetControllableState,
} from './useControllableState';

// ---- 媒体查询 ----
export {
  TOUCH_QUERY,
  matchesMediaQuery,
  watchMediaQuery,
  isCoarsePointer,
  watchCoarsePointer,
} from './mediaQuery';
export {useMediaQuery} from './useMediaQuery';

// ---- 无障碍 / 开发期诊断 ----
export {
  useAnnounce,
  announceMessage,
  clearRegion,
  __resetLiveRegionsForTest,
  type AnnounceFn,
  type AnnouncePoliteness,
  type UseAnnounceOptions,
  type WithdrawAnnouncement,
} from './useAnnounce';
export {
  useDevWarning,
  useDevWarningPerMessage,
} from './useDevWarning';
export {
  formatDevMessage,
  devWarn,
  devError,
  devPropError,
  warnOnce,
  createDevWarnings,
  __resetDevWarnings,
  type DevWarnings,
} from './devWarning';

// ---- 焦点 ----
export {
  useFocusTrap,
  useFocusRegionContainment,
  useFocusTrapEscapeCompatibilitySignal,
  hasActiveFocusTrapEscape,
  collapseRadioGroups,
  getFocusableElements,
  type UseFocusTrapOptions,
  type UseFocusTrapReturn,
} from './useFocusTrap';
export {
  FOCUSABLE_SELECTOR,
  isDisabledWithin,
  preferTabStops,
  isVisiblyFocusable,
} from './focusableSelector';
export {useFocusReturnVisibility, type InteractionModality, type ModalityReader, type UseFocusReturnVisibilityReturn} from './useFocusReturnVisibility';

// ---- 页面滚动 ----
export {useScrollLock} from './useScrollLock';
export {
  claimRootScrollStyle,
  isScrollLockActive,
  subscribeScrollLock,
  reportScrollLock,
  type RootScrollStyle,
  __resetRootScrollStylesForTest,
} from './rootScrollStyles';
export {holdScrollbarGutter, type ScrollbarGutterHold} from './scrollbarGutter';

// ---- 键盘 / 多态 ----
export {useHotkeys, type Hotkey} from './useHotkeys';
export {isApplePlatform, isImeKeyEvent, IME_PROCESSING_KEY_CODE} from './platform';
export {
  InteractiveRoleContext,
  useInteractiveRole,
  useInteractiveRoleContext,
  provideInteractiveRoleContext,
  INTERACTIVE_ROLE_CONTEXT,
  type InteractiveRole,
  type UseInteractiveRoleOptions,
} from './useInteractiveRole';

// ---- 按压模型 ----
export {usePressFeedback} from './usePressFeedback';
export {
  installPressFeedback,
  cancelPress,
  pressableProps,
  pressFadeMs,
  PRESSABLE_ATTRIBUTE,
  PRESSED_ATTRIBUTE,
  PRESS_GESTURE_MEMORY_MS,
} from './pressFeedback';
export {
  pressGestureStep,
  idlePressGesture,
  PRESS_ONSET_MS,
  PRESS_SLOP_PX,
  PRESS_FLASH_MS,
  PRESS_FADE_MS,
  PRESS_SCROLL_BRAKE_MS,
  type PressEvent,
  type PressGesture,
  type PressPaint,
  type PressPhase,
  type PressStep,
} from './pressGesture';

// ---- 剪贴板 ----
export {
  useClipboard,
  useClipboardCopy,
  type UseClipboardOptions,
  type UseClipboardReturn,
  type UseClipboardCopyOptions,
  type UseClipboardCopyReturn,
} from './useClipboard';

// ---- 事件/按键工具 ----
export {composeEventHandlers} from './composeEventHandlers';
export {getKey, type Key, type KeyFallback} from './getKey';
export {
  isElement,
  isHTMLElement,
  isModalDialog,
  isDialogShown,
  isDisplayedWhileClosed,
  isShownAsPopover,
} from './nodeType';
export {useAdaptivePresentation, COMPACT_TOUCH_PRESENTATION_QUERY} from './useAdaptivePresentation';
export type {AdaptivePresentation, ResolvedAdaptivePresentation} from './useAdaptivePresentation';
export {useScrollableArea} from './useScrollableArea';
export type {UseScrollableAreaOptions, UseScrollableAreaResult, ScrollableAreaState} from './useScrollableArea';
export * from './scrollGeometry';
export * from './scrollGeometrySubscriptions';
export * from './scrollOwnerRegistry';

// ---- 软键盘子系统（Wave 9）----
export {
  KEYBOARD_EPSILON, NON_TEXT_INPUT_TYPES, isKeyboardMeasurable, measureKeyboardHeight,
  hasVirtualKeyboard, subscribeKeyboardHeight, getKeyboardHeight, isTextEntryControl,
  findTextEntryControl, refuseFocusReveal, __resetKeyboardHeightForTest,
  type KeyboardHeightEvent, type RefuseFocusRevealOptions,
} from './keyboardHeight';
export {layoutViewportHeight, __resetLayoutViewportForTest} from './layoutViewport';
export {
  getKeyboardLayoutGuide, keyboardProfileOf, bringsUpKeyboard, hidesField,
  __resetKeyboardLayoutGuidesForTest, type KeyboardLayoutGuide,
} from './keyboardLayoutGuide';
export {
  createKeyboardModel, type KeyboardCurve, type KeyboardModel, type KeyboardProfile,
  type KeyboardTransition, type KeyboardTransitionKind,
} from './keyboardModel';
export {distanceIntoBand} from './revealBand';
export {
  followsKeyboard, coveredBy, registerKeyboardTarget, isInsideKeyboardTarget,
  FIELD_OFFSET, FIELD_CLEARANCE_AT_REPORT, type KeyboardMove,
} from './keyboardTarget';
export {useMobileKeyboard, type MobileKeyboard, type MobileKeyboardOptions} from './useMobileKeyboard';
export {rideKeyboard, type RideOptions} from './rideKeyboard';
export {
  useAnimatedLayout,
  type UseAnimatedLayoutOptions,
} from './useAnimatedLayout';
export * from './useClickableContainer';
export * from './useFocusAcrossSwap';
export * from './useIndicatorFocusRing';
export * from './useBusyAnnouncement';
export * from './useDismissSearchOnTouchDrag';

// ---- 手势内核 / 触摸命中带（Wave 11）----
export * from './gestures';
export * from './useTouchHitArea';
export * from './hitArea';
export * from './buttonHitArea';
export * from './clearButtonHitArea';
export * from './useStreamingText';
export {useListFocus, type ListFocusOrientation, type UseListFocusOptions, type UseListFocusReturn} from './useListFocus';
export {useTreeFocus, type UseTreeFocusOptions, type UseTreeFocusReturn} from '../components/TreeList/useTreeFocus';
export {menuPressStep, MENU_PRESS_SETTLE_MS, type MenuPressEffect, type MenuPressEvent, type MenuPressGesture, type MenuPressPointerType, type MenuPressStep} from './menuPressGesture';
export {MENU_PRESS_MARKER} from './menuPressMarker';
export {usePanGesture} from './usePanGesture';
export {useImageMode, type ImageSampleRegion, type UseImageModeOptions} from './useImageMode';
export {useScrollOverflow, type ScrollOverflowState} from './useScrollOverflow';
export {useLongPress, type UseLongPressOptions, type UseLongPressHandlers} from './useLongPress';
export {useGridFocus, type UseGridFocusOptions, type UseGridFocusReturn} from './useGridFocus';
export {useAnimator} from './useAnimator';
export {createAnimator, type Animator, type AnimatorAnimateOptions, type AnimatorChannel, type AnimatorDecayVelocity, type AnimatorHandle, type AnimatorSnapshot, type AnimatorValues} from './createAnimator';
export {useDragToSnapPoints, type UseDragToSnapPointsResult} from './useDragToSnapPoints';
export {createDragToSnapPoints, type DragToSnapPoints, type DragToSnapPointsOptions} from './createDragToSnapPoints';
export {useContainerReveal, type UseContainerRevealOptions, type UseContainerRevealReturn, type ContainerRevealOptions, type ContentRevealOptions} from './useContainerReveal';
export {useOverflow, type UseOverflowOptions, type UseOverflowReturn} from './useOverflow';
export {useKeyboardHint, type UseKeyboardHintOptions, type UseKeyboardHintReturn, type KeyboardHintOrientation} from './useKeyboardHint';
export {useInputStatusIcon, type UseInputStatusIconOptions, type UseInputStatusIconReturn} from './useInputStatusIcon';
export {useMenuPress, isMenuPressActivation, type UseMenuPressOptions, type UseMenuPressReturn} from './useMenuPress';
export type {ScrollAxis, ScrollAxisState, ScrollOverscroll, ScrollStickyContainment, ScrollKeyboardAccess, ScrollableElementProps} from './useScrollableArea';
export type {AnimatedLayout} from './useAnimatedLayout';
export {useEntryAnimation, type EntryAnimationPreset} from '../components/FieldStatus/useEntryAnimation';
export {useTypeahead, type UseTypeaheadOptions, type UseTypeaheadReturn} from '../components/Selector/hooks';
export {useInputContainer, type UseInputContainerOptions} from './useInputContainer';
