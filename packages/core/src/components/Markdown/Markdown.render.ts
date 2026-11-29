// Copyright (c) Meta Platforms, Inc. and affiliates.
// 基于 @astryxdesign/core@0.7.17 src/Markdown/Markdown.tsx（2666 行）的渲染层移植：
// renderInline（L1007-L1264）、getElementSpacing（L1270-L1310）、
// renderBlock（L1387-L2232）、表格列宽算法（L1336-L1367）与主组件渲染（L2637-L2654）。
//
// DOM 逐项对齐官方：
// - 块元素：heading → h1..h6、paragraph → div[role=paragraph]（官方刻意不用 <p>）、
//   list → div.astryx-markdown-list > List、code → div.astryx-markdown-codeblock > CodeBlock、
//   blockquote → Blockquote、table → div.astryx-markdown-table > Table、hr、image → div > img；
// - 每个块反射 themeProps('markdown-*', {density[, level]}) 的稳定类名与 data-*；
// - contentWidth / contentAlign 走「类 + 内联 CSS 变量」（ADR-4），CSS 在 Markdown.vue 中消费；
// - 行内：strong/em/del/code/a/img/br 使用原生元素 + Markdown 自身样式（与官方 stylex 静态类等价）。
//
import {Fragment, h, type Component, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {cx, themeProps, type XStyle} from '../../utils';
import {Blockquote} from '../Blockquote';
import {CheckboxList, CheckboxListItem} from '../CheckboxList';
import {Citation} from '../Citation';
import type {CitationSource} from '../Citation';
import {Code} from '../Code';
import {CodeBlock, parseFenceLanguage, type CodeLanguage} from '../CodeBlock';
import {listedLanguage} from '../CodeBlock/grammar';
import {getMarkdownFenceProposal} from './Markdown.pluginSemanticFence';
import {markdownExtensionText, type PreparedMarkdownPlugins} from './Markdown.pluginProtocol';
import {renderMarkdownPluginNode} from './MarkdownPluginNodeRenderer';
import {MarkdownHeadingLinks} from './MarkdownHeadingLinks';
import type {MarkdownHeadingProjection} from './Markdown.headingProjection';
import type {RuntimeExtensionNode} from './Markdown.parser';
import {List, ListItem} from '../List';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '../Table';
import type {
  MarkdownAstBlockContent,
  MarkdownAstListItem,
  MarkdownAstList,
  MarkdownAstPhrasingContent,
  MarkdownAstTable,
  MarkdownAstTableAlignment,
  MarkdownAstTableCell,
  MarkdownAstTableRow,
} from './Markdown.ast';
import {getMarkdownAstLegacyCodeLanguage} from './Markdown.ast';
import {computeSegments} from './Markdown.streaming';
import {
  blockDirection,
  innerDirectionScope,
  type BlockDirectionScope,
} from './Markdown.direction';
import type {MarkdownComponents, MarkdownInlinePlugin, MarkdownSource, MarkdownSourceLines} from './Markdown.types';

/** 引用编号上下文：按渲染遇到顺序分配编号（官方 CitationContext）。 */
export interface CitationContext {
  readonly sources: Readonly<Record<string, MarkdownSource>>;
  readonly numberMap: Map<string, number>;
  nextNumber: number;
  readonly style: 'label' | 'number';
}

/** 渲染上下文（官方 renderBlock / renderInline 的一长串参数）。 */
export interface MarkdownRenderContext {
  readonly density: 'default' | 'compact';
  readonly headingLevelStart: 1 | 2 | 3 | 4 | 5 | 6;
  /** 已归一化的 contentWidth（数字 → `${n}px`），未提供为 null。 */
  readonly contentWidthValue: string | null;
  readonly contentAlign: 'start' | 'center';
  /** 根级标题 → 生成 id（官方 headingProjection；嵌套标题没有 id）。 */
  readonly headingProjection: MarkdownHeadingProjection;
  readonly plugins?: PreparedMarkdownPlugins;
  readonly inlinePlugins?: ReadonlyArray<MarkdownInlinePlugin>;
  readonly codeLanguages?: ReadonlyArray<CodeLanguage>;
  readonly taskListLabel: string;
  readonly citation: CitationContext | null;
  readonly onLinkClick:
    | ((href: string, event: MouseEvent) => void | false)
    | undefined;
  /** 内部链接使用的组件（官方 useLinkComponent；默认原生 'a'）。 */
  readonly linkComponent: Component | string;
  readonly components: Partial<MarkdownComponents> | undefined;
  readonly direction: BlockDirectionScope;
  /** 流式渲染状态（官方 `isStreaming` 的 active + boundaries；默认空）。 */
  readonly streaming: MarkdownStreamingState;
}

/** 流式渲染状态（官方 `StreamingCursor` 的只读部分，由组件按 render pass 提供）。 */
export interface MarkdownStreamingState {
  /** 是否处于流式渲染（isStreaming）。 */
  readonly active: boolean;
  /** 最近边界位置（最多 maxSpans 个，最旧在前）。 */
  readonly boundaries: ReadonlyArray<number>;
  /**
   * 流式渲染修订号：平滑文本或 `isStreaming` 每变化一次 +1。
   * 用于绕过共享 `Item` 组件的插槽刷新限制（见 renderTaskItem）。
   */
  readonly revision: number;
}

/** 单次 render pass 的可变文本游标（官方 `StreamingCursor`）。 */
interface StreamingCursor {
  /** 本次 render 已访问的文本字符数。 */
  offset: number;
  /** 最近边界位置（最旧在前）。 */
  readonly boundaries: ReadonlyArray<number>;
  /** 是否启用流式淡入。 */
  readonly active: boolean;
}

function createStreamingCursor(ctx: MarkdownRenderContext): StreamingCursor {
  return {
    offset: 0,
    boundaries: ctx.streaming.boundaries,
    active: ctx.streaming.active,
  };
}

/** 淡入 span 的内部类（官方 `streamingStyles.fadeIn`，声明在 Markdown.vue）。 */
const STREAMING_FADE_CLASS = 'astryx-markdown__streaming-fade-in';

/**
 * 把文本包上淡入 span（官方 `wrapTextWithFade` 逐字移植）。
 *
 * 整段都「旧」时原样返回字符串；部分新时拆成 `[旧文本, <span fade>新文本</span>]`；
 * 全新时整段包 span。仅在流式激活时产生 DOM（isStreaming=false 输出与静态一致）。
 */
function wrapTextWithFade(
  content: string,
  cursor: StreamingCursor,
  key: string | number,
): VNode | string {
  const startOffset = cursor.offset;
  cursor.offset += content.length;

  if (!cursor.active) {
    return content;
  }

  const segments = computeSegments(content, startOffset, cursor.boundaries, key);

  if (segments == null) {
    return content;
  }

  const nodes = segments.map(segment =>
    h(
      'span',
      {
        key: segment.key,
        ...(segment.fading ? {class: STREAMING_FADE_CLASS} : {}),
      },
      segment.text,
    ),
  );

  return h('span', {key: `wrap-${key}`}, nodes);
}

const ALIGN_MARGIN: Record<'start' | 'center', string> = {
  start: '0',
  center: 'auto',
};

// ---------------------------------------------------------------------------
// 动态样式辅助（ADR-4：镜像官方「类 + 内联变量」形态）
// ---------------------------------------------------------------------------

/** 官方 dynamicStyles.proseWidth / proseAlign：prose 块的最大宽度与对齐边距。 */
function proseStyle(
  ctx: MarkdownRenderContext,
): CSSProperties | undefined {
  const style: Record<string, string> = {};
  if (ctx.contentWidthValue != null) {
    style['--astryx-markdown-content-width'] = ctx.contentWidthValue;
  }
  if (ctx.contentAlign !== 'start') {
    style['--astryx-markdown-align-margin'] = ALIGN_MARGIN[ctx.contentAlign];
  }
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
}

/** Class that turns the inline alignment variable into margin-inline only when alignment requests it. */
function proseAlignClass(ctx: MarkdownRenderContext): string | false {
  return ctx.contentAlign !== 'start' && 'astryx-markdown__align-margin';
}

/** 官方 blockWidth：`min-width: min(<contentWidth>, 100%)`（表格外层块）。 */
function blockWidthStyle(
  ctx: MarkdownRenderContext,
): CSSProperties | undefined {
  const style: Record<string, string> = {};
  if (ctx.contentWidthValue != null) {
    style['--astryx-markdown-block-min-width'] = `min(${ctx.contentWidthValue}, 100%)`;
  }
  if (ctx.contentAlign !== 'start') {
    style['--astryx-markdown-align-margin'] = ALIGN_MARGIN[ctx.contentAlign];
  }
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
}

/** 官方 CodeBlock 的 xstyle：[blockWidth, blockAlign]。 */
function codeBlockStyle(ctx: MarkdownRenderContext): XStyle {
  const style: Record<string, string> = {};
  if (ctx.contentWidthValue != null) {
    style['--astryx-code-block-min-width'] = `min(${ctx.contentWidthValue}, 100%)`;
  }
  if (ctx.contentAlign !== 'start') {
    style['--astryx-markdown-align-margin'] = ALIGN_MARGIN[ctx.contentAlign];
  }
  return Object.keys(style).length > 0 ? style : undefined;
}

// ---------------------------------------------------------------------------
// 表格列宽算法（官方 computeTableColumnMinWidths，逐条移植）
// ---------------------------------------------------------------------------

const TABLE_COLUMN_MIN_CH = 4;
const TABLE_COLUMN_MAX_CH = 24;
const TABLE_COLUMN_TARGET_LINES = 2;
const TABLE_HEADER_ONE_LINE_MAX_CH = 20;

function countInlineTextLength(
  nodes: ReadonlyArray<MarkdownAstPhrasingContent<RuntimeExtensionNode>>,
): number {
  let length = 0;
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
      case 'inlineCode':
      case 'inlineMath':
        length += node.value.length;
        break;
      case 'strong':
      case 'emphasis':
      case 'delete':
      case 'link':
        length += countInlineTextLength(node.children);
        break;
      case 'image':
        length += node.alt.length;
        break;
      default:
        break;
    }
  }
  return length;
}

