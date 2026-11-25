// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useScrollLock.ts

/**
 * @file useScrollLock.ts
 * @output useScrollLock
 * @position 模态层背后锁定页面滚动。Dialog / BottomSheet / Drawer / Lightbox /
 *   MobileNav 依赖。
 *
 * 官方语义（保留）：
 * - 页面保持当前滚动偏移，锁定/解锁不跳动。
 * - 经典滚动条的 gutter 保持占位，页面不横向跳动（见 scrollbarGutter.ts）。
 * - `overflow: hidden` + `overscroll-behavior-y: none`（后者同时阻止 Chrome
 *   Android 的下拉刷新）通过共享认领栈写入，多锁叠加、任意顺序释放都正确；
 *   最后一个 holder 释放后才解除。
 * - 计数在模块级共享：多个覆盖层同时打开时页面保持锁定。
 *
 * - 粗指针环境拦住会滚动背景的一指平移，保留表面内部滚动和捏合缩放。
 */

import {onBeforeUnmount, onMounted, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {
  claimRootScrollStyle,
  reportScrollLock,
} from './rootScrollStyles';
import {holdScrollbarGutter, type ScrollbarGutterHold} from './scrollbarGutter';
import {holdPageScroll} from './gestures/pageHold';
import {isPageZoomedIn, isPanAbsorbedBeforePage} from './scrollLockTouchGuard';
import {sharedState} from '../utils/sharedRealm';

interface ActiveLock {
  releaseRootStyle: () => void;
  releasePageHold: () => void;
  gutter: ScrollbarGutterHold;
}

// 所有副本共享一把锁：count > 0 时页面保持锁定。
const lock = sharedState<{
  count: number;
  active: ActiveLock | null;
}>('hooks/use-scroll-lock/vue-lock', 1, () => ({count: 0, active: null}));

/**
 * 在 `isLocked` 为 true 期间锁定页面滚动。
 *
 * @example
 * ```ts
 * useScrollLock(() => props.isOpen);
 * ```
 */
export function useScrollLock(isLocked: MaybeRefOrGetter<boolean>): void {
  let release: (() => void) | null = null;

  const acquire = (): void => {
    if (release != null) {
      return;
    }
    if (typeof document === 'undefined') {
      return;
    }
    if (lock.count === 0) {
      // hold 在锁写样式之前测量，因此锁自身不强制布局；settle 与下方样式一起写。
      const gutter = holdScrollbarGutter(document.documentElement);
      // `overscroll-behavior-y: none` 同时阻止浏览器自己的下拉刷新在覆盖层后
      // 重载页面。
      const releaseRootStyle = claimRootScrollStyle({
        overflow: 'hidden',
        overscrollBehaviorY: 'none',
      });
      const doc = document;
      const releasePageHold = holdPageScroll(doc, (origin, dx, dy) =>
        !isPageZoomedIn(doc) && !isPanAbsorbedBeforePage(origin, dx, dy),
      );
      gutter.settle();
      lock.active = {releaseRootStyle, releasePageHold, gutter};
    }

    lock.count += 1;
    reportScrollLock(1);
    release = () => {
      if (release == null) {
        return;
      }
      release = null;
      lock.count -= 1;
      reportScrollLock(-1);
      if (lock.count !== 0 || lock.active == null) {
        return;
      }
      const active = lock.active;
      lock.active = null;
      active.releasePageHold();
      active.releaseRootStyle();
      active.gutter.release();
    };
  };

  // 客户端：挂载后按当前值获取；值变化时获取/释放。
  onMounted(() => {
    if (toValue(isLocked)) {
      acquire();
    }
  });
  watch(
    () => toValue(isLocked),
    locked => {
      if (locked) {
        acquire();
      } else {
        release?.();
      }
    },
    {flush: 'post'},
  );
  onBeforeUnmount(() => {
    release?.();
  });
}
