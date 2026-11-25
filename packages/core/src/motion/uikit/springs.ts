// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/springs.ts（599 行，数值逐字）

/**
 * @file uikit/springs.ts
 * @input 无（纯数据）
 * @output UIKit / SwiftUI 交互 spring 的每一行（SHEET_PRESENT_SPRING…）、`springs` 表
 *   与 `registerSpringsTable`
 * @position UIKit 常量表的 springs 域（motion/uikit）
 *
 * 每个叶子保持其来源的 vocabulary（duration/bounce、response/dampingRatio 或
 * mass/stiffness/damping），由读者归一化。每个值都带 `@source`（苹果文档 / WWDC /
 * WebKit / iOS 26.2 实测 / GUESS），完整来源与测量任务见官方源文件与
 * `motion/MEASUREMENTS.md`。Vue 版保留数值与 vocabulary，注释精简。
 *
 * 压力高亮 in/out 是淡出不是 spring：见 timing.ts。
 */

import {registerMotionTable, registerSpringRole} from '../roles';
import type {SpringDescription} from '../spring';

/**
 * 把该行注册为角色 `springs.<name>` 并返回它。不播放 spring 的页面不打包注册表。
 */
function springRole<T extends SpringDescription>(name: string, spring: T): T {
  return registerSpringRole(`springs.${name}`, spring);
}

// ---- Sourced presets ------------------------------------------------------

/** SwiftUI `.smooth`（也是 `Spring()` 与 `.spring(duration:bounce:)` 默认）。 */
export const SETTLE_SPRING = /* @__PURE__ */ springRole('settle', {
  duration: 0.5,
  bounce: 0,
} as const);

/** SwiftUI `.snappy`（base bounce 0.15）。 */
export const QUICK_CHANGE_SPRING = /* @__PURE__ */ springRole('quickChange', {
  duration: 0.5,
  bounce: 0.15,
} as const);

/** SwiftUI `.bouncy`（base bounce 0.3）。 */
export const EMPHASIS_SPRING = /* @__PURE__ */ springRole('emphasis', {
  duration: 0.5,
  bounce: 0.3,
} as const);

/** SwiftUI `interactiveSpring()` 默认（跟手）。 */
export const FINGER_TRACKING_SPRING = /* @__PURE__ */ springRole(
  'fingerTracking',
  {
    response: 0.15,
    dampingRatio: 0.86,
  } as const,
);

/** SwiftUI `Animation.default`（iOS 17 起，`withAnimation` 用）。 */
export const STATE_CHANGE_SPRING = /* @__PURE__ */ springRole('stateChange', {
  response: 0.55,
  dampingRatio: 1,
} as const);

/** SwiftUI `.spring(response:dampingFraction:blendDuration:)` 默认。 */
export const DIRECT_CHANGE_SPRING = /* @__PURE__ */ springRole('directChange', {
  response: 0.5,
  dampingRatio: 0.825,
} as const);

/** UIKit `UIView.animate(springDuration:bounce:)` 默认（iOS 17）。 */
export const TIMED_CHANGE_SPRING = /* @__PURE__ */ springRole('timedChange', {
  duration: 0.5,
  bounce: 0,
} as const);

/** UIKit 默认 spring `UISpringTimingParameters()`（过阻尼按临界处理）。 */
export const VIEW_CHANGE_SPRING = /* @__PURE__ */ springRole('viewChange', {
  mass: 3,
  stiffness: 1000,
  damping: 500,
} as const);

// ---- Navigation -----------------------------------------------------------

/** Push：实测 response 0.3 / ζ 1。 */
export const NAVIGATION_PUSH_SPRING = {
  response: 0.3,
  dampingRatio: 1,
} as const;

/** Pop：与 push 相同。 */
export const NAVIGATION_POP_SPRING = {
  response: 0.3,
  dampingRatio: 1,
} as const;

/** 交互式 pop 松手（完成或取消）。 */
export const NAVIGATION_INTERACTIVE_POP_FINISH_SPRING = {
  response: 0.3,
  dampingRatio: 0.85,
} as const;

/** 导航栏元素（Liquid Glass）随 push/pop 移动。 */
export const NAVIGATION_BAR_ELEMENTS_SPRING = {
  duration: 0.6,
  bounce: 0,
} as const;

// ---- Sheets ---------------------------------------------------------------

/** 程序化呈现 sheet：UIKit 默认 spring（临界，response 0.344s）。 */
export const SHEET_PRESENT_SPRING = {
  mass: 3,
  stiffness: 1000,
  damping: 500,
} as const;

