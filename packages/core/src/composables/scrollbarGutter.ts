// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/scrollbarGutter.ts

/**
 * @file scrollbarGutter.ts
 * @output holdScrollbarGutter / ScrollbarGutterHold
 * @position 滚动锁的横向抖动补偿：滚动锁会隐藏文档滚动条，经典（占空间）滚动条
 *   让出的宽度会让页面横向跳动。`scrollbar-gutter: stable` 保留 gutter（布局级，
 *   连 `position: fixed` 的 chrome 都不会动）；不支持的引擎回退到「测量后补
 *   padding」，且只在确实测到宽度变化时补。
 *
 * 语义差异：与官方逐行一致。
 */

import {claimRootScrollStyle} from './rootScrollStyles';

export interface ScrollbarGutterHold {
  /** 在锁自身的样式生效后调用一次：保留 gutter，或补掉元素增加的宽度。 */
  settle(): void;
  /** 解锁时调用：恢复本次 hold 改动的一切。 */
  release(): void;
}

const NOOP: ScrollbarGutterHold = {
  settle() {},
  release() {},
};

/** 引擎是否支持 `scrollbar-gutter: stable`。 */
function supportsScrollbarGutter(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('scrollbar-gutter', 'stable')
  );
}

/**
 * 让 `element` 的内容盒宽度保持不变，跨过一次「即将隐藏文档滚动条」的滚动锁。
 *
 * 用法（与官方一致）：在应用锁样式**之前**调用，紧接着在锁样式生效后
 * `settle()`，解锁时 `release()`。
 *
 * 覆盖式滚动条（移动端、默认 macOS）不占布局空间，此时什么都不做。
 */
export function holdScrollbarGutter(element: HTMLElement): ScrollbarGutterHold {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return NOOP;
  }

  const root = document.documentElement;
  const viewportWidth = root.clientWidth;

  // 0 表示没有可测布局（如 jsdom）。覆盖式滚动条也不占空间：没有东西可 hold。
  if (viewportWidth === 0 || window.innerWidth <= viewportWidth) {
    return NOOP;
  }

  if (supportsScrollbarGutter()) {
    let releaseGutter: (() => void) | null = null;
    return {
      settle() {
        releaseGutter ??= claimRootScrollStyle({scrollbarGutter: 'stable'});
      },
      release() {
        releaseGutter?.();
        releaseGutter = null;
      },
    };
  }

  // 没有 `scrollbar-gutter` 的引擎：现在量一次，锁样式生效后再量一次，补上
  // 增加的那部分宽度。这是唯一一条「写后读布局」的路径。
  const previousPadding = element.style.paddingRight;
  const widthBefore = element.getBoundingClientRect().width;
  let padded = false;
  let settled = false;

  return {
    settle() {
      if (settled) {
        return;
      }
      settled = true;

      const grew = element.getBoundingClientRect().width - widthBefore;
      if (grew <= 0) {
        return;
      }

      const existing =
        Number.parseFloat(window.getComputedStyle(element).paddingRight) || 0;
      element.style.paddingRight = `${existing + grew}px`;
      padded = true;
    },

    release() {
      if (padded) {
        element.style.paddingRight = previousPadding;
        padded = false;
      }
    },
  };
}
