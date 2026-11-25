// Compatibility entry point for the legacy node projection.
export {parseMarkdown, parseInline, parseMarkdownIncremental, createIncrementalState} from './Markdown.parser';
export type {
  BlockNode, BlockNodeWithMath, InlineNode, InlineNodeWithMath, MathBlockNode,
  MathInlineNode, IncrementalState, SourceRange, ListItemNode, TableCellNode,
  TableAlignment, ParseOptions, MathParseOptions, IncrementalParseOptions,
  IncrementalMathParseOptions,
} from './Markdown.parser';
