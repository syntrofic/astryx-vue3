// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SideNav/SideNavHeading.tsx（类型部分）

import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

export type LinkComponentType = string | Component;

/**
 * 官方 `SideNavHeadingProps`（`BaseProps<HTMLDivElement>`）的 Vue 映射。
 * BaseProps 上的 attrs 走透传（`inheritAttrs: false`，逐元素显式绑定）。
 */
export interface SideNavHeadingProps {
  /** 产品/应用图标（官方 `ReactNode`）。Vue 推荐 `#icon` 插槽。 */
  icon?: VNodeChild | Component;
  /** 自定义链接组件。 */
  as?: LinkComponentType;
  /** 产品/应用名。 */
  heading: string;
  /** 标题链接（如产品首页）。 */
  headingHref?: string;
  /** 标题上方文本（如套件名）。 */
  superheading?: string;
  /** 上方文本链接。 */
  superheadingHref?: string;
  /** 标题下方文本（如账号上下文）。 */
  subheading?: string;
  /** 下方文本链接。 */
  subheadingHref?: string;
  /** 标题行尾内容（折叠模式下隐藏）。Vue 推荐 `#headerEndContent` 插槽。 */
  headerEndContent?: VNodeChild | Component;
  /**
   * popover 菜单内容（官方 `ReactNode`）。提供时组件内部组合 Popover 并显示 chevron；
   * 触发边界自动判定：无 href → 整个标题是 trigger；有 href → 链接独立、
   * chevron 区域是 trigger。Vue 推荐 `#menu` 插槽。
   */
  menu?: VNodeChild | Component;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
}
