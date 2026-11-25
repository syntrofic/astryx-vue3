// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/scroll.ts（125 行，数值逐字）

/**
 * @file uikit/scroll.ts
 * @input 无（纯数据）
 * @output `scroll`（UIScrollView 的减速率、橡皮筋系数、回弹 spring、
 *   delaysContentTouches、scroll-to-top 速率）、`DELAYS_CONTENT_TOUCHES_MS`、
 *   `registerScrollTable`
 * @position UIKit 常量表的 scroll 域（motion/uikit）；被 motion 数学与组件读取。
 *
 * 每个叶子的 `@source` 见官方源文件（苹果文档 / WWDC / WebKit / iOS 26.2 实测 /
 * GUESS + 测量任务）。数值单位：长度 pt（= CSS px），时长 ms。
 */

import {registerMotionTable} from '../roles';

/** `scroll.delaysContentTouchesMs` 的值，单独导出供按压时钟读取（不打包整表）。 */
export const DELAYS_CONTENT_TOUCHES_MS = 150;

export const scroll = {
  decelerationRate: {
    /**
     * 常规减速：速度每毫秒乘以该值（连续指数，UIScrollView 保存 ln r =
     * −0.002002）。滚动视图自己的松手目标 = v · r ÷ (1 − r)（WWDC18 803 的
     * projection 函数），误差 1% 内。
     */
    normal: 0.998,
    /** 快速减速（`UIScrollView.DecelerationRate.fast`）。 */
    fast: 0.99,
  },
  rubberBand: {
    /**
     * b = (1 − 1 ÷ (x·c ÷ d + 1))·d 中的 c，d 为该轴上的滚动视图尺寸，
     * x 为手指越过边缘的距离（pan 的 10pt hysteresis 之后）。
     */
    coefficient: 0.55,
  },
  /** 越界释放后把内容弹回边缘、并接住撞边的 coast 的 spring（其速度交给它）。 */
  bounce: {duration: 0.5, bounce: 0},
  /**
   * `delaysContentTouches`：滚动视图按住触摸-down 多久来决定是否为滚动
   * （快速滚动不闪高亮），ms。
   */
  delaysContentTouchesMs: DELAYS_CONTENT_TOUCHES_MS,
  /**
   * 状态栏点击回到顶部：不是 spring，而是一个每毫秒衰减率
   * e^(−0.0097) 的 decay（任何距离约 1.6s），静止点是顶部。
   */
  scrollToTopRate: 0.99035,
} as const;

/** 注册本表（`spec:AST-094` FR4 不命名其任何值，故无 role；幂等）。 */
export function registerScrollTable(): void {
  registerMotionTable('scroll', scroll, {
    // 触摸仲裁，不是 motion。
    exclude: ['delaysContentTouchesMs'],
  });
}
