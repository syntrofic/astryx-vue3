// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuCheckboxItem.tsx（类型部分）

/**
 * @file DropdownMenuCheckboxItem.types.ts
 * @input 无
 * @output DropdownMenuCheckboxItemProps
 * @position DropdownMenu 家族；可独立勾选的菜单行（role="menuitemcheckbox"）。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {MenuItemIcon} from './DropdownMenuItem.types';

export interface DropdownMenuCheckboxItemProps {
  /** 标识该项的主标签文本（也可用 `#label` 插槽）。 */
  label: VNodeChild;
  /** 标签下方的次要描述（也可用 `#description` 插槽）。 */
  description?: VNodeChild;
  /** 标签前的图标。 */
  icon?: MenuItemIcon;
  /** 是否已勾选（受控——配合 onChange）。 */
  value: boolean;
  /** 切换时以前一个勾选状态回调。 */
  onChange?: (checked: boolean) => void;
  /**
   * 是否禁用。禁用项仍留在可访问性树里（aria-disabled），方向键与 typeahead
   * 仍能到达它；指针高亮跳过它，激活被阻止。 @default false
   */
  isDisabled?: boolean;
  /**
   * 切换后是否关闭菜单。checkbox 默认保持打开，以便一次会话里切换多个。 @default false
   */
  hasCloseOnSelect?: boolean;
  /** 标签/描述后的内容，如快捷键提示或徽标。 */
  endContent?: VNodeChild;
  /** 调用方 click（在行自身切换之后运行）。 */
  onClick?: (event: MouseEvent) => void;
  /** 普通 CSS 属性对象/数组。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className）。 */
  className?: string;
  /** 测试 id。 */
  'data-testid'?: string;
  dataTestid?: string;
}
