// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Breadcrumbs/index.ts

/**
 * @file Breadcrumbs 模块公开入口
 * @output 与官方 `src/Breadcrumbs/index.ts` 对齐的导出集合：
 *   Breadcrumbs / BreadcrumbItem + 类型 + DropdownMenu 行组件的 `Breadcrumb*` 别名
 * @position `@syntrofic/core/Breadcrumbs` 子路径入口。
 *
 * 官方把 DropdownMenu 的行组件以 `Breadcrumb*` 别名再导出（breadcrumb `menu`
 * prop 复用 DropdownMenu item API），Vue 版从 DropdownMenu 的公开入口转出同一组
 * 别名，保证「现有 DropdownMenu item 定义可原样搬进面包屑菜单」。
 */

export {default as Breadcrumbs} from './Breadcrumbs.vue';
export {default as BreadcrumbItem} from './BreadcrumbItem.vue';

export type {
  BreadcrumbsProps,
  BreadcrumbsVariant,
  BreadcrumbsVariantMap,
} from './Breadcrumbs.types';
export type {BreadcrumbItemProps} from './BreadcrumbItem.types';

// ---- DropdownMenu 行组件的 Breadcrumb* 别名（官方 index.ts 的导出集合） ----
export {
  DropdownMenuItem as BreadcrumbMenuItem,
  DropdownMenuDivider as BreadcrumbMenuDivider,
  DropdownMenuGroup as BreadcrumbMenuGroup,
  DropdownMenuCheckboxItem as BreadcrumbMenuCheckboxItem,
  DropdownMenuRadioGroup as BreadcrumbMenuRadioGroup,
  DropdownMenuRadioItem as BreadcrumbMenuRadioItem,
  DropdownMenuSubMenu as BreadcrumbMenuSubMenu,
} from '../DropdownMenu';
export type {
  DropdownMenuItemProps as BreadcrumbMenuItemProps,
  DropdownMenuDividerProps as BreadcrumbMenuDividerProps,
  DropdownMenuGroupProps as BreadcrumbMenuGroupProps,
  DropdownMenuCheckboxItemProps as BreadcrumbMenuCheckboxItemProps,
  DropdownMenuRadioGroupProps as BreadcrumbMenuRadioGroupProps,
  DropdownMenuRadioItemProps as BreadcrumbMenuRadioItemProps,
  DropdownMenuSubMenuProps as BreadcrumbMenuSubMenuProps,
  DropdownMenuOption as BreadcrumbMenuOption,
  DropdownMenuItemData as BreadcrumbMenuItemData,
  DropdownMenuDividerData as BreadcrumbMenuDividerData,
  DropdownMenuSection as BreadcrumbMenuSection,
} from '../DropdownMenu';
