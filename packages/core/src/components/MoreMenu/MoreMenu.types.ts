// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MoreMenu/MoreMenu.tsx（类型部分）

/**
 * @file MoreMenu.types.ts
 * @input 无
 * @output MoreMenuProps
 * @position MoreMenu 类型入口；官方 props 与 DropdownMenu 的按钮数据项同形。
 */

import type {CSSProperties, VNode, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {ButtonSize, ButtonVariant} from '../Button';
import type {LayerAlignment, LayerPlacement} from '../Layer';
import type {DropdownMenuOption, DropdownMenuPresentation} from '../DropdownMenu';

export interface MoreMenuProps {
  /** 菜单项 —— 动作/分隔线/分组的数据数组（与 DropdownMenu 的 items 同类型）。 */
  items: DropdownMenuOption[];
  /** trigger 按钮的可访问名（始终作为 aria-label；按钮始终是图标按钮）。 @default t('@astryx.moreMenu.label') = 'More options' */
  label?: string;
  /** trigger 的视觉变体。 @default 'ghost' */
  variant?: ButtonVariant;
  /** trigger 尺寸（缺省时跟随上下文，否则 'md'）。 @default 'md' */
  size?: ButtonSize;
  /** 覆盖默认的三点图标（默认图标注册表 'moreHorizontal'）。 */
  icon?: string | VNode | ((...args: never[]) => VNodeChild);
  /** trigger 是否禁用。 @default false */
  isDisabled?: boolean;
  /** 菜单相对 trigger 的方位（转交 DropdownMenu，默认值由它拥有）。 */
  placement?: LayerPlacement;
  /** 沿方位轴的对齐（转交 DropdownMenu）。 */
  alignment?: LayerAlignment;
  /** 呈现策略，转交 DropdownMenu。 */
  presentation?: DropdownMenuPresentation;
  /** 受控打开状态，配合 onOpenChange。 */
  isMenuOpen?: boolean;
  /** 菜单可见性变化回调。 */
  onOpenChange?: (isOpen: boolean) => void;
  /** 作用于菜单元素的普通 CSS 属性对象/数组。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className，作用于菜单元素）。 */
  className?: string;
  /** 官方 `style`（BaseProps）：作用于菜单元素的内联样式。 */
  style?: CSSProperties;
  /** 测试 id。 */
  'data-testid'?: string;
}
