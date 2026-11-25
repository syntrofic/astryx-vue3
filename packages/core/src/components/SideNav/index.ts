// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input SideNav 家族组件、类型与折叠/渲染上下文
 * @output SideNav 模块公开入口（对应官方 `src/SideNav/index.ts` 的导出集合）
 * @position `@syntrofic/core/SideNav` 子路径入口。
 */

import './sideNavItemStyles.css';

export {default as SideNav} from './SideNav.vue';
export type {SideNavProps} from './SideNav.types';

export {default as SideNavSection} from './SideNavSection.vue';
export type {SideNavSectionProps} from './SideNavSection.types';

export {default as SideNavItem} from './SideNavItem.vue';
export type {SideNavItemProps, NavItemSize} from './SideNavItem.types';

export {default as SideNavCollapseButton} from './SideNavCollapseButton.vue';
export type {SideNavCollapseButtonProps} from './SideNavCollapseButton.types';

export {default as SideNavHeading} from './SideNavHeading.vue';
export type {SideNavHeadingProps} from './SideNavHeading.types';

export {
  SideNavCollapseContext,
  SideNavRenderContext,
  SideNavItemDepthContext,
  useSideNavCollapse,
  useSideNavRenderMode,
} from './sideNavContexts';
export type {
  SideNavCollapseState,
  SideNavCollapsibleConfig,
  SideNavControlledCollapsible,
  SideNavImperativeCollapseHandle,
  SideNavRenderMode,
} from './sideNavContexts';
