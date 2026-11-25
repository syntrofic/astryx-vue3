// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Pagination 组件、类型与 generatePageRange
 * @output Pagination 模块公开入口（对应官方 `src/Pagination/index.ts`）
 * @position `@syntrofic/core/Pagination` 子路径入口。
 */

export {default as Pagination} from './Pagination.vue';
export {generatePageRange} from './paginationRange';
export type {
  PaginationProps,
  PaginationVariant,
  PaginationVariantMap,
  PaginationSize,
} from './Pagination.types';
