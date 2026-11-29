// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SideNav/SideNavItem.tsx（类型部分）

import type {VNodeChild} from 'vue';
import type {IconType} from '../Icon';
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
  /** 图标（未选中态）。官方 `ReactNode | IconType`；也可用 `#icon` 插槽。 */
  icon?: VNodeChild | IconType;
  /** 选中态图标（填充变体）。官方 `ReactNode | IconType`；也可用 `#selectedIcon` 插槽。 */
  selectedIcon?: VNodeChild | IconType;
  /** 当前页指示。@default false */
  isSelected?: boolean;
  /** 是否禁用。@default false */
  isDisabled?: boolean;
  /** 导航 URL；提供时渲染 `<a>`，否则 `<button>`。 */
  href?: string;
  /** 点击回调。 */
  onClick?: (event: MouseEvent) => void;
  /** 链接/按钮内右侧的被动内容（badge、计数）。也可用 `#endContent` 插槽。 */
  endContent?: VNodeChild;
  /** Row controls rendered as siblings of the primary action. 也可用 `#actions` 插槽。 */
  actions?: VNodeChild;
  /** 子条目（嵌套）。也可用默认插槽。 */
  children?: VNodeChild;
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
