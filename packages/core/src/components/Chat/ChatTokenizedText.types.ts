// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatTokenizedText.tsx（类型部分）

/**
 * @file ChatTokenizedText.types.ts
 * @output ChatTokenizedTextProps
 * @position ChatTokenizedText 公共类型；与官方 .d.ts 对齐。
 */

import type {ChatComposerToken} from './chatComposerToken';
import type {XStyle} from './chatTypes';

export interface ChatTokenizedTextProps {
  /** The message text containing serialized token values. */
  children?: string;
  /** Token definitions — same type returned by trigger onSelect. */
  tokens?: ChatComposerToken[];
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
