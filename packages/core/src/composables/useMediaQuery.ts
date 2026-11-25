// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useMediaQuery.ts

/**
 * @file useMediaQuery.ts
 * @output useMediaQuery
 * @position 响应式断点/媒体查询的可组合封装。SSR 安全，同一 query 的所有调用方
 *   共享一个监听器。
 *
 * 官方语义：通过 `useSyncExternalStore` 订阅 `window.matchMedia`；同一 query
 *   全局只有一份 watch（`Map` 计数，最后一个读者离开时停止）；window 没有
 *   `matchMedia`（如测试 DOM）时返回 `serverDefault`。
 *
 * 语义差异（Vue ↔ React / SSR 首帧）：
 * - SSR 期间返回 `serverDefault`，且不触碰 window（订阅只在 `onMounted` 后建立）；
 *   客户端首帧在 setup 阶段也返回 `serverDefault`（Vue 无法在 setup 同步读
 *   matchMedia 而不破坏 SSR 安全），`onMounted` 立即校正为真实值。这与官方
 *   `useSyncExternalStore` 在 hydration 后立即给出 client snapshot 的效果等价
 *   （首帧 markup 用服务端默认值，随后一次更新）；差异是纯 CSR 首帧也先取默认值，
 *   调用方应传与实际环境相符的 `serverDefault` 以避免闪烁（官方同样的建议）。
 * - `query` 接受 `MaybeRefOrGetter`，query 变化时自动退订/重订。
 * - 返回只读 `Ref<boolean>`（模板自动解包）。
 */

import {
  computed,
  getCurrentScope,
  onMounted,
  onScopeDispose,
  readonly,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {watchMediaQuery} from './mediaQuery';

interface SharedWatch {
  readers: Set<() => void>;
  stop: () => void;
}

const watches = new Map<string, SharedWatch>();

function subscribeToQuery(query: string, reader: () => void): () => void {
  // 没有 matchMedia 的 DOM（如测试 DOM）没有可监听的东西。
  if (typeof window.matchMedia !== 'function') {
    return () => {};
  }
  let watch = watches.get(query);
  if (watch == null) {
    const readers = new Set<() => void>();
    const stop = watchMediaQuery(window, query, () => {
      for (const each of Array.from(readers)) {
        each();
      }
    });
    watch = {readers, stop};
    watches.set(query, watch);
  }
  const entry = watch;
  entry.readers.add(reader);
  return () => {
    entry.readers.delete(reader);
    if (entry.readers.size === 0 && watches.get(query) === entry) {
      entry.stop();
      watches.delete(query);
    }
  };
}

/**
 * SSR 安全的媒体查询。
 *
 * @param query - CSS 媒体查询字符串
 * @param serverDefault - SSR 期间返回的值。可传服务端提示（如由 User-Agent
 *   推导）以避免布局闪烁。
 *
 * @example
 * ```ts
 * const isMobile = useMediaQuery('(max-width: 768px)');
 * const isMobile = useMediaQuery('(max-width: 768px)', defaultIsMobile);
 * ```
 */
export function useMediaQuery(
  query: MaybeRefOrGetter<string>,
  serverDefault = false,
): Readonly<Ref<boolean>> {
  const matches = shallowRef(serverDefault);
  const currentQuery = computed(() => toValue(query));

  const read = (): boolean => {
    const q = currentQuery.value;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return serverDefault;
    }
    return window.matchMedia(q).matches;
  };

  let unsubscribe: (() => void) | null = null;
  let isMounted = false;

  const subscribe = (): void => {
    unsubscribe?.();
    unsubscribe = null;
    if (!isMounted) {
      return;
    }
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    matches.value = read();
    unsubscribe = subscribeToQuery(currentQuery.value, () => {
      matches.value = read();
    });
  };

  onMounted(() => {
    isMounted = true;
    subscribe();
  });

  watch(currentQuery, subscribe, {flush: 'post'});

  if (getCurrentScope() != null) {
    onScopeDispose(() => {
      isMounted = false;
      unsubscribe?.();
      unsubscribe = null;
    });
  }

  return readonly(matches) as Readonly<Ref<boolean>>;
}
