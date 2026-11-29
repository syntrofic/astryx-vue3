// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/tableRuntime.ts（224 行，几何部分）。

/**
 * @file tableGeometry.ts
 * @input Table 自有的 viewport / body 元素、窗口化是否启用、是否读 inline 位置
 * @output 稳定的 Table 几何快照（视口高度、滚动位置、body 起点、是否已测量）
 * @position Table 窗口化的父级运行时：在 `useScrollableArea` 已测量的 viewport 上
 *   订阅共享几何失效通知，不额外安装 scroll 监听器或观察器。
 *
 * 语义与官方一致：
 * - 一次 scroll 只改变 scrollTop；没有 content/layout invalidation 且已测量时
 *   只读 scrollTop（以及列窗口化需要的 scrollLeft）；
 * - 尺寸 / 字体 / 外层 class/style 变化带来 layout invalidation，重读全部几何；
 * - viewport 高度 <= 0（隐藏 / 未布局 / jsdom）时不发布快照：保持「未测量」，
 *   Table 侧退回**全量渲染**（本仓库对 jsdom 无布局环境的显式 fallback 策略）。
 *
 * 与官方差异：官方 `createTableRuntime` 是命令式对象 + `useSyncExternalStore`；
 * Vue 版是 `shallowRef` 快照 + 订阅（快照只在字段变化时替换，避免渲染环）。
 */

import {onBeforeUnmount, shallowRef, watch, type ComputedRef, type Ref} from 'vue';
import {subscribeScrollGeometry} from '../../../composables/scrollGeometrySubscriptions';
import {releaseTemporaryFocus} from '../../../utils/focusReturn';

export interface TableGeometrySnapshot {
  readonly viewportHeight: number;
  readonly scrollTop: number;
  readonly scrollHeight: number;
  readonly startOffset: number;
  readonly isMeasured: boolean;
  /** Inline viewport size, measured with the block axis. */
  readonly viewportWidth: number;
  /**
   * Logical inline scroll distance from the inline start, also in right-to-left
   * tables. It is read only while an inline subscriber exists, otherwise 0.
   */
  readonly scrollLeft: number;
  /** Increments on each content or layout invalidation; a scroll keeps it. */
  readonly revision: number;
  /** Increments on each size, font, or outer class or style change. */
  readonly layoutRevision: number;
}

export const EMPTY_TABLE_GEOMETRY: TableGeometrySnapshot = {
  viewportHeight: 0,
  scrollTop: 0,
  scrollHeight: 0,
  startOffset: 0,
  isMeasured: false,
  viewportWidth: 0,
  scrollLeft: 0,
  revision: 0,
  layoutRevision: 0,
};

export interface UseTableGeometryOptions {
  viewport: Ref<HTMLElement | null>;
  body: Ref<HTMLElement | null>;
  /** 窗口化（行或列）是否可能启用；未启用时不安装订阅。 */
  enabled: ComputedRef<boolean>;
  /** 列窗口化是否启用：只有它读 inline 位置。 */
  readInline: ComputedRef<boolean>;
}

function geometryEqual(
  a: TableGeometrySnapshot,
  b: TableGeometrySnapshot,
): boolean {
  return (
    a.viewportHeight === b.viewportHeight &&
    a.scrollTop === b.scrollTop &&
    a.scrollHeight === b.scrollHeight &&
    a.startOffset === b.startOffset &&
    a.isMeasured === b.isMeasured &&
    a.viewportWidth === b.viewportWidth &&
    a.scrollLeft === b.scrollLeft &&
    a.revision === b.revision &&
    a.layoutRevision === b.layoutRevision
  );
}

/**
 * 在 Table 自有的 viewport / body 上维护窗口化所需的几何快照。
 */
export function useTableGeometry({
  viewport,
  body,
  enabled,
  readInline,
}: UseTableGeometryOptions): Ref<TableGeometrySnapshot> {
  const snapshot = shallowRef<TableGeometrySnapshot>(EMPTY_TABLE_GEOMETRY);

  let teardown: (() => void) | null = null;
  let trackedViewport: HTMLElement | null = null;

  // 官方 `tableRuntime.setViewport`：viewport 更换/断开时，若焦点岛曾把临时
  // tab stop 交给它（`focusForLastInputTemporarily`），断开后释放该临时 tab stop。
  function releaseViewportIfDisconnected(el: HTMLElement | null): void {
    if (el == null) return;
    queueMicrotask(() => {
      if (!el.isConnected) {
        releaseTemporaryFocus(el);
      }
    });
  }

  function publish(next: TableGeometrySnapshot): void {
    if (!geometryEqual(snapshot.value, next)) {
      snapshot.value = next;
    }
  }

  function setup(): void {
    teardown?.();
    teardown = null;
    const el = viewport.value;
    if (trackedViewport != null && trackedViewport !== el) {
      releaseViewportIfDisconnected(trackedViewport);
    }
    trackedViewport = null;
    if (typeof window === 'undefined') {
      return;
    }
    const section = body.value;
    if (!enabled.value || el == null || section == null) {
      return;
    }
    trackedViewport = el;

    let measuredViewport: HTMLElement | null = null;

    const refresh = (
      hasContentInvalidation = false,
      hasLayoutInvalidation = false,
    ) => {
      const current = snapshot.value;
      // 普通 scroll 只改变 scrollTop：没有失效标记、已测量且同一个 viewport 时
      // 只读滚动位置。
      if (
        !hasContentInvalidation &&
        !hasLayoutInvalidation &&
        current.isMeasured &&
        measuredViewport === el
      ) {
        const scrollTop = el.scrollTop;
        const scrollLeft = readInline.value
          ? Math.abs(el.scrollLeft)
          : current.scrollLeft;
        if (
          scrollTop !== current.scrollTop ||
          scrollLeft !== current.scrollLeft
        ) {
          publish({...current, scrollTop, scrollLeft});
        }
        return;
      }
      if (!el.isConnected || !section.isConnected) {
        return;
      }
      const viewportHeight = el.clientHeight;
      if (viewportHeight <= 0) {
        // 隐藏 / 无布局（jsdom）：保持「未测量」，Table 退回全量渲染。
        return;
      }
      const scrollTop = el.scrollTop;
      const next: TableGeometrySnapshot = {
        viewportHeight,
        scrollTop,
        scrollHeight: el.scrollHeight,
        startOffset:
          section.getBoundingClientRect().top -
          el.getBoundingClientRect().top +
          scrollTop -
          el.clientTop,
        isMeasured: true,
        viewportWidth: el.clientWidth,
        scrollLeft: readInline.value ? Math.abs(el.scrollLeft) : 0,
        revision:
          current.revision +
          (hasContentInvalidation || hasLayoutInvalidation ? 1 : 0),
        layoutRevision:
          current.layoutRevision + (hasLayoutInvalidation ? 1 : 0),
      };
      measuredViewport = el;
      publish(next);
    };

    teardown = subscribeScrollGeometry(el, refresh);
    // 订阅建立前 `useScrollableArea` 的首测可能已经发布过；主动读一次。
    refresh(true, true);
  }

  watch([viewport, body, enabled, readInline], setup, {flush: 'post'});
  onBeforeUnmount(() => {
    teardown?.();
    teardown = null;
    releaseViewportIfDisconnected(trackedViewport);
    trackedViewport = null;
  });

  return snapshot;
}
