// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/syntax/tokens.ts

/**
 * @file tokens.ts
 * @input None（纯令牌定义；复用主题目录已移植的同一份官方默认值）
 * @output syntaxTokenDefaults、SyntaxTokenName、DIFF_SYNTAX_TOKEN_NAMES
 * @position theme/syntax 子路径模块的 token 面。官方此文件是 `domainTokens/`
 *   的子模块；Vue 版主题域令牌 barrel（`domainTokenDefaults.ts`）已从
 *   `../syntaxTokenDefaults` 取同一份定义，这里只做 re-export，避免两份默认值漂移。
 *
 * 14 个 token 颜色 + code 背景 + 5 个 diff 行槽位（added / removed /
 * diff-header / added-marker / removed-marker），默认引用主题的语义令牌，
 * 因此未包裹 SyntaxTheme 时也随主题自适应；`defineSyntaxTheme()` 的 diff 槽位可选，
 * 未设置时保留默认（见 defineSyntaxTheme.ts）。
 *
 * @see https://github.com/meta/astryx/issues/1148
 */

export {
  DIFF_SYNTAX_TOKEN_NAMES,
  syntaxTokenDefaults,
  type SyntaxTokenName,
} from '../syntaxTokenDefaults';
