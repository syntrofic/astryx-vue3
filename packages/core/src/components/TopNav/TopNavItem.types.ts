// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavItem.tsx（类型部分）

import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 导航行尺寸（官方 `NavItemSize`，来自 src/NavItem/navItemStyles.stylex.ts）。 */
export type NavItemSize = 'sm' | 'md' | 'lg';

// 与官方 LinkComponentType 对齐（'a' 或自定义链接组件）。
export type LinkComponentType = 'a' | Component;

/**
 * 官方 `TopNavItemProps`（`BaseProps<HTMLAnchorElement>`）的 Vue 映射。
 * BaseProps 上的 style / id / aria-* / data-* / 原生事件走 attrs 透传。
 */
export interface TopNavItemProps {
  /** 链接目的地。 */
  href?: string;
  /** 打开目标。 */
  target?: string;
  /** 链接关系。 */
  rel?: string;
  /** 触发下载。 */
  download?: string | boolean;
  /** referrer policy。 */
  referrerPolicy?: ReferrerPolicy;
  /** 渲染为自定义链接组件而非 `<a>`。 */
  as?: LinkComponentType;
  /** 可访问名称（`isIconOnly` 时作为 aria-label，否则作为可见文本）。 */
  label: string;
  /**
   * 是否当前选中。
   * @default false
   */
  isSelected?: boolean;
  /**
   * 是否禁用。禁用链接渲染为无 href 的 `<a>`（保留 Tab 停靠点与 link 语义）；
   * 禁用 action 保持可聚焦、不可操作。
   * @default false
   */
  isDisabled?: boolean;
  /**
   * 渲染为方形 icon-only 元素（`label` 变为 aria-label）。
   * @default false
   */
  isIconOnly?: boolean;
  /** 标签前图标（VNode / 组件 / 图标名）。 */
  icon?: VNodeChild | Component;
  /** 替代 label 渲染的内容。 */
  children?: VNodeChild | Component;
  /**
   * 尺寸变体（只影响抽屉模式的行高/内边距）。
   * @default 'md'
   */
  size?: NavItemSize;
  /** 点击回调（官方 onClick；用于判定是否为 action）。 */
  onClick?: (event: MouseEvent) => void;
  /** 透传 tabindex（action 模式默认 0）。 */
  tabIndex?: number;
  /** 透传 role。 */
  role?: string;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
}
