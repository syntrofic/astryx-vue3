// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input TopNav 家族组件、类型与上下文
 * @output TopNav 模块公开入口（对应官方 `src/TopNav/index.ts` 的导出集合）
 * @position `@syntrofic/core/TopNav` 子路径入口。
 */

import './topNavShared.css';

export {default as TopNav} from './TopNav.vue';
export type {TopNavProps} from './TopNav.types';

export {default as TopNavHeading} from './TopNavHeading.vue';
export type {TopNavHeadingProps} from './TopNavHeading.types';

export {default as TopNavItem} from './TopNavItem.vue';
export type {TopNavItemProps, NavItemSize} from './TopNavItem.types';

export {default as TopNavMenu} from './TopNavMenu.vue';
export type {TopNavMenuProps, TopNavMenuItemData} from './TopNavMenu.types';

export {default as TopNavMegaMenu} from './TopNavMegaMenu.vue';
export type {TopNavMegaMenuProps} from './TopNavMegaMenu.types';

export {default as TopNavMegaMenuItem} from './TopNavMegaMenuItem.vue';
export type {TopNavMegaMenuItemProps} from './TopNavMegaMenuItem.types';

export {default as TopNavMegaMenuFeaturedCard} from './TopNavMegaMenuFeaturedCard.vue';
export type {TopNavMegaMenuFeaturedCardProps} from './TopNavMegaMenuFeaturedCard.types';

// 与官方 `src/TopNav/index.ts` 同名导出：AppShell 等提供渲染模式的消费者使用。
export {
  TopNavRenderContext,
  TopNavMobileContentContext,
  TopNavSlotContext,
  TopNavMegaMenuCloseContext,
  useTopNavRenderMode,
  useTopNavSlot,
  useTopNavMobileContent,
  pickCloses,
} from './topNavContexts';
export type {TopNavRenderMode, TopNavSlot} from './topNavContexts';