function computeTableColumnMinWidths(node: MarkdownAstTable<RuntimeExtensionNode>): number[] {
  const [header, ...rows] = node.children;
  if (header == null) return [];
  return header.children.map((cell, columnIndex) => {
    const headerLength = countInlineTextLength(cell.children);
    let maxLength = headerLength;
    for (const row of rows) {
      const rowCell = row.children[columnIndex];
      if (rowCell != null) {
        const length = countInlineTextLength(rowCell.children);
        if (length > maxLength) maxLength = length;
      }
    }
    const bodyFloor = Math.ceil(maxLength / TABLE_COLUMN_TARGET_LINES);
    const headerFloor = Math.min(
      headerLength,
      TABLE_HEADER_ONE_LINE_MAX_CH,
    );
    return Math.min(
      TABLE_COLUMN_MAX_CH,
      Math.max(TABLE_COLUMN_MIN_CH, bodyFloor, headerFloor),
    );
  });
}

// ---------------------------------------------------------------------------
// 行内渲染
// ---------------------------------------------------------------------------

function getCitationNumber(citation: CitationContext, sourceId: string): number {
  let number = citation.numberMap.get(sourceId);
  if (number == null) {
    number = citation.nextNumber++;
    citation.numberMap.set(sourceId, number);
  }
  return number;
}

