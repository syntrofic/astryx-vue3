// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Grid / GridSpan 组件与类型
 * @output 对应官方 `src/Grid/index.ts` 的导出集合
 * @position `@syntrofic/core/Grid` 子路径入口。
 *
 * 官方：
 * ```ts
 * export {Grid} from './Grid';
 * export type {GridProps, GridColumns, GridAlignment} from './Grid';
 * export {GridSpan} from './GridSpan';
 * export type {GridSpanProps} from './GridSpan';
 * ```
 */

export {default as Grid} from './Grid.vue';
export {default as GridSpan} from './GridSpan.vue';
export type {GridProps, GridColumns, GridAlignment, GridSpanProps} from './Grid.types';