/** 程序化关闭 sheet：与呈现相同。 */
export const SHEET_DISMISS_SPRING = {
  mass: 3,
  stiffness: 1000,
  damping: 500,
} as const;

/** detent 变化与慢速松手的吸附。 */
export const SHEET_DETENT_SPRING = {
  response: 0.3441442326,
  dampingRatio: 1,
} as const;

/** 快速松手的吸附（松手速度从 sheet 表的 fast-release 起）。 */
export const SHEET_RELEASE_FAST_SPRING = {
  response: 0.3441442326,
  dampingRatio: 0.8,
} as const;

/** 滑动关闭 sheet：fast-release spring。 */
export const SHEET_DISMISS_SWIPE_SPRING = /* @__PURE__ */ springRole(
  'sheetDismissSwipe',
  {
    response: 0.3441442326,
    dampingRatio: 0.8,
  } as const,
);

// ---- Alerts / action sheets / menus --------------------------------------

/** Alert 出现：fade in + scale 1.2 → 1。 */
export const ALERT_PRESENT_SPRING = {
  mass: 1,
  stiffness: 522.35,
  damping: 45.71,
} as const;

/** Alert 关闭：同一个 spring，仅 opacity。 */
export const ALERT_DISMISS_SPRING = {
  mass: 1,
  stiffness: 522.35,
  damping: 45.71,
} as const;

/** Action sheet 出现：同 alert。 */
export const ACTION_SHEET_PRESENT_SPRING = {
  mass: 1,
  stiffness: 522.35,
  damping: 45.71,
} as const;

/** Action sheet 关闭：同 alert。 */
export const ACTION_SHEET_DISMISS_SPRING = {
  mass: 1,
  stiffness: 522.35,
  damping: 45.71,
} as const;

/** UIMenu 打开（可跟手）。 */
export const MENU_OPEN_SPRING = /* @__PURE__ */ springRole('menuOpen', {
  response: 0.32,
  dampingRatio: 0.8,
} as const);

/** UIMenu 关闭（点外部）。 */
export const MENU_CLOSE_SPRING = /* @__PURE__ */ springRole('menuClose', {
  response: 0.35,
  dampingRatio: 0.85,
} as const);

/** 子菜单就地打开。 */
export const SUB_MENU_OPEN_SPRING = /* @__PURE__ */ springRole('subMenuOpen', {
  response: 0.4,
  dampingRatio: 0.85,
} as const);

/** 从子菜单返回。 */
export const SUB_MENU_BACK_SPRING = /* @__PURE__ */ springRole('subMenuBack', {
  response: 0.4,
  dampingRatio: 1,
} as const);

/** Context menu 长按提交后的预览抬升。 */
export const CONTEXT_MENU_LIFT_SPRING = /* @__PURE__ */ springRole(
  'contextMenuLift',
  {
    response: 0.32,
    dampingRatio: 0.8,
  } as const,
);

/** Context menu 关闭。 */
export const CONTEXT_MENU_DISMISS_SPRING = /* @__PURE__ */ springRole(
  'contextMenuDismiss',
  {
    response: 0.35,
    dampingRatio: 0.85,
  } as const,
);

/** Context menu 菜单出现 / 预览阴影。 */
export const CONTEXT_MENU_MORPH_SPRING = /* @__PURE__ */ springRole(
  'contextMenuMorph',
  {
    response: 0.3,
    dampingRatio: 0.8,
  } as const,
);

/** UIKit 在 Reduce Motion 下播放的菜单 spring（仅作参考，永不播放）。 */
export const MENU_REDUCED_MOTION_SPRING = {
  response: 0.4,
  dampingRatio: 1,
} as const;

// ---- Controls -------------------------------------------------------------

/** UISwitch 拇指 off↔on 移动（switch 表的 `travel` 读这一行）。 */
export const SWITCH_THUMB_MOVE_SPRING = {
  response: 0.3,
  dampingRatio: 1,
} as const;

// ---- System ---------------------------------------------------------------

/** 键盘 frame 动画（show/hide 相同）：临界，response 0.2667s。 */
export const KEYBOARD_SPRING = {
  mass: 1,
  stiffness: 555.0265,
  damping: 47.118,
} as const;

/** Banner / toast 从顶边滑入（GUESS，待 M-T1 测量）。 */
export const BANNER_SPRING = {mass: 3, stiffness: 1000, damping: 500} as const;

/** UISlider 松手：朝松手动量投影的 0.4 处吸附。 */
export const SLIDER_RELEASE_SPRING = /* @__PURE__ */ springRole(
  'sliderRelease',
  {response: 0.4, dampingRatio: 1} as const,
);

