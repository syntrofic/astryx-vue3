// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/swipeActions.ts（142 行，数值逐字）

/**
 * @file uikit/swipeActions.ts
 * @input 无
 * @output `swipeActions`：swipe-action 行的 claim、UIKit 阈值、tracking/settle
 *   spring、以及决定释放落点的速度与位置
 * @position UIKit 常量表的 swipe-actions 域（motion/uikit）；长度 pt，spring
 *   保持 UIKit 被读取时的 vocabulary（`toSpring` 归一化）。
 */

export const swipeActions = {
  /** 行从浏览器抢走触摸的横向位移：8px（WebKit 约 10px 才提交 scroll）。 */
  claim: 8,
  /** UIKit 自己的 swipe 起始手指位移（`_hysteresis` = 25）。 */
  hysteresis: 25,
  /** 跟手 spring：按住的行一对手指（无 spring）；确认后按它跑向确认偏移。 */
  tracking: {mass: 2, stiffness: 200, damping: 100},
  /** 松手后的 settle：同一 spring，用行的呈现速度（不是手指速度）作初速。 */
  settle: {mass: 2, stiffness: 200, damping: 100},
  /** 慢释放的落点：超过 open 宽度的该比例即打开，否则关闭。 */
  openFraction: 0.5,
  /** 至少这么快（pt/s）的释放按方向走（flick 永不触发 action）。 */
  releaseVelocity: 48,
  /** 完整 swipe 确认处：比行远端短 confirmInset。 */
  confirmInset: 29,
  /** 从 open 宽度向确认偏移再拖过的比例才确认（在手指位移上判定）。 */
  confirmFraction: 0.69,
  /** action 触发、行飞出时越过行边缘的距离。 */
  slideOutOvershoot: 24,
} as const;
