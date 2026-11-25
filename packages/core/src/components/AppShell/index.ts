// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input AppShell 组件、类型与移动上下文
 * @output AppShell 模块公开入口（对应官方 `src/AppShell/index.ts`）
 * @position `@syntrofic/core/AppShell` 子路径入口。
 */

export {default as AppShell} from './AppShell.vue';
export type {
  AppShellProps,
  AppShellBreakpoint,
  AppShellVariant,
  AppShellVariantMap,
  MobileNavConfig,
  WidthBreakpointName,
} from './AppShell.types';

export {
  AppShellMobileContext,
  useAppShellMobile,
  DEFAULT_APP_SHELL_MOBILE_CONTEXT,
} from './AppShellMobileContext';
export type {AppShellMobileContextValue} from './AppShellMobileContext';
