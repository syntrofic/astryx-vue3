// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNav.tsx（类型部分）

import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/**
 * 官方 `TopNavProps`（`BaseProps<HTMLElement>`）的 Vue 映射。
 * BaseProps 上的 `style` / `id` / `aria-*` / `data-*` / 原生事件
 * 走 attrs 透传（ADR-5）。
 */
export interface TopNavProps {
  /** Additional classes on the navigation surface. */
  className?: string;
  /**
   * Heading 槽内容——通常是 `TopNavHeading`（logo + 文本）。
   * 位于导航栏左边缘。Vue 推荐 `#heading` 插槽。
   */
  heading?: VNodeChild | Component;
  /**
   * Start 槽内容——通常是导航条目或面包屑。
   * 位于标题之后、左对齐。Vue 推荐 `#startContent` 插槽。
   */
  startContent?: VNodeChild | Component;
  /**
   * `startContent` 的别名（官方 children 语义）。
   * 两者都提供时 `startContent` 优先，children 被忽略。
   */
  children?: VNodeChild | Component;
  /**
   * Center 槽内容——通常是 tabs、搜索框或主导航。
   * 提供时布局切换为三区域：在能排成一行时保持 center 居中，排不下时换行。
   */
  centerContent?: VNodeChild | Component;
  /**
   * End 槽内容——通常是搜索、图标、用户菜单。
   * 位于导航栏右边缘。Vue 推荐 `#endContent` 插槽。
   */
  endContent?: VNodeChild | Component;
  /**
   * 导航地标的可访问名称。
   * @default catalog `@astryx.topNav.landmarkLabel`（'Top navigation'）
   */
  label?: string;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
}
