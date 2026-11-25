// Copyright (c) Meta Platforms, Inc. and affiliates.

import Markdown from './Markdown.vue';
import './markdown-extra.css';

export {Markdown};

export type {
  MarkdownProps,
  MarkdownSource,
  MarkdownComponents,
  MarkdownInlinePlugin,
  MarkdownSourceLines,
} from './Markdown.types';

// canonical AST：节点类型 + 遍历/文本投影工具（逐字移植官方 ast.ts）
export {visitMarkdownNodes, markdownAstText} from './Markdown.ast';
export type {
  MarkdownAstPoint,
  MarkdownAstDataValue,
  MarkdownAstPosition,
  MarkdownAstNodeBase,
  MarkdownAstExtensionNode,
  MarkdownAstText,
  MarkdownAstInlineCode,
  MarkdownAstInlineMath,
  MarkdownAstLink,
  MarkdownAstImage,
  MarkdownAstCitation,
  MarkdownAstBreak,
  MarkdownAstPhrasingContent,
  MarkdownAstHeading,
  MarkdownAstParagraph,
  MarkdownAstCode,
  MarkdownAstMath,
  MarkdownAstBlockquote,
  MarkdownAstList,
  MarkdownAstListItem,
  MarkdownAstTable,
  MarkdownAstTableRow,
  MarkdownAstTableCell,
  MarkdownAstTableAlignment,
  MarkdownAstThematicBreak,
  MarkdownAstBlockContent,
  MarkdownAstRoot,
  MarkdownAstNodeMap,
  MarkdownAstNode,
} from './Markdown.ast';

// Markdown parser
export {
  parseMarkdownAst,
  parseInlineAst,
  slugify,
  uniqueSlug,
} from './Markdown.parser';

// 字符引用解码（逐字移植官方 characterReferences.ts）
export {decodeMarkdownCharacterReferences} from './Markdown.characterReferences';

// URL 安全策略（官方同一策略；供调用方在自定义渲染器里复用）
export {
  isSafeMarkdownParserUrl,
  normalizedMarkdownDestination,
  sanitizeMarkdownLinkUrl,
} from './Markdown.url';

// 方向判定（官方 i18n/Markdown 共享分类器的本目录副本）
export {
  blockDirection,
  firstStrongDirection,
  hasStrongRightToLeft,
  markdownBlockDirection,
  type BlockDirectionScope,
} from './Markdown.direction';

// ---------------------------------------------------------------------------
// 插件子系统（Wave 18 补：官方 `Markdown/plugins` 公开面，40 符号）
// ---------------------------------------------------------------------------
export * from './Markdown.plugins';
export * from './Markdown.remark';

export {
  parseMarkdown,
  parseInline,
  parseMarkdownIncremental,
  createIncrementalState,
} from './Markdown.parser';
export type {
  BlockNode,
  InlineNode,
  MathBlockNode,
  MathInlineNode,
  IncrementalState,
  IncrementalState as IncrementalParseState,
  IncrementalParseOptions,
  IncrementalMathParseOptions,
  BlockNodeWithMath,
  InlineNodeWithMath,
  ParseOptions,
  SourceRange,
  ListItemNode,
  TableCellNode,
  TableAlignment,
  MathParseOptions,
} from './Markdown.parser';

// 插件节点渲染器（官方 `MarkdownPluginNodeRenderer`）
export {
  MarkdownPluginNodeRenderer,
  renderMarkdownPluginNode,
  MarkdownPluginBoundary,
} from './MarkdownPluginNodeRenderer';
export type {MarkdownPluginNodeRendererProps} from './MarkdownPluginNodeRenderer';
