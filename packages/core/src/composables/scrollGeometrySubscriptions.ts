// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/scrollGeometrySubscriptions.ts（49 行）。

/**
 * @file scrollGeometrySubscriptions.ts
 * @input 已被 `useScrollableArea` 测量的滚动 viewport 元素
 * @output 共享的几何失效通知（不额外安装监听器 / 观察器）
 * @position Table 窗口化在既有 viewport 上的私有桥：
 *   `useScrollableArea` 在每次全量测量与滚动后 publish，
 *   Table 的几何快照 subscribe 同一元素，避免第二个 observer。
 *
 * 语义与官方一致：一次 content invalidation 是滚动内容内的任意变化（如新挂载的行）；
 * 一次 layout invalidation 是尺寸 / 字体 / 外层 class/style 变化（可能改变已挂载内容的
 * 适配方式）；每个 layout invalidation 同时也是 content invalidation。
 *
 * 与官方差异：官方用 `sharedRealm` 让同页多份 Core 副本共享监听器表；Vue 版是模块级
 * WeakMap（单份 `@syntrofic/core` 行为一致，登记于 docs/parity/composables.md）。
 */

type GeometryListener = (
  hasContentInvalidation: boolean,
  hasLayoutInvalidation: boolean,
) => void;

const listeners = new WeakMap<HTMLElement, Set<GeometryListener>>();

export function subscribeScrollGeometry(
  viewport: HTMLElement,
  listener: GeometryListener,
): () => void {
  let set = listeners.get(viewport);
  if (set == null) {
    set = new Set();
    listeners.set(viewport, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set?.size === 0) {
      listeners.delete(viewport);
    }
  };
}

/**
 * A content invalidation is any change inside the scroll content, such as a
 * mounted row. A layout invalidation is a size, font, or outer class or style
 * change, which can change how content that is already mounted fits. Each
 * layout invalidation is also a content invalidation.
 */
export function publishScrollGeometry(
  viewport: HTMLElement,
  hasContentInvalidation = false,
  hasLayoutInvalidation = false,
): void {
  for (const listener of listeners.get(viewport) ?? []) {
    listener(
      hasContentInvalidation || hasLayoutInvalidation,
      hasLayoutInvalidation,
    );
  }
}
