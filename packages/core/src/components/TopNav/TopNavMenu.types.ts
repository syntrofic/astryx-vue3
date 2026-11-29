// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMenu.tsx（类型部分）

import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

export type LinkComponentType = string | Component;

/** 菜单条目图标（VNode / Vue 组件 / 图标名）。 */
export type NavMenuItemIcon = VNodeChild | Component;

/** 官方 `TopNavMenuItemData`：TopNav overflow 菜单的一行。 */
export interface TopNavMenuItemData {
  /** 行标题。 */
  title: string;
  /** 标题下方的描述文本。 */
  description?: string;
  /** 左侧图标。 */
  icon?: NavMenuItemIcon;
  /** 点击导航的 URL。 */
  href?: string;
  /** 点击回调。 */
  onClick?: () => void;
  /**
   * 键盘/手指/笔选中是否关闭菜单并把焦点还给 trigger（鼠标选中不关闭）。
   * @default true
   */
  hasCloseOnSelect?: boolean;
}

/** 官方 `TopNavMenuProps`（`BaseProps<HTMLButtonElement>`）。 */
export interface TopNavMenuProps {
  /** trigger 的可见文案。 */
  label: string;
  /** hover 浮层里的菜单条目。 */
  items: TopNavMenuItemData[];
  /**
   * hover 打开延迟（ms）。
   * @default 150
   */
  delay?: number;
  /**
   * 鼠标离开后关闭延迟（ms）。
   * @default 200
   */
  hideDelay?: number;
  /** trigger 点击回调。 */
  onClick?: (event: MouseEvent) => void;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
}
