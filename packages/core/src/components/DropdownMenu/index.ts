// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/index.ts

/**
 * @file index.ts
 * @input 无（导出汇总）
 * @output 与官方 `DropdownMenu/index.ts` 对齐的公开导出集合
 * @position 菜单族入口。
 *
 * 官方同文件还导出 `MenuPresentation`（= useAdaptivePresentation 的
 * AdaptivePresentation 别名），Vue 版以同名类型提供。
 */

export {default as DropdownMenu} from './DropdownMenu.vue';
export {default as DropdownMenuItem} from './DropdownMenuItem.vue';
export {default as DropdownMenuDivider} from './DropdownMenuDivider.vue';
export {default as DropdownMenuGroup} from './DropdownMenuGroup.vue';
export {default as DropdownMenuCheckboxItem} from './DropdownMenuCheckboxItem.vue';
export {default as DropdownMenuRadioGroup} from './DropdownMenuRadioGroup.vue';
export {default as DropdownMenuRadioItem} from './DropdownMenuRadioItem.vue';
export {default as DropdownMenuSubMenu} from './DropdownMenuSubMenu.vue';

// Vue 增补：ContextMenu 目录需要同一份键盘路径（契约禁止跨目录 import 私有文件）。
// 官方把该 hook 放在 hooks/ 内部；Vue 版由 DropdownMenu 目录持有并公开导出。
export {
  useMenuKeyboard,
  type UseMenuKeyboardOptions,
  type UseMenuKeyboardReturn,
} from './useMenuKeyboard';
export {MENU_ITEM_SELECTOR} from './menuItemRoles';
export {useMenuOverflow} from './useMenuOverflow';

// 公开上下文：调用方可以据此构建自定义菜单行（官方同）。
export {
  useDropdownMenuContext,
  provideDropdownMenuContext,
  DropdownMenuContextKey,
  DropdownMenuContextKey as DropdownMenuContext,
  type DropdownMenuContextValue,
  type DropdownMenuSize,
} from './menuContext';

export type {
  DropdownMenuProps,
  DropdownMenuPresentation,
  DropdownMenuButtonProps,
  DropdownMenuTriggerProps,
  DropdownMenuItemData,
  DropdownMenuDividerData,
  DropdownMenuSection,
  DropdownMenuOption,
} from './DropdownMenu.types';
export type {DropdownMenuItemProps, MenuItemIcon} from './DropdownMenuItem.types';
export type {DropdownMenuDividerProps} from './DropdownMenuDivider.types';
export type {DropdownMenuGroupProps} from './DropdownMenuGroup.types';
export type {DropdownMenuCheckboxItemProps} from './DropdownMenuCheckboxItem.types';
export type {DropdownMenuRadioGroupProps} from './DropdownMenuRadioGroup.types';
export type {DropdownMenuRadioItemProps} from './DropdownMenuRadioItem.types';
export type {
  DropdownMenuSubMenuProps,
  DropdownMenuSubMenuPresentation,
} from './DropdownMenuSubMenu.types';

/** 官方 `MenuPresentation`（= AdaptivePresentation）的 Vue 别名。 */
export type {DropdownMenuPresentation as MenuPresentation} from './DropdownMenu.types';