type InlinePluginSegment =
  | {type: 'text'; content: string}
  | {type: 'plugin'; element: VNodeChild; matchLength: number};

/**
 * Find all plugin matches in a text string and split it into segments
 * of plain text and plugin-rendered elements.
 *
 * Algorithm mirrors `findMatches` in `useLinkify`:
 * 1. Run each plugin's regex against the text
 * 2. Check getEndIndex if provided (default: match.index + match[0].length)
 * 3. If getEndIndex returns false, skip the match
 * 4. Collect all non-overlapping matches, sorted by start (first match wins)
 * 5. Split into text/plugin segments
 */
function applyInlinePlugins(
  text: string,
  plugins: ReadonlyArray<MarkdownInlinePlugin>,
): InlinePluginSegment[] {
  interface RawMatch {
    start: number;
    end: number;
    match: RegExpMatchArray;
    plugin: MarkdownInlinePlugin;
  }

  const allMatches: RawMatch[] = [];

  for (const plugin of plugins) {
    // Reset lastIndex instead of cloning — avoids allocation per call.
    // Safe because text nodes are processed sequentially (no interleaving).
    if (!plugin.pattern.global) continue;
    plugin.pattern.lastIndex = 0;
    let m: RegExpExecArray | null;

    while ((m = plugin.pattern.exec(text)) !== null) {
      if (m[0] === '') {
        const codePoint = text.codePointAt(plugin.pattern.lastIndex);
        plugin.pattern.lastIndex += plugin.pattern.unicode && codePoint != null && codePoint > 0xffff ? 2 : 1;
      }
      let end: number;
      if (plugin.getEndIndex) {
        const result = plugin.getEndIndex(text, m);
        if (result === false) {
          continue;
        }
        end = result;
      } else {
        end = m.index + m[0].length;
      }

      allMatches.push({
        start: m.index,
        end,
        match: m,
        plugin,
      });
    }
  }

  // Sort by start position (stable sort preserves plugin order for same position)
  allMatches.sort((a, b) => a.start - b.start);

  // Remove overlapping matches (first wins)
  const resolved: RawMatch[] = [];
  let lastEnd = 0;
  for (const m of allMatches) {
    if (m.start >= lastEnd) {
      resolved.push(m);
      lastEnd = m.end;
    }
  }

  if (resolved.length === 0) {
    return [{type: 'text', content: text}];
  }

  const segments: InlinePluginSegment[] = [];
  let cursor = 0;

  for (const [i, m] of resolved.entries()) {

    // Text before this match
    if (m.start > cursor) {
      segments.push({type: 'text', content: text.slice(cursor, m.start)});
    }

    // Plugin element
    segments.push({
      type: 'plugin',
      element: m.plugin.render(m.match, `plugin-${i}`),
      matchLength: m.end - m.start,
    });

    cursor = m.end;
  }

  // Remaining text
  if (cursor < text.length) {
    segments.push({type: 'text', content: text.slice(cursor)});
  }

  return segments;
}

function renderInlineChildren(
  nodes: ReadonlyArray<MarkdownAstPhrasingContent<RuntimeExtensionNode>>,
  ctx: MarkdownRenderContext,
  cursor: StreamingCursor,
): VNodeChild[] {
  return nodes.map((node, index) => renderInline(node, index, ctx, cursor));
}

