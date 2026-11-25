import {computed, useAttrs, type ComputedRef} from 'vue';

// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/isRenderable.ts、
// src/utils/sharedResizeObserver.ts（子集）、src/utils/mergeProps.ts（子集）

/**
 * @file chatInternals.ts
 * @output isRenderable / observeResize / focusOutline 相关与 Chat 内部 DOM 工具
 * @position Chat 家族内部共享工具（组件目录私有）。
 */

/**
 * 官方 `isRenderable()`：`null`、`undefined`、布尔值与空字符串不渲染；
 * 数字 0 仍渲染。
 */
export function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

export {observeResize} from '../../utils/sharedResizeObserver';

/** 官方 `getKey(key, fallback)`：调用方 key 优先，否则懒计算一次。 */
export function getKey<T>(key: T | undefined, fallback: () => T): T {
  return key === undefined ? fallback() : key;
}

/** 是否有可滚动内容（scrollHeight > clientHeight）。 */
export function hasOverflow(el: HTMLElement): boolean {
  return el.scrollHeight > el.clientHeight;
}

/**
 * 官方 `withholdCallerHandlers`：禁用时丢弃所有 `on*` 回调，只保留 focus/blur。
 * （Vue 版用于把调用方事件从禁用根元素的 attrs 中摘掉。）
 */
export function withholdCallerHandlers(
  attrs: Record<string, unknown>,
  isDisabled: boolean,
): Record<string, unknown> {
  if (!isDisabled) {
    return attrs;
  }
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (/^on/i.test(key) && !/^on(?:focus|blur)/i.test(key)) {
      continue;
    }
    kept[key] = value;
  }
  return kept;
}

/**
 * 把 `themeProps(...)` 与调用方 `$attrs` 合并成根元素 props：
 * - `class` 取「稳定类 + 调用方 class」，交给 Vue 的 mergeProps 合并；
 * - `style` 保留调用方（组件自身样式由 :style 绑定另行合并）；
 * - 其它 attrs 原样透传（后写的 theme data-* 与调用方 data-* 共存）。
 */
export function mergeRootProps(theme: object, attrs: object): Record<string, unknown> {
  const themeRecord = theme as Record<string, unknown>;
  const {class: attrsClass, style: attrsStyle, ...rest} = attrs as Record<string, unknown>;
  return {
    ...rest,
    ...themeRecord,
    class: [themeRecord['class'], attrsClass],
    style: attrsStyle,
  };
}

/** 组件内使用的根元素 props 合并（响应式读取 attrs）。 */
export function useMergedRootProps(
  getTheme: () => object,
): ComputedRef<Record<string, unknown>> {
  const attrs = useAttrs();
  return computed(() => mergeRootProps(getTheme(), attrs as Record<string, unknown>));
}
