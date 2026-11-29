// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SideNav/SideNavSection.tsx（类型部分）

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 官方 `SideNavSectionProps` 的 Vue 映射（BaseProps 走 attrs 透传）。 */
export interface SideNavSectionProps {
  /** 分组标题。 */
  title: string;
  /** 分组副标题。 */
  subtitle?: string;
  /** 分组内容（默认插槽优先，`children` prop 为回退）。 */
  children?: VNodeChild;
  /** 标题右侧内容（官方 `ReactNode`；`#endContent` 插槽优先，prop 为回退）。 */
  endContent?: VNodeChild;
  /** 视觉隐藏分组头（标题仍可被读屏读到）。@default false */
  isHeaderHidden?: boolean;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
}
