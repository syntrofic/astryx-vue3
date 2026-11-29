// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMegaMenu.tsx（类型部分）

import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/**
 * 官方 `TopNavMegaMenuProps`（`BaseProps<HTMLButtonElement>`）。
 * 面板内容通过 `items` / `featured` 插槽或 props 提供。
 */
export interface TopNavMegaMenuProps {
  /** trigger 的可见文案。 */
  label: string;
  /** 菜单条目区（通常是若干 TopNavMegaMenuItem）。Vue 推荐 `#items` 插槽。 */
  items?: VNodeChild | Component;
  /** 右侧推荐区（桌面）/ 抽屉底部（移动）。Vue 推荐 `#featured` 插槽。 */
  featured?: VNodeChild | Component;
  /**
   * hover 打开延迟（ms）。
   * @default 150
   */
  delay?: number;
  /**
   * 鼠标离开后关闭延迟（ms）。
   * @default 250
   */
  hideDelay?: number;
  /** 打开/关闭回调（官方 onOpenChange）。 */
  onOpenChange?: (isOpen: boolean) => void;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
}
