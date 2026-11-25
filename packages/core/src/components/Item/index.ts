// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Item/index.ts

/**
 * @file Item 组件导出
 * @output 对应官方 `src/Item/index.ts` 的导出集合：Item 组件 + ItemProps /
 *   ItemAlign / ItemDensity / ItemSwipeAction / ItemSwipeActions /
 *   ItemSwipeActionVariant / ItemSwipeBehavior。
 *   额外导出内部接缝（`@internal`）：Item 的 5 个上下文与 provide/use 助手，
 *   供同包组件（CheckboxList / RadioList / List / 菜单）改为复用 Item 时注入。
 * @position `@syntrofic/core/Item` 子路径入口。
 */

// 官方共享 privateAttributes/press.stylex.ts 的合成层按压声明（见文件头）。
import './pressLayer.css';

export {default as Item} from './Item.vue';
export type {
  ItemProps,
  ItemAlign,
  ItemDensity,
  ItemSwipeAction,
  ItemSwipeActions,
  ItemSwipeActionVariant,
  ItemSwipeBehavior,
  ItemContent,
  Swipe,
} from './Item.types';

// 内部接缝（官方 `src/Item/*Context.tsx` 的等价物，非公共 API）。
// @internal 官方不导出这些名字；Vue 版因「组件目录之间禁止 import 私有文件」
// 必须在 index 上暴露，供兄弟组件复用 Item 时注入/读取（见 README「复用清单」）。
export {
  ItemDescriptionContext,
  ItemLabelContext,
  ItemLabelNeededContext,
  ItemListRowContext,
  ItemMarkerColumnsContext,
  ItemTrailingContext,
  provideItemDescription,
  provideItemLabel,
  provideItemLabelNeeded,
  provideItemListRow,
  provideItemMarkerColumns,
  provideItemTrailing,
  useItemDescription,
  useItemLabel,
  useItemLabelNeeded,
  useItemListRow,
  useItemMarkerColumns,
  useItemTrailing,
  type ItemContextValue,
} from './ItemContext';
