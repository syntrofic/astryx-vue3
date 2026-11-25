// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Breadcrumbs/Breadcrumbs.tsx（BreadcrumbContext 部分）

/**
 * @file breadcrumbContext.ts
 * @input 无
 * @output BreadcrumbContextKey / useBreadcrumbContext /
 *   DEFAULT_BREADCRUMB_CONTEXT / BreadcrumbContextValue
 * @position Breadcrumbs ↔ BreadcrumbItem 的 provide/inject 契约。
 *
 * 官方用 `createLayerScopedContext('BreadcrumbContext', 1, {variant: 'default',
 * separator: '/'})`：层边界会把它复位为默认值。Vue 版暂无 layer-scoped
 * context 机制（Layer 未移植该子系统），用普通 `InjectionKey` + 官方默认值；
 * 语义差异只在「跨层边界」场景（面包屑不渲染浮层内容，实际不影响），
 * 与 DropdownMenu 的登记一致（见 docs/parity/DropdownMenu.md）。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {computed, inject, type ComputedRef, type VNode, type VNodeChild} from 'vue';
import type {BreadcrumbsVariant} from './Breadcrumbs.types';

/** 分隔符：ReactNode 在 Vue 里投影为「值（字符串/数字）或 `#separator` 插槽」。 */
export type BreadcrumbSeparator = VNodeChild;

/** Breadcrumbs 向 BreadcrumbItem 传递的上下文值（官方 `BreadcrumbContextValue`）。 */
export interface BreadcrumbContextValue {
  variant: BreadcrumbsVariant;
  separator: BreadcrumbSeparator;
  /**
   * 调用方通过 `<Breadcrumbs>` 的 `#separator` 插槽传入的自定义分隔符渲染函数。
   * 官方 ReactNode 的直接投影（同一个 ReactNode 在每个 item 里重复渲染）。
   */
  separatorSlot?: () => VNode[];
}

/** 官方 `BreadcrumbContext` 的默认值（无 Breadcrumbs 祖先时）。 */
export const DEFAULT_BREADCRUMB_CONTEXT: BreadcrumbContextValue = {
  variant: 'default',
  separator: '/',
};

export const BreadcrumbContextKey = createLayerScopedContext<ComputedRef<BreadcrumbContextValue>>(
  'BreadcrumbContext',
  1,
  computed(() => DEFAULT_BREADCRUMB_CONTEXT),
);

/** 读取面包屑上下文；无 Provider 时使用官方默认值。 */
export function useBreadcrumbContext(): ComputedRef<BreadcrumbContextValue> {
  return inject(
    BreadcrumbContextKey,
    computed<BreadcrumbContextValue>(() => DEFAULT_BREADCRUMB_CONTEXT),
  );
}
