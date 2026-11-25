// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/coarsePointer.ts + src/utils/touchQueries.ts

/**
 * @file mediaQuery.ts
 * @output TOUCH_QUERY / matchesMediaQuery / watchMediaQuery / isCoarsePointer /
 *   watchCoarsePointer
 * @position 无框架依赖的媒体查询原语：useMediaQuery、pressFeedback 与
 *   touchPresentation 系逻辑共用的同一份判定（官方把 TOUCH_QUERY 放在
 *   touchQueries.ts、把 watch 函数放在 coarsePointer.ts）。
 *
 * 语义差异：官方 coarsePointer.ts 同时导出与 React 无关的纯函数，Vue 版行为
 * 逐行一致；`view` 参数保留（iframe / Document PiP 需要读各自的 window）。
 */

/** 主指针为 coarse（触摸）的媒体查询。 */
export const TOUCH_QUERY = '(pointer: coarse)';

/**
 * `query` 现在是否在 `view` 中匹配。没有 matchMedia 的 view（如测试 DOM）
 * 一律 false。
 */
export function matchesMediaQuery(
  view: Window | null | undefined,
  query: string,
): boolean {
  return (
    typeof view?.matchMedia === 'function' && view.matchMedia(query).matches
  );
}

/**
 * 每当 `query` 在 `view` 中开始/停止匹配时，调用 `listener(新答案)`，
 * 直到调用返回的取消函数。
 */
export function watchMediaQuery(
  view: Window | null | undefined,
  query: string,
  listener: (matches: boolean) => void,
): () => void {
  if (typeof view?.matchMedia !== 'function') {
    return () => {};
  }
  const list = view.matchMedia(query);
  const onChange = (): void => listener(list.matches);
  if (typeof list.addEventListener === 'function') {
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }
  // Safari 14 之前只有旧的一对 API。
  list.addListener(onChange);
  return () => list.removeListener(onChange);
}

/** `view` 的主指针现在是否 coarse。 */
export function isCoarsePointer(view: Window | null | undefined): boolean {
  return matchesMediaQuery(view, TOUCH_QUERY);
}

/** 主指针 coarse/fine 变化时回调 `listener`，返回取消函数。 */
export function watchCoarsePointer(
  view: Window | null | undefined,
  listener: (isCoarse: boolean) => void,
): () => void {
  return watchMediaQuery(view, TOUCH_QUERY, listener);
}
