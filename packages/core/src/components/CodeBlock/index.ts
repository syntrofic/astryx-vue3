// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CodeBlock/index.ts

/**
 * @file CodeBlock 组件导出
 * @output 与官方 `CodeBlock/index.ts` 一致的公开面：CodeBlock 组件 + `Code`
 *   （官方 `../Code` 的公开值）+ `createCodeLanguage` / `CodeLanguage` 语言值
 *   API + 官方 tokenizer 公开 API（tokenize / tokenizeAsync / tokenizeStreaming /
 *   flatTokensToLines / SYNC_TOKENIZE_THRESHOLD + token 类型）+ 官方 CSS Highlight
 *   API 子系统（applyHighlightRangesChunked / Batch / Flat、cleanupRanges、
 *   ensureHighlightStyles、TOKEN_TYPES）。
 *   9 个官方 `CodeBlock/languages/*` 语言值**不**由 index.ts 导出（官方同样不导出），
 *   它们各自是独立子路径模块，见 `./languages/*`。
 */

import CodeBlock from './CodeBlock.vue';
import './codeblock-extra.css';

export type {CodeBlockProps} from './CodeBlock.types';

export {createCodeLanguage} from './grammar';
export type {
  CodeLanguage,
  CodeLanguageToken,
  CodeLanguageTokenize,
  CreateCodeLanguageOptions,
} from './grammar';

export {Code} from '../Code';
export type {CodeProps, CodeColor, CodeSize} from '../Code';

export {
  tokenize,
  tokenizeAsync,
  tokenizeStreaming,
  flatTokensToLines,
  SYNC_TOKENIZE_THRESHOLD,
} from './tokenizer';
export type {SyntaxToken, TokenLine} from './tokenizer';

// 官方 CSS Custom Highlight API 子系统（range 模式）：组件在支持
// `CSS.highlights` 且非 Safari 时使用，否则回退 span 路径。运行时能力探测在
// CodeBlock.vue；这些函数也可被自定义渲染器直接消费。
export {
  applyHighlightRangesChunked,
  applyHighlightRangesBatch,
  applyHighlightRangesFlat,
  cleanupRanges,
} from './highlightRanges';
export {ensureHighlightStyles, TOKEN_TYPES} from './highlightStyles';

// 官方把以下 fence/diff 纯函数导出在 `CodeBlock/tokenizer.ts`（官方
// `CodeBlock/index.ts` 没有再导出，属内部工具）；Markdown 的 code 分支按官方
// Markdown.tsx 的用法直接消费它们，这里以 `@internal` 形式给同包内复用。
// 不属于稳定的公开 API 承诺，第三方请勿依赖。
/** @internal 围栏信息串 → `{language, isDiff}`（`diff` / `diff-<lang>` 分层）。 */
export {parseFenceLanguage} from './tokenizer';
/** @internal unified diff → glyph 列 / 基础语言 content / 行分类。 */
export {splitDiffLines, diffLineKind, fileHeaderLines} from './tokenizer';
/** @internal */
export type {DiffLineKind} from './tokenizer';

export {CodeBlock};
