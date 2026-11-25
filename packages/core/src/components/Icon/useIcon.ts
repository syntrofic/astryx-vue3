// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/useIcon.ts（55 行）

/**
 * @file useIcon.ts
 * @input 语义图标名，或组件图标槽（slot + state + fallback）
 * @output useIcon（主题感知的图标查找，节点值；函数条目以 `{size: 'md'}` 读取）、
 *   useComponentIcon（从最近的图标主题解析组件槽）
 * @position 组件直接渲染注册表图标时使用的 Vue composables
 *
 * 官方 useIcon 同步返回 ReactNode；Vue 版返回 computed ref（主题切换可响应），
 * 调用方用 `.value` 读取。差异登记在 docs/parity/Icon.md。
 */

import {computed, unref, type ComputedRef, type MaybeRef, type VNodeChild} from 'vue';
import {isIconGlyph, renderIconGlyph} from '../../icons';
import {
  getIcon,
  resolveComponentIcon,
  useIconThemeSource,
  type ComponentIconFallback,
  type ComponentIconSlotName,
  type ComponentIconSlotState,
  type IconName,
  type NamespacedIconName,
  type ResolvedComponentIcon,
} from './registry';

/**
 * 从最近的图标主题解析语义图标，回退链：主题 → 根主题注册 → 全局图标覆盖 → 内置兜底。
 *
 * 接受 namespaced 扩展键（`'richtext:bold'`）；返回值是节点值：函数条目以 `{size: 'md'}` 读取。
 * 渲染其它尺寸请用 `<Icon icon={name} />` 组件方式。
 */
export function useIcon(
  name: MaybeRef<IconName | NamespacedIconName>,
): ComputedRef<VNodeChild> {
  const source = useIconThemeSource();
  return computed(() => {
    const node = getIcon(unref(name), source.value);
    return isIconGlyph(node) ? renderIconGlyph(node) : node;
  });
}

/**
 * 从最近的图标主题解析组件图标槽：主题的 `componentIcons[slot]` 应用到组件自身 fallback。
 *
 * 官方返回 `ResolvedComponentIcon`；Vue 版返回 computed ref（差异登记）。
 * @internal
 */
export function useComponentIcon<Slot extends ComponentIconSlotName>(
  slot: Slot,
  state: MaybeRef<ComponentIconSlotState<Slot>>,
  fallback: MaybeRef<ComponentIconFallback>,
): ComputedRef<ResolvedComponentIcon> {
  const source = useIconThemeSource();
  return computed(() =>
    resolveComponentIcon(slot, unref(state) as ComponentIconSlotState<Slot>, unref(fallback), source.value),
  );
}