function renderInline(
  node: MarkdownAstPhrasingContent<RuntimeExtensionNode>,
  index: number,
  ctx: MarkdownRenderContext,
  cursor: StreamingCursor,
): VNodeChild {
  switch (node.type) {
    case 'text': {
      const plugins = ctx.inlinePlugins;
      if (plugins != null && plugins.length > 0) {
        const segments = applyInlinePlugins(node.value, plugins);
        if (segments.length !== 1 || segments[0]?.type !== 'text') {
          return h(Fragment, {key: index}, segments.map((segment, position) => {
            if (segment.type === 'text') {
              return wrapTextWithFade(segment.content, cursor, position);
            }
            cursor.offset += segment.matchLength;
            return h(Fragment, {key: position}, [segment.element]);
          }));
        }
      }
      return wrapTextWithFade(node.value, cursor, index);
    }
    case 'extension':
      return renderMarkdownPluginNode(ctx.plugins, node, wrapTextWithFade(
        node.source ?? markdownExtensionText(ctx.plugins, node), cursor, index,
      ), index);
    case 'strong':
      return h('strong', {key: index, class: 'astryx-markdown__strong'}, renderInlineChildren(node.children, ctx, cursor));
    case 'emphasis':
      return h('em', {key: index}, renderInlineChildren(node.children, ctx, cursor));
    case 'delete':
      return h('del', {key: index, class: 'astryx-markdown__strikethrough'}, renderInlineChildren(node.children, ctx, cursor));
    case 'inlineCode': {
      // 代码内容参与游标计数，但不在代码内部切分（官方同）。
      cursor.offset += node.value.length;
      const InlineCodeComp = ctx.components?.inlineCode;
      if (InlineCodeComp != null) {
        return h(InlineCodeComp, {key: index}, () => node.value);
      }
      return h(Code, {key: index}, () => node.value);
    }
    case 'inlineMath': {
      const MathComp = ctx.components?.math;
      if (MathComp == null) {
        return wrapTextWithFade(`$${node.value}$`, cursor, index);
      }
      cursor.offset += node.value.length;
      return h(MathComp, {key: index, value: node.value, display: 'inline'});
    }
    case 'link': {
      const href = node.url;
      const children = renderInlineChildren(node.children, ctx, cursor);
      if (href === '') {
        return h('span', {key: index}, children);
      }
      const LinkComp = ctx.components?.link;
      if (LinkComp != null) {
        return h(LinkComp, {key: index, href}, () => children);
      }
      const handleClick = ctx.onLinkClick
        ? (event: MouseEvent): void => {
            const result = ctx.onLinkClick?.(href, event);
            if (result === false) event.preventDefault();
          }
        : undefined;
      const isExternal =
        href.startsWith('https://') || href.startsWith('http://');
      const tag = isExternal ? 'a' : ctx.linkComponent;
      const attrs: Record<string, unknown> = {key: index, href, class: 'astryx-markdown__link'};
      if (handleClick != null) attrs.onClick = handleClick;
      if (isExternal) {
        attrs.target = '_blank';
        attrs.rel = 'noopener noreferrer';
      }
      return h(tag as Component, attrs, () => children);
    }
    case 'image': {
      if (node.url === '') {
        return h('span', {key: index}, `[${node.alt}]`);
      }
      const ImageComp = ctx.components?.image;
      if (ImageComp != null) {
        return h(ImageComp, {key: index, src: node.url, alt: node.alt});
      }
      return h('img', {key: index, src: node.url, alt: node.alt, class: 'astryx-markdown__image'});
    }
    case 'break':
      // 换行在渲染文本里占一个字符（官方同）。
      cursor.offset += 1;
      return h('br', {key: index});
    case 'citation': {
      // citation chip 在渲染文本里占一个字符（官方同）。
      cursor.offset += 1;
      const citation = ctx.citation;
      if (citation == null) {
        return `[${node.sourceId}]`;
      }
      const number = getCitationNumber(citation, node.sourceId);
      const source: CitationSource = citation.sources[node.sourceId] ?? {
        title: node.sourceId,
      };
      const variant = citation.style === 'number' ? 'number' : 'label';
      const CitationComp = ctx.components?.citation;
      if (CitationComp != null) {
        return h(CitationComp, {
          key: index,
          source,
          number,
          variant,
        });
      }
      return h(Citation, {key: index, source, number, variant});
    }
    default:
      return '';
  }
}

// ---------------------------------------------------------------------------
// 块级渲染
// ---------------------------------------------------------------------------

function headingTag(level: number): string {
  return `h${Math.min(Math.max(level, 1), 6)}`;
}

function renderBlocks(
  nodes: ReadonlyArray<MarkdownAstBlockContent<RuntimeExtensionNode>>,
  ctx: MarkdownRenderContext,
  listDepth: number,
  cursor: StreamingCursor,
): VNodeChild[] {
  const blockCount = nodes.length;
  return nodes.map((node, index) =>
    renderBlock(node, index, blockCount, ctx, listDepth, cursor),
  );
}

