// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ContextMenu/index.ts

/**
 * @file index.ts
 * @input 无（导出汇总）
 * @output ContextMenu + 与官方一致的菜单行别名（ContextMenuItem / ContextMenuDivider /
 *   ContextMenuGroup / ContextMenuCheckboxItem / ContextMenuRadioGroup /
 *   ContextMenuRadioItem / ContextMenuSubMenu），以及相关类型
 * @position ContextMenu 模块入口。
 *
 * 官方 index 直接 re-export DropdownMenu 家族组件并改名为 ContextMenu*；
 * Vue 版通过 DropdownMenu 的公开 index 引用（契约：组件目录之间只能 import
 * 对方 index.ts 的公开导出）。
 */

export {default as ContextMenu} from './ContextMenu.vue';
export type {
  ContextMenuProps,
  ContextMenuPresentation,
  ContextMenuItemData,
  ContextMenuDividerData,
  ContextMenuSection,
  ContextMenuOption,
} from './ContextMenu.types';

export {
  DropdownMenuItem as ContextMenuItem,
  DropdownMenuDivider as ContextMenuDivider,
  DropdownMenuGroup as ContextMenuGroup,
  DropdownMenuCheckboxItem as ContextMenuCheckboxItem,
  DropdownMenuRadioGroup as ContextMenuRadioGroup,
  DropdownMenuRadioItem as ContextMenuRadioItem,
  DropdownMenuSubMenu as ContextMenuSubMenu,
} from '../DropdownMenu';

export type {
  DropdownMenuItemProps as ContextMenuItemProps,
  DropdownMenuDividerProps as ContextMenuDividerProps,
  DropdownMenuGroupProps as ContextMenuGroupProps,
  DropdownMenuCheckboxItemProps as ContextMenuCheckboxItemProps,
  DropdownMenuRadioGroupProps as ContextMenuRadioGroupProps,
  DropdownMenuRadioItemProps as ContextMenuRadioItemProps,
  DropdownMenuSubMenuProps as ContextMenuSubMenuProps,
  DropdownMenuSubMenuPresentation as ContextMenuSubMenuPresentation,
} from '../DropdownMenu';

/** 官方 `MenuPresentation` 别名（= AdaptivePresentation）。 */
export type {MenuPresentation} from '../DropdownMenu';
