// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AppShell/AppShell.tsx（类型部分）+ index.ts

/**
 * @file AppShell.types.ts
 * @output AppShellVariantMap / AppShellVariant / AppShellBreakpoint / MobileNavConfig / AppShellProps
 * @position AppShell 的公共类型，与官方 `.d.ts` 对齐。
 */

import type {Component, VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {SpacingStep, XStyle} from '../../utils';
import type {WidthBreakpointName} from '../../theme/themeAdaptations';

export type {WidthBreakpointName} from '../../theme/themeAdaptations';

/**
 * AppShell 的可扩展变体映射（官方 `AppShellVariantMap`）。
 *
 * 主题包可通过 TypeScript 模块增强追加自定义变体。
 */
export interface AppShellVariantMap {
  wash: true;
  surface: true;
  section: true;
  elevated: true;
}

/**
 * SideNav 断点。命名点通过最近的 Theme 解析，默认使用标准宽度点。
 * `none` 关闭自动移动布局。
 */
export type AppShellBreakpoint = WidthBreakpointName | 'none';

/**
 * 导航背景风格：
 * - `wash`：导航区用 wash 背景，无分隔线
 * - `surface`：导航区用 surface 背景，无分隔线
 * - `section`：导航与内容之间有分隔线（经典外观）
 * - `elevated`：wash 导航背景 + 抬升的 surface 内容区 + 圆角
 * @default 'elevated'
 */
export type AppShellVariant = keyof AppShellVariantMap;

type ShellContent = VNodeChild | Component;

/** 自动移动导航的配置对象（官方 `MobileNavConfig`）。 */
export interface MobileNavConfig {
  /** 是否自动渲染汉堡按钮；false 时由调用方自己放 `<MobileNavToggle />`。@default true */
  hasToggle?: boolean;
  /** 受控打开状态；提供时 AppShell 不内部管理。 */
  isOpen?: boolean;
  /** 打开状态变化回调。 */
  onOpenChange?: (isOpen: boolean) => void;
  /** 自定义自动抽屉的内容。 */
  content?: ShellContent;
  /** 移动导航激活的宽度断点，默认 `md`。 */
  breakpoint?: AppShellBreakpoint;
  /** SSR 提示：首屏是否按移动布局渲染，默认 false。 */
  defaultIsMobile?: boolean;
}

/** 官方 `AppShellProps` 的 Vue 映射（BaseProps 走 attrs 透传）。 */
export interface AppShellProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  /** Additional class on the shell root. */
  className?: string;

  /** 根元素引用也可通过模板 ref 的 `el` 读取。 */
  elementRef?: VueRef<HTMLDivElement>;
  'data-testid'?: string;
  /** 导航背景风格，默认 `elevated`。 */
  variant?: AppShellVariant;
  /** 系统级公告 banner，渲染在 topNav 之上。 */
  banner?: ShellContent;
  /** 主内容（`<main>`，默认插槽）。 */
  children?: ShellContent;
  /** 主内容区内边距（spacing step）。 */
  contentPadding?: SpacingStep;
  /** 高度行为：`fill`（默认，内容内部滚动）/ `auto`（整页滚动）。 */
  height?: 'fill' | 'auto';
  /**
   * 移动导航配置：`false` 关闭；配置对象控制自动行为；
   * 自定义节点或 `#mobileNav` 插槽接管抽屉。
   */
  mobileNav?: MobileNavConfig | VNodeChild;
  /** 侧边导航（通常为 SideNav）。Vue 推荐 `#sideNav` 插槽。 */
  sideNav?: ShellContent;
  /** 顶部导航（通常为 TopNav）。Vue 推荐 `#topNav` 插槽。 */
  topNav?: ShellContent;
  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;
}
