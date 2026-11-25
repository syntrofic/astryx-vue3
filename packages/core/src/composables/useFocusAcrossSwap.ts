// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/useFocusAcrossSwap.ts（64 行）

/**
 * @file useFocusAcrossSwap.ts
 * @input 无（返回一对「挂载前 / 卸载后」钩子）
 * @output `useFocusAcrossSwap`：元素类型随 prop 变化（禁用链接行：router 组件
 *   ↔ 原生 `<a>`）被替换时，把焦点交给新元素
 * @position 内部 composable；Item 的链接行（RowAnchor）使用。
 *
 * 官方语义：只有「旧节点已从文档移除 + 焦点已掉到页面（activeElement 为
 * null/body）」时才迁移焦点；同样的节点被 detach/re-attach（React Activity、
 * Vue 的 v-if 重挂）时不能把用户已经移走的焦点拉回来。
 *
 * Vue 映射：React 的 ref cleanup 在旧节点移除前运行，能读到 activeElement；
 * Vue 的模板 ref 回调没有对称的 cleanup。因此在 `isDisabled` 变化时（元素类型
 * 即将替换的唯一触发点）用 watch 记录旧节点是否聚焦，等 DOM 更新完成后（flush:
 * 'post'）再判定并迁移。
 */

import {nextTick, onBeforeUnmount, watch, type Ref} from 'vue';

export interface UseFocusAcrossSwapOptions {
  /** 现有元素 ref（模板 ref 或 `shallowRef`）。 */
  el: Ref<HTMLElement | null>;
  /** 替换前一刻的旧元素（由调用方在 flush:'pre' 阶段写入）。 */
  outgoing: Ref<HTMLElement | null>;
}

/**
 * 在 `trigger` 变化（元素类型替换）前后迁移焦点。
 *
 * @param el 行根元素 ref
 * @param trigger 触发替换的响应式源（如 `() => props.isDisabled`）
 */
export function useFocusAcrossSwap(
  el: Ref<HTMLElement | null>,
  trigger: () => unknown,
): void {
  let outgoing: HTMLElement | null = null;
  let wasFocused = false;

  const stop = watch(
    trigger,
    () => {
      const node = el.value;
      // 官方：`document.activeElement === node` 时记住旧节点。
      wasFocused =
        typeof document !== 'undefined' &&
        node != null &&
        document.activeElement === node;
      outgoing = node;
      void nextTick(() => {
        const previous = outgoing;
        outgoing = null;
        const next = el.value;
        if (!wasFocused || previous == null || next == null) {
          wasFocused = false;
          return;
        }
        wasFocused = false;
        const doc = typeof document !== 'undefined' ? document : null;
        if (doc == null) return;
        const focusFell =
          doc.activeElement === null || doc.activeElement === doc.body;
        if (previous !== next && !previous.isConnected && focusFell) {
          next.focus();
        }
      });
    },
    {flush: 'pre'},
  );

  onBeforeUnmount(stop);
}
