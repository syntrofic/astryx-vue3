// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/domainTokens/

/**
 * @file domainTokenDefaults.ts
 * @input syntaxTokenDefaults（语法高亮令牌）与 dataTokenDefaults（数据可视化令牌）
 * @output domainTokenDefaults / DomainTokenName
 * @position 主题域令牌默认值；被 tokenDefaults 合并。
 */

import {dataTokenDefaults, type DataTokenName} from './dataTokenDefaults';
import {
  syntaxTokenDefaults,
  type SyntaxTokenName,
} from './syntaxTokenDefaults';

/** All domain token defaults merged — used by defineTheme for validation. */
export const domainTokenDefaults: Record<string, string> = {
  ...syntaxTokenDefaults,
  ...dataTokenDefaults,
};

/** Union of all domain token names */
export type DomainTokenName = SyntaxTokenName | DataTokenName;

export {dataTokenDefaults, type DataTokenName} from './dataTokenDefaults';
export {
  syntaxTokenDefaults,
  type SyntaxTokenName,
} from './syntaxTokenDefaults';
