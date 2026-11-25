// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavHeading.tsx（类型部分）

import type {Component, CSSProperties} from 'vue';
import type {XStyle} from '../../utils';

export type LinkComponentType = string | Component;

/**
 * 官方 `TopNavHeadingProps`（`BaseProps<HTMLElement>`）的 Vue 映射。
 * BaseProps 上的 attrs 走透传（`inheritAttrs: false`，逐元素显式绑定）。
 */
export interface TopNavHeadingProps {
  /** 标题前的 logo（img / NavIcon / 任意节点）。Vue 推荐 `#logo` 插槽。 */
  logo?: unknown;
  /** logo 作为链接时的可访问名称（默认取 heading）。 */
  logoLabel?: string;
  /** 产品/应用名。 */
  heading?: string;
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
  /** 标题行尾内容。Vue 推荐 `#headerEndContent` 插槽。 */
  headerEndContent?: unknown;
  /**
   * popover 菜单内容。提供时组件内部组合 Popover 并显示 chevron；
   * 触发边界自动判定：无 href → 整个标题是 trigger；有 href → 链接独立、chevron 区域是 trigger。
   */
  menu?: unknown;
  /** 渲染为自定义链接组件。 */
  as?: LinkComponentType;
  /** 弹层级 `aria-label` 覆盖（menu 模式）。 */
  dialogLabel?: string;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
  /** 根元素内联样式。 */
  style?: CSSProperties;
}
