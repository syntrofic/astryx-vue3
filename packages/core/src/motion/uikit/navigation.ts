// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/navigation.ts（87 行，数值逐字）

/**
 * @file uikit/navigation.ts
 * @input 无
 * @output `navigation`（UINavigationController 的 push/pop 几何、初始速度、
 *   dimming、transition 时钟、交互式 pop 的完成规则）与 `registerNavigationTable`
 * @position UIKit 常量表的 navigation 域（motion/uikit）；其 spring 是
 *   `springs.navigationPush/.navigationPop/.navigationInteractivePopFinish/
 *   .navigationBarElements`。
 */

import {registerMotionTable} from '../roles';

export const navigation = {
  /** push/pop spring 以适应/秒的速度开始（402pt 卡上 3527pt/s），不是从静止。 */
  pushVelocity: 8.773,
  /** 下层卡片的终点（容器宽度比例）：0 → −0.3W。 */
  parallax: -0.3,
  /** 下层卡片上的 dimming：黑色 alpha，opacity 0 → 1。 */
  dimmingAlpha: 0.1,
  /** transition context 的时长，ms；只给完成回调定时，不给卡片。 */
  transitionMs: 350,
  /** 交互式 pop：progress + 该值 × velocity 超过阈值即完成（秒）。 */
  interactivePopFinishProjection: 0.35,
  /** 投影后必须超过的进度才完成 pop（0.475 静止释放会取消）。 */
  interactivePopFinishThreshold: 0.5,
} as const;

/** 注册本表（无 role；自身注册，幂等）。 */
export function registerNavigationTable(): void {
  registerMotionTable('navigation', navigation);
}

registerNavigationTable();
