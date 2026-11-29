// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layout/LayoutContent.tsx（类型部分）

/**
 * @file LayoutContent.types.ts
 * @output LayoutContentProps
 * @position LayoutContent 的公共类型，与官方 `.d.ts` 对齐。
 */

/** HTML ARIA role（官方 `React.AriaRole`；Vue 无对应导出，用 string 收窄到官方常用值）。 */
type AriaRole = string;
import type {VNodeChild} from 'vue';
import type {SpacingStep, XStyle} from '../../utils';

/** 官方 `LayoutContentProps` 的 Vue 映射（BaseProps 走 attrs 透传）。 */
export interface LayoutContentProps {
  /** Additional class on the content element. */
  className?: string;

  /** 内容（默认插槽）。 */
  children?: VNodeChild;
  /** 内容区内边距（spacing step），覆盖容器默认内边距。 */
  padding?: SpacingStep;
  /** 是否允许内容区滚动；默认 true。 */
  isScrollable?: boolean;
  /** landmark 的无障碍名称（滚动区域也会用它命名）。 */
  label?: string;
  /** ARIA landmark 角色（页面主内容区用 `main`）。 */
  role?: AriaRole;
  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;
}
