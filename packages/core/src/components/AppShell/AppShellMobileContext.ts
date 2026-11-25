// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AppShell/AppShellMobileContext.tsx

/**
 * @file AppShellMobileContext.ts
 * @output AppShellMobileContext / useAppShellMobile / AppShellMobileContextValue
 * @position AppShell 移动导航状态的 provide/inject 契约；MobileNavToggle /
 *   MobileNav 等消费者读取它。
 */

import {inject, type InjectionKey} from 'vue';

/** AppShell 移动导航上下文值（与官方逐字段一致）。 */
export interface AppShellMobileContextValue {
  /** 视口是否在移动断点以下 */
  isMobile: boolean;
  /** 移动抽屉是否打开 */
  isMobileNavOpen: boolean;
  /** 抽屉 DOM id（toggle 的 aria-controls 指向它） */
  mobileNavId?: string;
  toggleMobileNav: () => void;
  openMobileNav: () => void;
  closeMobileNav: () => void;
  /** 移动导航是否启用 */
  isMobileNavEnabled: boolean;
  /** 自动放置的 toggle 是否渲染（customToggle 模式为 false） */
  hasAutoToggle: boolean;
}

/** 与官方 defaultValue 相同的默认上下文（无 AppShell 时）。 */
export const DEFAULT_APP_SHELL_MOBILE_CONTEXT: AppShellMobileContextValue = {
  isMobile: false,
  isMobileNavOpen: false,
  toggleMobileNav: () => {},
  openMobileNav: () => {},
  closeMobileNav: () => {},
  isMobileNavEnabled: false,
  hasAutoToggle: true,
};

export const AppShellMobileContext: InjectionKey<AppShellMobileContextValue> =
  Symbol('AppShellMobileContext');

/** 读取 AppShell 移动上下文（无 AppShell 祖先时返回官方默认值）。 */
export function useAppShellMobile(): AppShellMobileContextValue {
  return inject(AppShellMobileContext, DEFAULT_APP_SHELL_MOBILE_CONTEXT);
}
