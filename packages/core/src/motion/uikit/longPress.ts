// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/longPress.ts（29 行）

/**
 * @file uikit/longPress.ts
 * @input 无
 * @output `LONG_PRESS_DURATION_MS`、`LONG_PRESS_ALLOWABLE_MOVEMENT_PX`
 * @position 长按数字的唯一来源：`gestures.ts` 的 longPress 条目、`useLongPress`
 *   与 `useMenuPress` 都读这里（菜单不为整张手势表付费）。
 */

/** 手指停住多久开始长按，ms（UILongPressGestureRecognizer.minimumPressDuration）。 */
export const LONG_PRESS_DURATION_MS = 500;

/** 长按失败前手指可移动的距离，px（UILongPressGestureRecognizer.allowableMovement）。 */
export const LONG_PRESS_ALLOWABLE_MOVEMENT_PX = 10;
