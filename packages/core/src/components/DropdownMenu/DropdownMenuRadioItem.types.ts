// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuRadioItem.tsx（类型部分）

/**
 * @file DropdownMenuRadioItem.types.ts
 * @input 无
 * @output DropdownMenuRadioItemProps
 * @position DropdownMenu 家族；单选组里的一个选项（role="menuitemradio"）。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {MenuItemIcon} from './DropdownMenuItem.types';

export interface DropdownMenuRadioItemProps {
  /** 该项在组内代表的值；组的 `value` 与它相等即为选中。 */
  value: string;
  /** 标识该选项的主标签文本（也可用 `#label` 插槽）。 */
  label: VNodeChild;
  /** 标签下方的次要描述（也可用 `#description` 插槽）。 */
  description?: VNodeChild;
  /** 标签前的图标。 */
  icon?: MenuItemIcon;
  /**
   * 该单选行自身是否禁用。禁用项仍留在可访问性树里（aria-disabled），
   * 方向键与 typeahead 仍能到达它；指针高亮跳过它，选择被阻止。 @default false
   */
  isDisabled?: boolean;
  /** 标签/描述后的内容，如徽标或元信息。 */
  endContent?: VNodeChild;
  /** 调用方 click（在行自身选择之后运行）。 */
  onClick?: (event: MouseEvent) => void;
  /** 普通 CSS 属性对象/数组。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className）。 */
  className?: string;
  /** 测试 id。 */
  'data-testid'?: string;
  dataTestid?: string;
}
