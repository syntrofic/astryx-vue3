// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Tokenizer/index.ts 的导出集合

/**
 * @file index.ts
 * @input Tokenizer SFC + 类型
 * @output 与官方 `src/Tokenizer/index.ts` 对齐的公开导出：
 *   Tokenizer / TokenizerProps / TokenizerSize / TokenizerOverflowBehavior /
 *   TokenizerPresentation / TokenizerChange / TokenizerHandle /
 *   TokenizerStatus / TokenizerStatusType（+ Vue 增补 TokenizerContent）
 * @position `@syntrofic/core/Tokenizer` 子路径入口。
 */

import Tokenizer from './Tokenizer.vue';

export {Tokenizer};

export type {
  TokenizerProps,
  TokenizerSize,
  TokenizerOverflowBehavior,
  TokenizerPresentation,
  TokenizerChange,
  TokenizerHandle,
  TokenizerStatus,
  TokenizerStatusType,
  TokenizerContent,
  SearchableItem,
  SearchSource,
  SearchContext,
  BaseTypeaheadMenu,
} from './Tokenizer.types';

export {TokenizerClearAllMessageContext, TokenizerItemRemovableContext} from './TokenizerCompositionContext';