function readSourceLines(
  node: {position?: MarkdownAstBlockContent['position']},
  plugins: PreparedMarkdownPlugins | undefined,
): MarkdownSourceLines | undefined {
  if (!plugins?.sourceLines) return undefined;
  const start = node.position?.start.line;
  const end = node.position?.end.line;
  return start == null || end == null ? undefined : {start, end};
}

function sourceLineAttributes(lines: MarkdownSourceLines | undefined) {
  return lines == null ? undefined : {
    'data-source-line': String(lines.start),
    'data-source-line-end': String(lines.end),
  };
}

function renderBlock(
  node: MarkdownAstBlockContent<RuntimeExtensionNode>,
  index: number,
  blockCount: number,
  ctx: MarkdownRenderContext,
  listDepth: number,
  cursor: StreamingCursor,
): VNodeChild {
  const direction = blockDirection(node, ctx.direction);
  const isFirst = index === 0;
  const isLast = index === blockCount - 1;
  // 官方 styles.noMarginBlockStart/noMarginBlockEnd 由 JS 按块下标组合（Markdown.tsx
  // renderBlocks）：Vue 用内部修饰类承载，CSS 不用 :first-child/:last-child 结构伪类。
  const blockEdgeClass = cx(
    isFirst && 'astryx-markdown__block--first',
    isLast && 'astryx-markdown__block--last',
  );

  const sourceLines = readSourceLines(node, ctx.plugins);
  const lineStamps = sourceLineAttributes(sourceLines);
  const lineProp = sourceLines == null ? undefined : {sourceLines};

  switch (node.type) {
    case 'heading': {
      const level = Math.min(
        node.depth + ctx.headingLevelStart - 1,
        6,
      ) as 1 | 2 | 3 | 4 | 5 | 6;
      const headingId = ctx.headingProjection.ids.get(node);
      const children = renderInlineChildren(node.children, ctx, cursor);
      const HeadingComp = ctx.components?.heading;
      if (HeadingComp != null) {
        return h(HeadingComp, {key: index, level, id: headingId, ...lineProp}, () => children);
      }
      // 官方 getElementSpacing 按 **源 markdown 深度**（node.depth）而非投影后的
      // HTML 级别（level）选间距：depth <= 3 用 major，depth >= 4 用 minor。
      // headingLevelStart 只影响渲染出的 h1..h6，不影响间距档位。
      const themed = themeProps('markdown-heading', {
        density: ctx.density,
        level,
      });
      const permalinkUrl = ctx.headingProjection.permalinkUrls.get(node);
      const hasPermalink = permalinkUrl != null && headingId != null;
      const heading = h(
        headingTag(level),
        {
          key: index,
          id: headingId,
          dir: hasPermalink ? undefined : direction,
          ...themed,
          // 内部修饰类（parity 归一化时丢弃）：供 CSS 按源深度选间距。
          class: cx(
            themed.class,
            `astryx-markdown__heading-depth-${node.depth}`,
            proseAlignClass(ctx),
            blockEdgeClass,
            hasPermalink && 'astryx-markdown__heading-links-heading',
          ),
          style: hasPermalink ? undefined : proseStyle(ctx),
          ...lineStamps,
        },
        children,
      );
      return hasPermalink
        ? h(MarkdownHeadingLinks, {
            key: index,
            dir: direction,
            headingId,
            headingLabel: ctx.headingProjection.labels.get(node) ?? '',
            permalinkUrl,
            class: [
              `astryx-markdown__heading-depth-${node.depth}`,
              `astryx-markdown__heading-links-level-${level}`,
              `astryx-markdown__heading-links-density-${ctx.density}`,
            ],
            style: proseStyle(ctx),
          }, {default: () => heading})
        : heading;
    }
    case 'paragraph': {
      const children = renderInlineChildren(node.children, ctx, cursor);
      const ParagraphComp = ctx.components?.paragraph;
      if (ParagraphComp != null) {
        return h(ParagraphComp, {key: index, ...lineProp}, () => children);
      }
      // 官方 Markdown 段落渲染为 <div role="paragraph">（不是 <p>），原因见官方注释：
      // 行内内容可能包含块级节点，<p> 会重排 DOM 造成 SSR/水合不一致。
      return h(
        'div',
        {
          key: index,
          role: 'paragraph',
          ...lineStamps,
          dir: direction,
          ...themeProps('markdown-paragraph', {density: ctx.density}),
          class: cx(
            themeProps('markdown-paragraph', {density: ctx.density}).class,
            proseAlignClass(ctx),
            blockEdgeClass,
          ),
          style: proseStyle(ctx),
        },
        children,
      );
    }
    case 'code': {
      // 代码块内容参与游标计数，但不在代码内部切分（官方同）。
      cursor.offset += node.value.length;
      // 官方 Markdown.tsx code 分支（L1572-L1628）的等价物：
      // - legacyLanguage = 解析器保留的释放版语言投影（info 的首个 \w* 词）；
      // - diff 层由官方 CodeBlock.parseFenceLanguage 解析（`diff` / `diff-<lang>`）；
      // - 非 diff 围栏用 legacyLanguage（不是完整 info / 首个 token）交给 CodeBlock；
      // - diff 围栏用 fence.language 的首个 \w* 词作为基础语言。
      const legacyLanguage = getMarkdownAstLegacyCodeLanguage(node) ?? 'plaintext';
      const fence = parseFenceLanguage(node.lang ?? legacyLanguage);
      const isDiff = fence.isDiff;
      const diffLanguage = isDiff
        ? fence.language.match(/^\w*/)?.[0] || 'plaintext'
        : undefined;
      const fenceWord = diffLanguage ?? legacyLanguage;
      const language = listedLanguage(ctx.codeLanguages, fenceWord) ?? fenceWord;
      const CodeBlockComp = ctx.components?.code;
      const fallback = CodeBlockComp != null
        ? h(CodeBlockComp, {
            key: index,
            code: node.value,
            language: legacyLanguage,
            ...lineProp,
          })
        : h(
            'div',
            {
              key: index,
              ...themeProps('markdown-codeblock', {density: ctx.density}),
              ...lineStamps,
              class: cx(
                themeProps('markdown-codeblock', {density: ctx.density}).class,
                blockEdgeClass,
              ),
            },
            [
              h(
                CodeBlock,
                {
                  key: 0,
                  code: node.value,
                  language,
                  isDiff,
                  isCollapsible: true,
                  isWrapped: true,
                  className: proseAlignClass(ctx) || undefined,
                  xstyle: codeBlockStyle(ctx),
                },
              ),
            ],
          );
      const proposal = getMarkdownFenceProposal(node);
      return proposal == null
        ? fallback
        : renderMarkdownPluginNode(ctx.plugins, proposal.node, fallback, index, true);
    }
    case 'math': {
      cursor.offset += node.value.length;
      const MathComp = ctx.components?.math;
      if (MathComp == null) {
        return h('div', {key: index, role: 'paragraph'}, `$$${node.value}$$`);
      }
      return h(MathComp, {key: index, value: node.value, display: 'block', ...lineProp});
    }
    case 'blockquote': {
      const BlockquoteComp = ctx.components?.blockquote;
      const childCtx: MarkdownRenderContext = {
        ...ctx,
        direction: innerDirectionScope(node, ctx.direction) ?? ctx.direction,
      };
      const children = renderBlocks(node.children, childCtx, listDepth, cursor);
      if (BlockquoteComp != null) {
        return h(BlockquoteComp, {key: index, ...lineProp}, () => children);
      }
      return h(
        Blockquote,
        {
          key: index,
          dir: direction,
          ...themeProps('markdown-blockquote', {density: ctx.density}),
          ...lineStamps,
          class: cx(
            themeProps('markdown-blockquote', {density: ctx.density}).class,
            blockEdgeClass,
          ),
          xstyle: proseStyle(ctx),
        },
        () => children,
      );
    }
    case 'list': {
      const taskList = isTaskList(node);
      const themed = themeProps('markdown-list', {density: ctx.density});
      const wrapperProps = {
        key: index,
        ...themed,
        ...lineStamps,
        style: proseStyle(ctx),
        class: cx(
          themed.class,
          `astryx-markdown__list-depth-${listDepth % 3}`,
          blockEdgeClass,
          // 官方任务列表包在 `<ListEdgeScope edge="flush">` 里；Vue CheckboxList
          // 还未消费 List 的 edge 上下文，用内部修饰类在 Markdown 侧复刻 flush
          // （见 markdown-extra.css 里 `--_item-inset-inline: 0px` 的规则）。
          taskList && 'astryx-markdown__task-list',
        ),
      };
      if (taskList) {
        const checkedValues = node.children
          .map((item, itemIndex) => ({item, key: `task-${itemIndex}`}))
          .filter(entry => entry.item.checked)
          .map(entry => entry.key);
        return h('div', wrapperProps, [
          h(
            CheckboxList,
            {
              key: 0,
              label: ctx.taskListLabel,
              isLabelHidden: true,
              value: checkedValues,
              isReadOnly: true,
              density: 'compact',
            },
            {
              default: () =>
                node.children.map((item, itemIndex) =>
                  renderTaskItem(item, itemIndex, ctx, listDepth, cursor),
                ),
            },
          ),
        ]);
      }
      return h('div', wrapperProps, [
        h(
          List,
          {
            key: 0,
            listStyle: node.ordered ? 'decimal' : 'disc',
            density: 'compact',
            edge: 'flush',
            start: node.ordered ? node.start : undefined,
          },
          {
            default: () =>
              node.children.map((item, itemIndex) =>
                renderListItem(item, itemIndex, ctx, listDepth, cursor),
              ),
          },
        ),
      ]);
    }
    case 'table': {
      return renderTable(node, index, ctx, cursor, lineStamps, blockEdgeClass);
    }
    case 'thematicBreak': {
      const HrComp = ctx.components?.hr;
      if (HrComp != null) {
        return h(HrComp, {key: index, ...lineProp});
      }
      return h('hr', {
        key: index,
        ...themeProps('markdown-hr', {density: ctx.density}),
        ...lineStamps,
        class: cx(
          themeProps('markdown-hr', {density: ctx.density}).class,
          blockEdgeClass,
        ),
      });
    }
    case 'image': {
      const ImageComp = ctx.components?.image;
      if (node.url === '') {
        return h(
          'div',
          {
            key: index,
            ...themeProps('markdown-image', {density: ctx.density}),
            ...lineStamps,
            class: cx(
              themeProps('markdown-image', {density: ctx.density}).class,
              blockEdgeClass,
            ),
          },
          `[${node.alt}]`,
        );
      }
      if (ImageComp != null) {
        return h(ImageComp, {key: index, src: node.url, alt: node.alt, ...lineProp});
      }
      return h(
        'div',
        {
          key: index,
          ...themeProps('markdown-image', {density: ctx.density}),
            ...lineStamps,
          class: cx(
            themeProps('markdown-image', {density: ctx.density}).class,
            blockEdgeClass,
          ),
        },
        [h('img', {key: 0, src: node.url, alt: node.alt, class: 'astryx-markdown__image'})],
      );
    }
    case 'extension':
      return h('div', {
        key: index,
        class: cx(
          'astryx-markdown__extension',
          ctx.density === 'compact' && 'astryx-markdown__extension--compact',
        ),
        style: proseStyle(ctx),
      }, [renderMarkdownPluginNode(ctx.plugins, node, wrapTextWithFade(
        node.source ?? markdownExtensionText(ctx.plugins, node), cursor, index,
      ))]);
  }
}

