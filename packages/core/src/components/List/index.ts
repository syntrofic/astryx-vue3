// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/List/index.ts

/**
 * @file List 组件导出
 * @output 对应官方 `src/List/index.ts` 的导出集合：
 *   List、ListItem 组件；ListProps、ListStyle、ListDensity、ListEdge、
 *   ListItemProps（官方 index.ts 的全部导出）。
 * @position `@syntrofic/core/List` 子路径入口。
 */

import List from './List.vue';
import ListItem from './ListItem.vue';

export type {
  ListProps,
  ListDensity,
  ListEdge,
  ListStyle,
  AnimatedLayout,
  Reorderable,
  ItemSwipeAction,
  ItemSwipeActions,
  ItemSwipeBehavior,
} from './List.types';
export type {ListItemProps, ListItemContent, ItemAlign} from './ListItem.types';
export type {ListContextValue} from './ListContext';

export {List, ListItem};
export {ListContext, ListStaticContext, ListMarkerScope, ListEdgeScope, listStaticMark} from './ListContext';
export type {ListMarker, ListStaticMark, ListTaskMarker} from './ListContext';
