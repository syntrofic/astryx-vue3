// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TreeList/index.ts（32 行）

/**
 * @file TreeList 组件导出
 * @output 对应官方 `src/TreeList/index.ts` 的导出集合：
 *   TreeList 组件；TreeListProps、TreeListDensity、TreeListVariant、TreeListItemData、
 *   TreeListVariantMap（官方 index.ts 的全部导出）。
 * @position `@syntrofic/core/TreeList` 子路径入口。
 *
 * 内部组件（TreeListItem / TreeListBranches）与 useTreeFocus 官方不公开导出，
 * 与官方保持一致不从这里导出。
 */

import TreeList from './TreeList.vue';
// 官方 TreeList 的焦点环/按压 overlay 来自共享 .stylex.ts 模块（不在 TreeList
// 自身 styles spec 内）；Vue 版放独立 CSS，由本入口引入（见文件头）。
import './treeList.css';

export {TreeList};

export type {
  AnimatedLayout,
  TreeListContent,
  TreeListDensity,
  TreeListItemData,
  TreeListProps,
  TreeListVariant,
  TreeListVariantMap,
} from './TreeList.types';
