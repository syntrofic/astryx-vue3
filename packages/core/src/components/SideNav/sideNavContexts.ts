// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SideNav/{SideNavCollapseContext,SideNavRenderContext,
// SideNavFocusTargetsContext}.ts

/**
 * @file sideNavContexts.ts
 * @output SideNav 家族的 provide/inject 契约（collapse / render mode / depth）
 * @position SideNav 内部实现细节。官方 context 为 layer-scoped；Vue 版为
 *   InjectionKey（TEMP-PENDING Layer，与 Layout 的 context 同一处理）。
 */

import {computed, inject, type ComputedRef, type InjectionKey, type Ref} from 'vue';

/** 官方 `SideNavCollapseState`。 */
export interface SideNavCollapseState {
  isCollapsed: boolean;
  toggle: () => void;
  isCollapsible: boolean;
}

/** 官方 `SideNavRenderMode`：默认 / 顶栏 / 抽屉 / 抽屉内容。 */
export type SideNavRenderMode = 'default' | 'topbar' | 'drawer' | 'drawer-content';

/** 官方可折叠配置（受控或非受控）。 */
export interface SideNavCollapsibleConfig {
  defaultIsCollapsed?: boolean;
  isCollapsed?: boolean;
  onCollapsedChange?: (isCollapsed: boolean) => void;
  hasButton?: boolean;
  buttonLabel?: string;
}

export const SideNavCollapseContext: InjectionKey<ComputedRef<SideNavCollapseState>> =
  Symbol('SideNavCollapseContext');
export const SideNavRenderContext: InjectionKey<ComputedRef<SideNavRenderMode>> =
  Symbol('SideNavRenderContext');
export const SideNavItemDepthContext: InjectionKey<Ref<number>> =
  Symbol('SideNavItemDepthContext');

const EXPANDED: SideNavCollapseState = {
  isCollapsed: false,
  toggle: () => {},
  isCollapsible: false,
};
const DEFAULT_COLLAPSE = computed(() => EXPANDED);
const DEFAULT_RENDER_MODE = computed<SideNavRenderMode>(() => 'default');

/** 读取折叠状态（无 SideNav 祖先时返回「展开且不可折叠」）。 */
export function useSideNavCollapse(): ComputedRef<SideNavCollapseState> {
  return inject(SideNavCollapseContext, DEFAULT_COLLAPSE);
}

/** 读取渲染模式（无 AppShell 移动上下文时为默认侧栏）。 */
export function useSideNavRenderMode(): ComputedRef<SideNavRenderMode> {
  return inject(SideNavRenderContext, DEFAULT_RENDER_MODE);
}

/** 读取嵌套深度（顶层 0）。 */
export function useSideNavItemDepth(): Ref<number> {
  return inject(SideNavItemDepthContext, {value: 0} as Ref<number>);
}

export interface SideNavControlledCollapsible extends SideNavCollapsibleConfig {
  isCollapsed: boolean;
  onCollapsedChange: (isCollapsed: boolean) => void;
}

/** @deprecated Share the same controlled collapsible config with the external button. */
export interface SideNavImperativeCollapseHandle {
  getCollapseState: () => SideNavCollapseState | null;
}

export interface SideNavFocusTargets {
  readonly railId?: string;
  registerRow: (element: HTMLElement, isKeptInRail: boolean) => () => void;
  registerToggle: (element: HTMLElement) => () => void;
}
export const SideNavFocusTargetsContext: InjectionKey<SideNavFocusTargets> =
  Symbol('SideNavFocusTargetsContext');

export function useSideNavFocusTargets(): SideNavFocusTargets | null {
  return inject(SideNavFocusTargetsContext, null);
}
