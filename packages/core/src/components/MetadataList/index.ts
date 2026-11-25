// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/MetadataList/index.ts 的导出集合。

/**
 * @file index.ts
 * @input MetadataList / MetadataListItem SFC、类型、上下文类型
 * @output MetadataList / MetadataListItem 组件与 props/types
 * @position `@syntrofic/core/MetadataList` 子路径入口；由 packages/core/src/index.ts
 *   重新导出（Lead 统一生成）。
 */

export {default as MetadataList} from './MetadataList.vue';
export type {
  MetadataListColumns,
  MetadataListProps,
} from './MetadataList.types';
export {default as MetadataListItem} from './MetadataListItem.vue';
export type {MetadataListItemProps} from './MetadataListItem.types';
export type {
  MetadataListLabelConfig,
  MetadataListContextValue,
} from './MetadataList.context';
