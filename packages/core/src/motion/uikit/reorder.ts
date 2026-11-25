// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/reorder.ts（101 行，数值逐字）

/**
 * @file uikit/reorder.ts
 * @input `scroll`（content-touch 延迟）与 `UIKIT_GESTURES`（pan hysteresis）
 * @output `reorder`：UIKit 表格编辑态 reorder 中「reorder 控件的 claim」与
 *   「边缘 autoscroll」。两者都不是 spring/curve；行的滑线播放共享
 *   `springs.settle`。
 * @position UIKit 常量表的 reorder 域（motion/uikit）；List 的 reorder 读取。
 */

import {UIKIT_GESTURES} from './gestures';
import {scroll} from './scroll';

export const reorder = {
  claim: {
    /**
     * 按住 reorder 控件、经过滚动视图的 content-touch 延迟后 claim 拖拽；
     * 之后表格停止滚动（isScrollEnabled false）。
     */
    delayMs: scroll.delaysContentTouchesMs,
    /** claim 前交给滚动视图的移动（滚动视图 pan 的 hysteresis）。 */
    allowableMovement: UIKIT_GESTURES.pan.hysteresis.value,
  },
  autoscroll: {
    /** autoscroll 是 20ms（50Hz）一次的定时器，每次移动整数个点。 */
    tickMs: 20,
    /**
     * 采样深度：被拖行边缘（不是手指）越过滚动视图边缘多远（负数为内侧）。
     * 采样之间插值并四舍五入到整点；比最后一个采样更深就保持最后值。
     */
    depths: [-3, 6, 8, 10, 12, 16, 20, 22] as const,
    /** 每个深度的每 tick 点数：起点 100pt/s，最深 500pt/s。 */
    stepsPt: [2, 2, 3, 3, 4, 6, 8, 10] as const,
    /** 离边缘多远开始 autoscroll（第一个采样的步长）：8pt。 */
    startInset: 8,
  },
} as const;
