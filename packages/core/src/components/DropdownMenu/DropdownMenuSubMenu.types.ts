// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuSubMenu.tsx（类型部分）

/**
 * @file DropdownMenuSubMenu.types.ts
 * @input 无
 * @output DropdownMenuSubMenuProps / DropdownMenuSubMenuPresentation
 * @position DropdownMenu 家族；一个菜单行，展开自己的子 flyout（手机上为钻入视图）。
 */

import type {VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {XStyle} from '../../utils';
import type {MenuItemIcon} from './DropdownMenuItem.types';

/**
 * 子菜单呈现策略：
 * - `'flyout'`：桌面侧向 flyout；
 * - `'drill-in'`：手机上的钻入视图；
 * - `'adaptive'`：按菜单打开时的紧凑粗指针策略选择。
 */
export type DropdownMenuSubMenuPresentation = 'flyout' | 'drill-in' | 'adaptive';

export interface DropdownMenuSubMenuProps extends /* @vue-ignore */ Omit<BaseProps<HTMLElement>, 'role' | 'tabindex'> {
  /** Id of the trigger row, also used to label the flyout. */
  id?: string;
  onClick?: (event: MouseEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  /** trigger 行前的图标。 */
  icon?: MenuItemIcon;
  /** trigger 行的主标签文本（也可用 `#label` 插槽）。 */
  label: VNodeChild;
  /** 标签下方的次要描述（也可用 `#description` 插槽）。 */
  description?: VNodeChild;
  /** 是否禁用。 @default false */
  isDisabled?: boolean;
  /** 打开中时用 Spinner 代替 chevron。 @default false */
  hasSpinner?: boolean;
  /** flyout 的自定义宽度。 */
  menuWidth?: number | string;
  /** flyout 打开/关闭时回调。 */
  onOpenChange?: (isOpen: boolean) => void;
  /** 呈现策略。 @default 'adaptive' */
  presentation?: DropdownMenuSubMenuPresentation;
  /** hover 触发打开的延迟（ms）。 @default 150 */
  delay?: number;
  /** hover 离开后关闭的延迟（ms）。 @default 200 */
  hideDelay?: number;
  /** flyout 的 `role="menu"` 之上、菜单行之外的内容（如筛选框）。 */
  header?: VNodeChild;
  /** 见 header。 */
  footer?: VNodeChild;
  /** 子菜单自己的 `role="menu"` 元素的 testid。 */
  menuDataTestId?: string;
  /** trigger 行的 testid。 */
  'data-testid'?: string;
  /** 普通 CSS 属性对象/数组。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className）。 */
  className?: string;
}