/** 官方 list 分支的 task-list 判定：全部 item 有 checked 且都只含 paragraph。 */
function isTaskList(node: MarkdownAstList<RuntimeExtensionNode>): boolean {
  return (
    node.children.length > 0 &&
    node.children.every(
      item =>
        item.checked != null &&
        item.children.every(block => block.type === 'paragraph'),
    )
  );
}

function renderListItem(
  item: MarkdownAstListItem<RuntimeExtensionNode>,
  index: number,
  ctx: MarkdownRenderContext,
  listDepth: number,
  cursor: StreamingCursor,
): VNode {
  const firstChild = item.children[0];
  const isInline =
    item.children.length === 1 && firstChild?.type === 'paragraph';
  const itemCtx: MarkdownRenderContext = {
    ...ctx,
    direction: innerDirectionScope(item, ctx.direction) ?? ctx.direction,
  };
  const label = isInline
    ? renderInlineChildren(firstChild.children, itemCtx, cursor)
    : renderBlocks(item.children, itemCtx, listDepth + 1, cursor);
  return h(ListItem, {
    key: index,
    dir: blockDirection(item, ctx.direction),
    ...sourceLineAttributes(readSourceLines(item, ctx.plugins)),
    // 官方 Item 的 `label` 是 ReactNode；这里以 prop 传 VNode 数组，与 `#label`
    // 插槽产出完全相同的 DOM（Item.content() 用 pushContent 展开数组）。走 prop
    // 而不是插槽是流式正确性要求：共享 Item 的内部渲染子组件只在**响应式 prop**
    // 变化时重渲染（Vue 插槽变化不会触发它），插槽标签在流式更新时会停留旧内容。
    label: label as unknown as VNode,
  });
}

