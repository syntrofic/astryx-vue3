// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Heading/index.ts

/**
 * @file Heading 组件导出
 * @position Heading 子路径入口；Text/index.ts 亦会 re-export（与官方一致）。
 */

export {default as Heading} from './Heading.vue';
export type {
  HeadingProps,
  HeadingLevel,
  HeadingType,
  HeadingTypeMap,
} from './Heading.types';
