// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useSettledOpen.ts

/**
 * @file useSettledOpen.ts（BottomSheet 内部副本）
 * @input requested（调用方要求打开的 prop）/ current（本次渲染真正打开的态）/ none
 * @output settled（服务端就打开的那个值，直到水合后首次变化或 release）+ release
 * @position Dialog / Drawer / BottomSheet / BottomSheetSwitcher 共用逻辑；
 *   官方是一个共享 hook，Vue 版组件目录之间只能 import 对方 index.ts 的公开导出，
 *   因此按目录复制同一份最小实现（逐行同义）。
 *
 * 语义：服务端就打开的遮罩层在水合前只能渲染关闭态；它毕竟是「页面加载时就在」
 * 的层，水合后首次打开不播入场动画。之后的打开照常动画。
 */

import {shallowRef, watch, type Ref} from 'vue';
import {useIsHydrating} from '../../composables/useIsHydrating';

export interface SettledOpenReturn<T> {
  readonly settled: Ref<T>;
  /** 释放「静默打开」：层自己的入场 transition 结束后调用。 */
  release: () => void;
}

/**
 * @param requested 调用方要求打开的（`isOpen` prop，或 switcher 的 `activeSheet`）
 * @param current 本次渲染真正打开的态（水合后）
 * @param none 表示「没有打开」的值（`false` 或 `null`）
 */
export function useSettledOpen<T>(
  requested: () => T,
  current: () => T,
  none: T,
): SettledOpenReturn<T> {
  const isHydrating = useIsHydrating();
  const settled = shallowRef<T>(isHydrating.value ? requested() : none);

  watch(
    [settled, current, isHydrating] as const,
    () => {
      if (settled.value !== none && !isHydrating.value && current() !== settled.value) {
        settled.value = none;
      }
    },
    {flush: 'post'},
  );

  return {
    settled,
    release: () => {
      settled.value = none;
    },
  };
}
