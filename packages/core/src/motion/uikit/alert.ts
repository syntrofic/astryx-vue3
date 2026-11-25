// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/alert.ts（43 行）

/**
 * @file uikit/alert.ts
 * @input 无
 * @output `alertController`：UIAlertController（`.alert`）如何在 actions 之间跟手
 * @position UIKit 常量表的 alert 域（motion/uikit）；其 spring 是
 *   `springs.alertPresent` / `springs.alertDismiss`。
 */

export const alertController = {
  actions: {
    /** 触摸-down 后多久高亮被触摸的 action：0（同帧）。 */
    highlightOnsetMs: 0,
    /** 手指可在 action 外多远仍保持高亮：0（1pt 外即清除）。 */
    highlightExpansion: 0,
  },
} as const;
