// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layout/LayoutFooter.tsx（类型部分）

/**
 * @file LayoutFooter.types.ts
 * @output LayoutFooterProps
 * @position LayoutFooter 的公共类型，与官方 `.d.ts` 对齐。
 */

/** HTML ARIA role（官方 `React.AriaRole`；Vue 无对应导出，用 string 收窄到官方常用值）。 */
type AriaRole = string;
import type {VNodeChild} from 'vue';
import type {SizeValue, SpacingStep, XStyle} from '../../utils';

export type {SizeValue};

/** 官方 `LayoutFooterProps` 的 Vue 映射（BaseProps 走 attrs 透传）。 */
export interface LayoutFooterProps {
  /** Additional class on the outer footer. */
  className?: string;

  /** 底部内容（默认插槽）。 */
  children?: VNodeChild;
  /** 顶部是否画主题分隔线；默认取父 Layout 的 `defaultHasDividers`，否则 false。 */
  hasDivider?: boolean;
  /** 底部高度；数字按 px，字符串原样。 */
  height?: SizeValue;
  /** 内边距（spacing step）。 */
  padding?: SpacingStep;
  /** landmark 的无障碍名称。 */
  label?: string;
  /** ARIA landmark 角色（站点级 footer 用 `contentinfo`）。 */
  role?: AriaRole;
  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;
}