/** UISlider 按下抬升。 */
export const SLIDER_LIFT_SPRING = /* @__PURE__ */ springRole('sliderLift', {
  response: 0.215,
  dampingRatio: 0.6,
} as const);

/** UISlider 抬升结束回弹。 */
export const SLIDER_DROP_SPRING = /* @__PURE__ */ springRole('sliderDrop', {
  response: 0.5,
  dampingRatio: 0.7,
} as const);

/** 所有 spring，按行名：既有读者使用的表。 */
export const springs = {
  settle: SETTLE_SPRING,
  quickChange: QUICK_CHANGE_SPRING,
  emphasis: EMPHASIS_SPRING,
  fingerTracking: FINGER_TRACKING_SPRING,
  stateChange: STATE_CHANGE_SPRING,
  directChange: DIRECT_CHANGE_SPRING,
  timedChange: TIMED_CHANGE_SPRING,
  viewChange: VIEW_CHANGE_SPRING,
  navigationPush: NAVIGATION_PUSH_SPRING,
  navigationPop: NAVIGATION_POP_SPRING,
  navigationInteractivePopFinish: NAVIGATION_INTERACTIVE_POP_FINISH_SPRING,
  navigationBarElements: NAVIGATION_BAR_ELEMENTS_SPRING,
  sheetPresent: SHEET_PRESENT_SPRING,
  sheetDismiss: SHEET_DISMISS_SPRING,
  sheetDetent: SHEET_DETENT_SPRING,
  sheetReleaseFast: SHEET_RELEASE_FAST_SPRING,
  sheetDismissSwipe: SHEET_DISMISS_SWIPE_SPRING,
  alertPresent: ALERT_PRESENT_SPRING,
  alertDismiss: ALERT_DISMISS_SPRING,
  actionSheetPresent: ACTION_SHEET_PRESENT_SPRING,
  actionSheetDismiss: ACTION_SHEET_DISMISS_SPRING,
  menuOpen: MENU_OPEN_SPRING,
  menuClose: MENU_CLOSE_SPRING,
  subMenuOpen: SUB_MENU_OPEN_SPRING,
  subMenuBack: SUB_MENU_BACK_SPRING,
  contextMenuLift: CONTEXT_MENU_LIFT_SPRING,
  contextMenuDismiss: CONTEXT_MENU_DISMISS_SPRING,
  contextMenuMorph: CONTEXT_MENU_MORPH_SPRING,
  menuReducedMotion: MENU_REDUCED_MOTION_SPRING,
  switchThumbMove: SWITCH_THUMB_MOVE_SPRING,
  keyboard: KEYBOARD_SPRING,
  banner: BANNER_SPRING,
  sliderRelease: SLIDER_RELEASE_SPRING,
  sliderLift: SLIDER_LIFT_SPRING,
  sliderDrop: SLIDER_DROP_SPRING,
} as const;

/** 只有这些 spring 是 motion role（spec:AST-094 FR4 命名的）。 */
const SPRING_ROLES = {
  fingerTracking: FINGER_TRACKING_SPRING,
  emphasis: EMPHASIS_SPRING,
  settle: SETTLE_SPRING,
  quickChange: QUICK_CHANGE_SPRING,
  viewChange: VIEW_CHANGE_SPRING,
  timedChange: TIMED_CHANGE_SPRING,
  stateChange: STATE_CHANGE_SPRING,
  directChange: DIRECT_CHANGE_SPRING,
  menuOpen: MENU_OPEN_SPRING,
  menuClose: MENU_CLOSE_SPRING,
  subMenuOpen: SUB_MENU_OPEN_SPRING,
  subMenuBack: SUB_MENU_BACK_SPRING,
  sheetDismissSwipe: SHEET_DISMISS_SWIPE_SPRING,
  contextMenuLift: CONTEXT_MENU_LIFT_SPRING,
  contextMenuDismiss: CONTEXT_MENU_DISMISS_SPRING,
  contextMenuMorph: CONTEXT_MENU_MORPH_SPRING,
  sliderRelease: SLIDER_RELEASE_SPRING,
  sliderLift: SLIDER_LIFT_SPRING,
  sliderDrop: SLIDER_DROP_SPRING,
};

/** 把角色 spring 注册为内部 motion role（幂等）。 */
export function registerSpringsTable(): void {
  registerMotionTable('springs', SPRING_ROLES, {
    roles: Object.keys(SPRING_ROLES),
  });
}
