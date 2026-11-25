// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Breadcrumbs/BreadcrumbItem.tsx（类型部分）

/**
 * @file BreadcrumbItem.types.ts
 * @output BreadcrumbItemProps
 * @position BreadcrumbItem 类型入口；与官方 .d.ts 对齐。
 *
 * ReactNode → Vue 投影：
 * - `children` → 默认插槽
 * - `startIcon` → `startIcon` prop（字符串/数字/VNode）或 `#start-icon` 插槽
 * - `menu`（DropdownMenuOption[] | ReactNode）→ `menu` 数据数组 prop 或 `#menu` 插槽
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {LinkComponentType} from '../Link';
import type {DropdownMenuOption, DropdownMenuSize} from '../DropdownMenu';

/** 官方 `BreadcrumbItemProps`。 */
export interface BreadcrumbItemProps {
  /**
   * 自定义链接组件（覆盖 LinkProvider 默认值）。
   * 只用于非当前项；必须接受 href / class / style / children。
   */
  as?: LinkComponentType;

  /** 面包屑链接 URL；当前页省略。 */
  href?: string;

  /** 点击回调（有/无 href 都可用）。 */
  onClick?: (event: MouseEvent) => void;

  /**
   * 标记为当前页面：渲染为带 `aria-current="page"` 的 span。
   * 省略时，若没有显式当前项，最后一项由 DOM 自动检测为当前项；
   * 传 `false` 可退出自动检测。
   * @default undefined
   */
  isCurrent?: boolean;

  /** 标签前的图标（ReactNode → prop 或 `#start-icon` 插槽）。 */
  startIcon?: VNodeChild;

  /**
   * 激活时打开的菜单。使用与 DropdownMenu / MoreMenu / ContextMenu 相同的
   * `DropdownMenuOption[]` 数据 API（组合式 `DropdownMenuItem` 子元素用 `#menu` 插槽）。
   * 设置后该项渲染为链接样式的菜单触发器（`aria-haspopup="menu"` + 尾部 chevron），
   * 且优先于 href / onClick。
   */
  menu?: DropdownMenuOption[] | VNodeChild;

  /**
   * 传递给菜单项的尺寸（行内边距/排版）。
   * 默认由面包屑变体推断：`'supporting'` → `'sm'`，否则 `'md'`。
   */
  menuSize?: DropdownMenuSize;

  /** 普通 CSS 属性对象/数组，合并进根元素内联样式（官方 `xstyle`）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}
