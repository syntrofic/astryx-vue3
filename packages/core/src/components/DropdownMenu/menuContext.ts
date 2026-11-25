// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuContext.tsx

/**
 * @file menuContext.ts
 * @input 无
 * @output DropdownMenu 的 provide/inject 上下文：
 *   DropdownMenuContextKey / useDropdownMenuContext、
 *   DropdownMenuRadioGroupContextKey / useDropdownMenuRadioGroupContext、
 *   DropdownMenuRootOpenKey / useDropdownMenuRootOpen、
 *   DropdownMenuSurfaceKey（子菜单 header/footer 的宿主，最小实现）
 * @position DropdownMenu 家族内部（Compound 子组件共享菜单状态）。
 *
 * 官方用 `createLayerScopedContext`：层边界会把上下文复位为默认值，因此嵌套的
 * 子菜单 flyout 重新 provide 后，其中的 item 读到的 closeMenu/menuSize 属于它
 * 自己那一层。Vue 版暂无 layer-scoped context 机制（Layer 未移植该子系统），
 * 使用普通 `InjectionKey`：子组件在各自的子树内重新 provide 同名 key，语义等价；
 * 差异只在「层边界之外」——见 docs/parity/DropdownMenu.md 的 TEMP-PENDING 条目。
 */

import {inject, provide, type InjectionKey} from 'vue';
import {createLayerScopedContext} from '../Layer/layerScopedContext';

/** 菜单尺寸，来自 trigger 按钮（官方 `DropdownMenuSize`）。 */
export type DropdownMenuSize = 'sm' | 'md' | 'lg';

export interface DropdownMenuDrillIn {
  readonly isCompactTouch: boolean;
  readonly viewStack: readonly string[];
  readonly host: HTMLElement | null;
  push: (id: string) => void;
  pop: () => void;
}

/** 菜单根向 Compound 子组件提供的状态（官方 `DropdownMenuContextValue`）。 */
export interface DropdownMenuContextValue {
  /** 关闭菜单；键盘关闭时焦点回到 trigger。 */
  closeMenu: () => void;
  /** 菜单行尺寸（来自 trigger 按钮 size）。 */
  menuSize: DropdownMenuSize;
  /** 本层菜单的名字（键盘可读时），子菜单 Back 行读取。 */
  menuLabel?: string;
  drillIn?: DropdownMenuDrillIn;
}

export const DropdownMenuContextKey: InjectionKey<DropdownMenuContextValue | null> =
  createLayerScopedContext<DropdownMenuContextValue | null>('DropdownMenuContext', 1, null);

/** 官方 `DropdownMenuContext` provider 的 Vue 对应物。 */
export function provideDropdownMenuContext(value: DropdownMenuContextValue): void {
  provide(DropdownMenuContextKey, value);
}

/**
 * 读取外层菜单状态。菜单外调用返回 null（与官方一致，不抛错）。
 */
export function useDropdownMenuContext(): DropdownMenuContextValue | null {
  return inject(DropdownMenuContextKey, null);
}

/** radio group 提供的单选状态（官方 `DropdownMenuRadioGroupContextValue`）。 */
export interface DropdownMenuRadioGroupContextValue {
  value: string | undefined;
  onChange: (value: string) => void;
  hasCloseOnSelect: boolean;
}

export const DropdownMenuRadioGroupContextKey: InjectionKey<DropdownMenuRadioGroupContextValue | null> =
  Symbol.for('astryx.dropdown-menu.radio-group-context');

export function provideDropdownMenuRadioGroupContext(
  value: DropdownMenuRadioGroupContextValue,
): void {
  provide(DropdownMenuRadioGroupContextKey, value);
}

export function useDropdownMenuRadioGroupContext(): DropdownMenuRadioGroupContextValue | null {
  return inject(DropdownMenuRadioGroupContextKey, null);
}

/**
 * 根菜单是否打开。官方用独立的 layer-scoped context 让「菜单关闭前调度的
 * hover-open 意图」随菜单一起失效（#6893）。Vue 版用普通 InjectionKey，
 * 由 DropdownMenu 根 provide；子菜单据此丢弃迟到的 hover 意图。
 * @internal
 */
export const DropdownMenuRootOpenKey = createLayerScopedContext<(() => boolean) | null>(
  'DropdownMenuRootOpenContext',
  1,
  null,
);

export function provideDropdownMenuRootOpen(isOpen: () => boolean): void {
  provide(DropdownMenuRootOpenKey, isOpen);
}

export function useDropdownMenuRootOpen(): () => boolean {
  return inject(DropdownMenuRootOpenKey, null) ?? (() => true);
}

/** Lets a teleported submenu pass Tab to its logical parent. */
export const DropdownMenuDescendantTabKey = createLayerScopedContext<((event: KeyboardEvent) => void) | null>(
  'DropdownMenuDescendantTabContext',
  1,
  null,
);

/**
 * 子菜单 surface host（带 header/footer 的子菜单把它的层渲染在根 popover 内、
 * 所有 role="menu" 之外）。官方 `DropdownMenuSurfaceHost`。Vue 版未实现宿主
 * 渲染（TEMP-PENDING），仅保留类型/读取入口让子菜单判断。
 * @internal
 */
export interface DropdownMenuSurfaceValue {
  getElement: () => HTMLElement | null;
  ownerId: string;
  menuMaxHeight?: string;
}

export const DropdownMenuSurfaceKey: InjectionKey<DropdownMenuSurfaceValue | null> =
  createLayerScopedContext<DropdownMenuSurfaceValue | null>('DropdownMenuSurfaceContext', 1, null);
