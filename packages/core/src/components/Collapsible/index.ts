// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Collapsible/index.ts 的导出集合。

/**
 * @file Collapsible 模块入口
 * @position `@syntrofic/core/Collapsible` 子路径入口；导出 Collapsible、
 *   CollapsibleGroup、useCollapsible 与全部公开类型（同官方 index.ts）。
 */

export {default as Collapsible} from './Collapsible.vue';
export {default as CollapsibleGroup} from './CollapsibleGroup.vue';

export {useCollapsible} from './useCollapsible';
export type {CollapsibleInput} from './useCollapsible';

export type {
  AnimatedLayout,
  CollapsibleChevronPosition,
  CollapsibleConfig,
  CollapsibleGroupDensity,
  CollapsibleGroupProps,
  CollapsibleProps,
  CollapsibleRegionProps,
  CollapsibleTriggerProps,
  UseCollapsibleOptions,
  UseCollapsibleReturn,
} from './Collapsible.types';
