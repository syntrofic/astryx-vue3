// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input EmptyState 组件
 * @output 对应官方 `src/EmptyState/index.ts` 的导出集合：
 *   `EmptyState`、`EmptyStateProps`
 * @position `@syntrofic/core/EmptyState` 子路径入口。
 */

import EmptyState from './EmptyState.vue';

export type {
  EmptyStateHeadingLevel,
  EmptyStateProps,
} from './EmptyState.types';

export {EmptyState};