function renderTaskItem(
  item: MarkdownAstListItem<RuntimeExtensionNode>,
  index: number,
  ctx: MarkdownRenderContext,
  listDepth: number,
  cursor: StreamingCursor,
): VNode {
  const firstChild = item.children[0];
  const isInline =
    item.children.length === 1 && firstChild?.type === 'paragraph';
  const itemCtx: MarkdownRenderContext = {
    ...ctx,
    direction: innerDirectionScope(item, ctx.direction) ?? ctx.direction,
  };
  const label = isInline
    ? renderInlineChildren(firstChild.children, itemCtx, cursor)
    : renderBlocks(item.children, itemCtx, listDepth + 1, cursor);
  // 任务列表的富标签只能走 `#label` 插槽（CheckboxListItem 的 `label` prop 只收
  // 字符串，官方富标签也是插槽/aria-labelledby 形态）。共享 `Item` 的内部渲染子
  // 组件不会因插槽变化重渲染，所以流式期间交替传一个**视觉无效**的 `align`
  // 值（'center'/'start' 都不参与 CSS 布局，只有 'first-line' 影响样式）来驱动它
  // 重渲染；`isStreaming` 停止时 align 回到默认值，最后一次刷新输出静态 DOM。
  const streamingAlign =
    ctx.streaming.active
      ? ctx.streaming.revision % 2 === 0
        ? ('center' as const)
        : ('start' as const)
      : undefined;
  return h(
    CheckboxListItem,
    {
      key: index,
      value: `task-${index}`,
      dir: blockDirection(item, ctx.direction),
      ...sourceLineAttributes(readSourceLines(item, ctx.plugins)),
      align: streamingAlign,
    },
    {default: () => label},
  );
}

