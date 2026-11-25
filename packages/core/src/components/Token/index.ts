// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Token/index.ts

/**
 * @file Token 组件导出
 * @output 对应官方 `src/Token/index.ts`：Token、TokenProps、TokenColor、
 *   TokenSize、TokenColorMap（module augmentation 入口）。
 */

import Token from './Token.vue';
import './token-extra.css';

export type {
  TokenProps,
  TokenColor,
  TokenSize,
  TokenColorMap,
} from './Token.types';

export {Token};
