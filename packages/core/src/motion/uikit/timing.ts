// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/timing.ts（226 行，数值逐字）

/**
 * @file uikit/timing.ts
 * @input 无（纯数据）
 * @output `timing`（按压时钟、Core Animation 命名曲线、键盘通知时长、Reduce
 *   Motion 交叉淡化）、`press`、`reducedMotionCrossFade`、registerTimingTable、
 *   registerReducedMotionCrossFade
 * @position UIKit 常量表的 timing 域（motion/uikit）
 *
 * 时长单位 ms（与 pointer 事件时间戳一致）；曲线是三次贝塞尔控制点。
 * `@source` 见官方源文件（苹果文档 / iOS 26.2 实测 / GUESS + 测量任务）。
 */

import {registerMotionTable} from '../roles';

/** 触摸按压时钟（单独导出，避免只读一个时钟就打包整表）。 */
export const press = {
  /** 认为按压成立后的高亮起始：0，接受触摸的当帧绘制。 */
  highlightInMs: 0,
  /** 在起始延迟前松开的 tap 仍以全强度闪烁这么久。 */
  flashMs: 100,
  /** 松手后的高亮淡出（Core Animation deselect 交叉淡化；仅参考）。 */
  highlightOutMs: 200,
  /** 松手后的淡出曲线（GUESS，待 M-PR1）。 */
  highlightOutCurve: [0, 0, 0.2, 1],
  /** 滚动这么近的 scroller 上触摸改为刹车。 */
  scrollBrakeMs: 150,
  /** UIButton（filled）松手：label 交叉淡化与背景色都 0.25s on curves.move。 */
  buttonReleaseMs: 250,
} as const;

/** Reduce Motion 交叉淡化（animator 只读它，不打包整表）。 */
export const reducedMotionCrossFade = {
  /** 交叉淡化时长，ms（design:reduced-motion DR2 上限 200ms）。 */
  durationMs: 200,
  /** `easeInEaseOut`：UIKit 默认曲线。 */
  curve: [0.42, 0, 0.58, 1],
} as const;

const {durationMs: reducedMotionCrossFadeMs, curve: move} =
  reducedMotionCrossFade;

export const timing = {
  press,
  curves: {
    /** CAMediaTimingFunctionName.default。 */
    viewChange: [0.25, 0.1, 0.25, 1],
    /** Reduce Motion 淡出的曲线（见 reducedMotionCrossFade 的来源）。 */
    move,
    /** easeIn。 */
    exit: [0.42, 0, 1, 1],
    /** easeOut。 */
    entrance: [0, 0, 0.58, 1],
  },
  /** `UINavigationController.hideShowBarDuration`，ms。 */
  navigationBarHideShowMs: 200,
  /** 键盘通知报告的时长（show/hide 相同），ms。 */
  keyboardNotificationMs: 383.3,
  /** Core Animation 隐式动画时长，ms。 */
  stateChangeMs: 250,
  reducedMotionCrossFadeMs,
} as const;

/** 把 spec:AST-094 FR4 命名的 spring / duration / curve 注册为内部 motion role（幂等）。 */
export function registerTimingTable(): void {
  registerMotionTable('timing', timing, {
    // 触摸仲裁、不可拉长的 Reduce Motion 淡出、键盘自己的时序：都不是 motion role。
    exclude: [
      'press.scrollBrakeMs',
      'reducedMotionCrossFadeMs',
      'keyboardNotificationMs',
    ],
    roles: [
      'stateChangeMs',
      'curves.viewChange',
      'curves.exit',
      'curves.entrance',
      'curves.move',
    ],
  });
}

// 淡化曲线的表路径，供 registerReducedMotionCrossFade 用。
const reducedMotionCrossFadeRoles = {curves: {move}};

/** 只把 Reduce Motion 淡出的曲线注册为角色 `timing.curves.move`（幂等）。 */
export function registerReducedMotionCrossFade(): void {
  registerMotionTable('timing', reducedMotionCrossFadeRoles, {
    roles: ['curves.move'],
  });
}
