// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SideNav/SideNavItem.tsx（类型部分）

import type {LinkComponentType} from '../Link';
import type {XStyle} from '../../utils';

/** 官方 `NavItemSize`（`src/NavItem/navItemStyles.stylex.ts`）：NavItem 共享外观尺寸。 */
export type NavItemSize = 'sm' | 'md' | 'lg';

/** 官方 `SideNavItemProps` 的 Vue 映射（BaseProps 走 attrs/原生事件透传）。 */
export interface SideNavItemProps {
  /** Overrides the link component while rendering an href. */
  as?: LinkComponentType;
  /** 条目文案。 */
  label: string;
  /** 图标（未选中态）。 */
  icon?: unknown;
  /** 选中态图标（填充变体）。 */
  selectedIcon?: unknown;
  /** 当前页指示。@default false */
  isSelected?: boolean;
  /** 是否禁用。@default false */
  isDisabled?: boolean;
  /** 导航 URL；提供时渲染 `<a>`，否则 `<button>`。 */
  href?: string;
  /** 点击回调。 */
  onClick?: (event: MouseEvent) => void;
  /** 链接/按钮内右侧的被动内容（badge、计数）。 */
  endContent?: unknown;
  /** Row controls rendered as siblings of the primary action. */
  actions?: unknown;
  /** 子条目（嵌套）。 */
  children?: unknown;
  /** Controlled or uncontrolled disclosure; false keeps the children expanded. */
  collapsible?: boolean | {
    isCollapsed?: boolean;
    defaultIsCollapsed?: boolean;
    onCollapsedChange?: (isCollapsed: boolean) => void;
  };
  /** 尺寸变体。@default 'md' */
  size?: NavItemSize;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
}
