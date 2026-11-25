// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/{TopNavContext,TopNavRenderContext,
// TopNavMobileContentContext}.ts

/**
 * @file topNavContexts.ts
 * @input 无（provide/inject 契约）
 * @output TopNav 家族的上下文：区域槽位（start/center/end）、渲染模式
 *   （default/mobile-bar/drawer）、移动抽屉附加内容、mega menu 关闭回调，
 *   以及 `pickCloses` 交互模态判定
 * @position TopNav 内部实现细节。区域和菜单关闭上下文在 Layer 内重置。
 *
 * AppShell 提供顶栏和抽屉模式。独立 TopNav 使用 `'default'`。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {computed, inject, type ComputedRef, type InjectionKey, type VNodeChild} from 'vue';
import {getLastPointerType} from '../../utils/inputStream';
import {getInteractionModality} from '../../utils/interactionModality';

/** 官方 `TopNavSlot`：内容所在的区域，决定 mega menu 的对齐。 */
export type TopNavSlot = 'start' | 'center' | 'end';

/** 官方 `TopNavRenderMode`：完整顶栏 / 移动顶栏 / 移动抽屉。 */
export type TopNavRenderMode = 'default' | 'mobile-bar' | 'drawer';

export const TopNavSlotContext = createLayerScopedContext<ComputedRef<TopNavSlot>>(
  'TopNavSlotContext',
  1,
  computed<TopNavSlot>(() => 'start'),
);

export const TopNavRenderContext: InjectionKey<ComputedRef<TopNavRenderMode>> =
  Symbol('TopNavRenderContext');

/** CSS rule for the full bar's start and center before AppShell reads the window. */
export const TopNavUnreadRegionContext: InjectionKey<ComputedRef<string | null>> =
  Symbol('TopNavUnreadRegionContext');

export function useTopNavUnreadRegionClass(): ComputedRef<string | null> {
  return inject(TopNavUnreadRegionContext, NO_UNREAD_REGION);
}

const NO_UNREAD_REGION = computed<string | null>(() => null);

/** AppShell 传给 TopNav 的移动抽屉附加内容（通常是 SideNav 内容）。 */
export const TopNavMobileContentContext: InjectionKey<ComputedRef<VNodeChild | null>> =
  Symbol('TopNavMobileContentContext');

/** mega menu 面板内条目「选中即关闭」的回调；面板外为 null。 */
export const TopNavMegaMenuCloseContext = createLayerScopedContext<ComputedRef<(() => void) | null>>(
  'TopNavMegaMenuCloseContext',
  1,
  computed(() => null),
);

const DEFAULT_SLOT = computed<TopNavSlot>(() => 'start');
const DEFAULT_RENDER_MODE = computed<TopNavRenderMode>(() => 'default');
const DEFAULT_MOBILE_CONTENT = computed<VNodeChild | null>(() => null);
const NO_CLOSE = computed<(() => void) | null>(() => null);

/** 读区域槽位（无 TopNav 祖先时 `'start'`，与官方默认值一致）。 */
export function useTopNavSlot(): ComputedRef<TopNavSlot> {
  return inject(TopNavSlotContext, DEFAULT_SLOT);
}

/** 读渲染模式（无 AppShell 时 `'default'`，与官方默认值一致）。 */
export function useTopNavRenderMode(): ComputedRef<TopNavRenderMode> {
  return inject(TopNavRenderContext, DEFAULT_RENDER_MODE);
}

/** 读移动抽屉附加内容（无内容时 null）。 */
export function useTopNavMobileContent(): ComputedRef<VNodeChild | null> {
  return inject(TopNavMobileContentContext, DEFAULT_MOBILE_CONTENT);
}

/** 读 mega menu 关闭回调（不在面板内时 null）。 */
export function useTopNavMegaMenuClose(): ComputedRef<(() => void) | null> {
  return inject(TopNavMegaMenuCloseContext, NO_CLOSE);
}

/**
 * Keyboard, touch and pen selections close the menu. Read the shared input
 * state of the document where the action took place.
 */
export function pickCloses(node: Element | null): boolean {
  if (getInteractionModality(node) === 'keyboard') return true;
  const view = node?.ownerDocument.defaultView ?? (typeof window === 'undefined' ? null : window);
  const pointer = view && getLastPointerType(view);
  return pointer === 'touch' || pointer === 'pen';
}