function renderTable(
  node: MarkdownAstTable<RuntimeExtensionNode>,
  index: number,
  ctx: MarkdownRenderContext,
  cursor: StreamingCursor,
  lineStamps?: Record<string, string>,
  blockEdgeClass?: string,
): VNode {
  const colMinWidths = computeTableColumnMinWidths(node);
  const [header, ...rows] = node.children;
  const headerRow: MarkdownAstTableRow<RuntimeExtensionNode> = header ?? {
    type: 'tableRow',
    children: [],
  };
  const headerCells = headerRow.children;
  const tableAlignments = node.align;

  const cellClass = (
    align: MarkdownAstTableAlignment | undefined,
    againstTable: boolean,
  ): string | undefined => {
    const classes: string[] = [];
    if (align === 'center') classes.push('astryx-markdown-table__align-center');
    if (align === 'right') {
      classes.push(
        againstTable
          ? 'astryx-markdown-table__align-start'
          : 'astryx-markdown-table__align-end',
      );
    }
    if (align === 'left' && againstTable) {
      classes.push('astryx-markdown-table__align-end');
    }
    if (againstTable) classes.push('astryx-markdown-table__rule-on-table-end');
    return classes.length > 0 ? classes.join(' ') : undefined;
  };

  // 与表格方向相反的单元格（官方 readsAgainstTable）：列分隔线画在表格的
  // inline-end 侧，显式对齐也在表格方向下解析。
  const readsAgainstTable = (
    cell: MarkdownAstTableCell<RuntimeExtensionNode>,
  ): boolean => {
    const cellDirection = blockDirection(cell, ctx.direction);
    return (
      cellDirection != null &&
      cellDirection !== ctx.direction.around
    );
  };

  const renderHeaderCell = (
    cell: MarkdownAstTableCell<RuntimeExtensionNode>,
    columnIndex: number,
  ): VNode =>
    h(
      TableHeaderCell,
      {
        key: columnIndex,
        dir: blockDirection(cell, ctx.direction),
        class: cellClass(tableAlignments[columnIndex], readsAgainstTable(cell)),
        xstyle: {
          '--astryx-markdown-table-min-width': `${colMinWidths[columnIndex] ?? TABLE_COLUMN_MIN_CH}ch`,
        } as CSSProperties,
      },
      () => renderInlineChildren(cell.children, ctx, cursor),
    );

  const renderBodyCell = (
    cell: MarkdownAstTableCell<RuntimeExtensionNode>,
    columnIndex: number,
  ): VNode =>
    h(
      TableCell,
      {
        key: columnIndex,
        dir: blockDirection(cell, ctx.direction),
        class: cellClass(tableAlignments[columnIndex], readsAgainstTable(cell)),
      },
      () => renderInlineChildren(cell.children, ctx, cursor),
    );

  const renderRow = (row: MarkdownAstTableRow<RuntimeExtensionNode>, rowIndex: number, isHeader: boolean): VNode =>
    h(TableRow, {key: rowIndex}, () =>
      row.children.map((cell, columnIndex) =>
        isHeader
          ? renderHeaderCell(cell, columnIndex)
          : renderBodyCell(cell, columnIndex),
      ),
    );

  return h(
    'div',
    {
      key: index,
      ...themeProps('markdown-table', {density: ctx.density}),
      ...lineStamps,
      class: cx(
        themeProps('markdown-table', {density: ctx.density}).class,
        blockEdgeClass,
      ),
      style: blockWidthStyle(ctx),
    },
    [
      h(
        Table,
        {key: 0, dividers: 'grid', textOverflow: 'wrap'},
        {
          default: () => [
            h(TableHeader, {key: 'head'}, () => [renderRow(headerRow, 0, true)]),
            h(TableBody, {key: 'body'}, () =>
              rows.map((row, rowIndex) => renderRow(row, rowIndex, false)),
            ),
          ],
        },
      ),
    ],
  );
}

// ---------------------------------------------------------------------------
// 对外渲染入口
// ---------------------------------------------------------------------------

/** 渲染块级文档（根元素的 children）。 */
export function renderMarkdownBlocks(
  blocks: ReadonlyArray<MarkdownAstBlockContent<RuntimeExtensionNode>>,
  ctx: MarkdownRenderContext,
): VNodeChild[] {
  return renderBlocks(blocks, ctx, 0, createStreamingCursor(ctx));
}

/** 渲染行内文档（display="inline" 根元素的 children）。 */
export function renderMarkdownInline(
  nodes: ReadonlyArray<MarkdownAstPhrasingContent<RuntimeExtensionNode>>,
  ctx: MarkdownRenderContext,
): VNodeChild[] {
  return renderInlineChildren(nodes, ctx, createStreamingCursor(ctx));
}

