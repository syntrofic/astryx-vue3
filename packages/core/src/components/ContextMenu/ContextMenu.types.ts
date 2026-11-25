// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ContextMenu/ContextMenu.tsx（类型部分）+ index.ts

/**
 * @file ContextMenu.types.ts
 * @input 无
 * @output ContextMenuProps / ContextMenuOption 及数据模型别名
 * @position ContextMenu 类型入口；与官方 .d.ts 对齐。
 */

import type {StyleValue, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {DropdownMenuOption} from '../DropdownMenu';

export type {
  DropdownMenuItemData as ContextMenuItemData,
  DropdownMenuDividerData as ContextMenuDividerData,
  DropdownMenuSection as ContextMenuSection,
} from '../DropdownMenu';
/** 官方 `ContextMenuOption`。 */
export type ContextMenuOption = DropdownMenuOption;

/** 官方 `AdaptivePresentation` 在 ContextMenu 里的呈现策略。 */
export type ContextMenuPresentation = 'popover' | 'bottom-sheet' | 'adaptive';

interface ContextMenuBaseProps {
  /** trigger 包裹元素渲染成什么：div（块）或 span（行内）。 @default 'div' */
  triggerAs?: 'div' | 'span';
  /** trigger 包裹元素的样式（右键目标）；默认是紧贴内容的小盒子。 */
  triggerXstyle?: XStyle;
  /** Trigger content. It can also be provided in the default slot. */
  children?: VNodeChild;
  /** 自定义菜单宽度。 @default '160px' */
  menuWidth?: number | string;
  /** 菜单行尺寸。 @default 'md' */
  size?: 'sm' | 'md' | 'lg';
  /** 菜单表面的可访问名，打开时公布。 @default t('@astryx.contextMenu.label') = 'Context menu' */
  label?: string;
  /** true 时右键显示浏览器原生菜单。 */
  isDisabled?: boolean;
  /** 菜单打开/关闭时回调。 */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * 呈现策略。adaptive 在紧凑粗指针视口使用 bottom sheet。
   */
  presentation?: ContextMenuPresentation;
  /** 普通 CSS 属性对象/数组（作用于菜单元素）。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className，作用于菜单元素）。 */
  className?: string;
  /** Inline styles for the menu surface. */
  style?: StyleValue;
  /** 测试 id（作用于 trigger 包裹元素）。 */
  'data-testid'?: string;
}

export type ContextMenuProps = ContextMenuBaseProps & (
  | {items: ContextMenuOption[]; menuContent?: undefined}
  | {items?: undefined; menuContent?: VNodeChild}
);

/** Flat inputs for the Vue component and its slots. */
export interface ContextMenuRuntimeProps extends ContextMenuBaseProps {
  items?: ContextMenuOption[];
  menuContent?: VNodeChild;
}
