// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMegaMenuItem.tsx（类型部分）

import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

export type LinkComponentType = string | Component;

/** 官方 `TopNavMegaMenuItemProps`（`BaseProps<HTMLElement>`，Omit onClick）。 */
export interface TopNavMegaMenuItemProps {
  /** 显示标题。 */
  title: string;
  /** 标题下方描述。 */
  description?: string;
  /** 左侧图标。 */
  icon?: VNodeChild | Component;
  /** 点击导航的 URL。 */
  href?: string;
  /** 点击回调。 */
  onClick?: () => void;
  /**
   * 键盘/手指/笔选中是否关闭面板并把焦点还给 trigger。
   * @default true
   */
  hasCloseOnSelect?: boolean;
  /** 自定义链接组件。 */
  as?: LinkComponentType;
  /** 透传 tabindex。 */
  tabIndex?: number;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
}
