<template>
  <!-- 行内模式：官方根元素是 <span>（styles.inlineRoot），无 role。 -->
  <span v-if="display === 'inline'" :ref="setRootEl" v-bind="rootAttrs">
    <MarkdownInlineNodes :nodes="inlineNodes" :ctx="renderContext" />
  </span>
  <!-- 块级模式：官方根元素是 <div role="document">。role 由组件固定（调用方不可覆盖）。 -->
  <div v-else :ref="setRootEl" v-bind="rootAttrs" role="document">
    <MarkdownBlockNodes :nodes="blockNodes" :ctx="renderContext" />
  </div>
</template>

<script setup lang="ts" generic="const Plugins extends ReadonlyArray<MarkdownPluginEntry> = readonly []">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Markdown/Markdown.tsx（2666 行）。

/**
 * @file Markdown.vue
 * @input props：children / display / density / headingLevelStart / isStreaming /
 *   onLinkClick / sources / citationStyle / contentWidth / contentAlign /
 *   components / plugins / inlinePlugins / autolink / codeLanguages / xstyle /
 *   className / style；默认插槽（文本）可替代 children
 * @output 根元素：block → `<div role="document" class="astryx-markdown" data-density>`；
 *   inline → `<span class="astryx-markdown" data-density>`；内部块/行内 DOM 与官方逐步对齐
 * @position Markdown 组件入口；解析见 Markdown.parser.ts，渲染见 Markdown.render.ts。
 *
 * 安全：链接/图片目的地只来自 parser 的 URL 白名单（官方同一策略，见 Markdown.url.ts）；
 * 本组件**不输出 v-html**，所有内容以 VNode 文本/元素渲染，因此不存在「先 v-html 后清洗」
 * 的注入面。自定义渲染器由调用方拥有输出（与官方契约一致）。
 *
 * 流式（isStreaming）已接线：平滑文本（composables/useStreamingText）→
 * trimStreamingArtifacts → 增量解析（parser 的 settled 前缀缓存）→ 文本节点按
 * computeSegments 包 `<span>` 并加官方 fadeIn 动画类；SSR 首帧与官方一致返回空文档。
 *
 */

import {
  computed,
  defineComponent,
  h,
  onUpdated,
  shallowRef,
  useAttrs,
  useSlots,
  watch,
  type CSSProperties,
  type PropType,
  type VNode,
} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {devPropError} from '../../composables/devWarning';
import {useStreamingText} from '../../composables/useStreamingText';
import {useTheme} from '../../theme';
import {useLinkComponent} from '../Link';
import {registerEnglishFallback, useComponentTranslator, useDirection} from '../../i18n';
import markdownEnglish from '../../i18n/generated-english/Markdown/Markdown.generated';
import {sameCodeLanguageList, type CodeLanguage} from '../CodeBlock/grammar';
import {projectMarkdownHeadings} from './Markdown.headingProjection';
import {
  applyMarkdownTransforms, prepareMarkdownPlugins, reportMarkdownPluginFailure,
  type MarkdownPluginEntry,
} from './Markdown.pluginProtocol';
import type {
  MarkdownAstBlockContent,
  MarkdownAstPhrasingContent,
  MarkdownAstRoot,
} from './Markdown.ast';
import {
  createIncrementalState,
  parseInlineAstRuntime,
  parseMarkdownAstInternal,
  parseMarkdownAstIncremental,
  trimStreamingArtifacts,
  type RuntimeExtensionNode,
} from './Markdown.parser';
import {
  computeBoundaries,
  computeMaxSpans,
  countBlockTextLength,
  countInlineTextLength,
} from './Markdown.streaming';
import type {BlockDirectionScope} from './Markdown.direction';
import {
  renderMarkdownBlocks,
  renderMarkdownInline,
  type MarkdownRenderContext,
} from './Markdown.render';
import type {MarkdownProps} from './Markdown.types';

registerEnglishFallback(markdownEnglish);

defineOptions({name: 'AstryxMarkdown', inheritAttrs: false});

const props = withDefaults(defineProps<MarkdownProps<Plugins>>(), {
  children: undefined,
  display: 'block',
  density: 'default',
  headingLevelStart: 1,
  isStreaming: false,
  onLinkClick: undefined,
  sources: undefined,
  citationStyle: 'label',
  contentWidth: 680,
  contentAlign: 'start',
  components: undefined,
  plugins: undefined,
  inlinePlugins: undefined,
  autolink: undefined,
  codeLanguages: undefined,
  xstyle: undefined,
  className: undefined,
  style: undefined,
});

// ---------------------------------------------------------------------------
// 根元素属性（官方：{...props} → id/role/data-testid → mergeProps(themeProps, stylex, className, style)）
// ---------------------------------------------------------------------------
const attrs = useAttrs();
const slots = useSlots();
const rootEl = shallowRef<HTMLElement | null>(null);
function setRootEl(el: unknown): void {
  rootEl.value = el instanceof HTMLElement ? el : null;
}
defineExpose({el: rootEl});

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

const rootAttrs = computed<Record<string, unknown>>(() => {
  const themed = themeProps('markdown', {density: props.density});
  const {class: themedClass, ...themeData} = themed;
  const out: Record<string, unknown> = {};
  Object.assign(out, restAttrs.value);
  Object.assign(out, themeData);
  out.class = cx(themedClass, props.className, callerClass.value);
  const style = toStyle(
    props.xstyle,
    props.style as XStyle,
    callerStyle.value,
  );
  if (style !== undefined) out.style = style;
  return out;
});

// ---------------------------------------------------------------------------
// 源文本：children prop 优先，其次默认插槽（文本）
// ---------------------------------------------------------------------------
function flattenSlotText(node: unknown): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flattenSlotText).join('');
  if (typeof node === 'object') {
    const vnode = node as VNode;
    if (Array.isArray(vnode.children)) {
      return flattenSlotText(vnode.children);
    }
    if (typeof vnode.children === 'string') return vnode.children;
  }
  return '';
}

const source = computed<string>(() => {
  // 官方 Markdown.tsx（非生产构建）：`children` 必填，缺失即 throw devPropError。
  // Vue 版默认插槽可替代 children prop（文档化的 Vue 适配），两者皆空才报错。
  if (
    import.meta.env.DEV &&
    props.children == null &&
    slots.default == null
  ) {
    throw devPropError(
      'Markdown',
      'children',
      "is required: the Markdown source as a string, for example <Markdown>{'# Title'}</Markdown>.",
    );
  }
  if (props.children != null) return String(props.children);
  const slot = slots.default;
  if (slot == null) return '';
  return flattenSlotText(slot());
});

const sourceIds = computed<ReadonlySet<string> | undefined>(() =>
  props.sources != null ? new Set(Object.keys(props.sources)) : undefined,
);

// ---------------------------------------------------------------------------
// 流式：平滑文本 + 增量解析（官方 useStreamingText + parsedBlocks 缓存链）
// ---------------------------------------------------------------------------
// 官方 `useStreamingText(children, isStreaming)`：把成块到达的文本平滑成逐字揭示；
// 非流式时原样返回（computed 无副作用、SSR 安全）。
const smoothedText = useStreamingText(
  () => source.value,
  () => props.isStreaming,
);

// 流式修订号：平滑文本 / isStreaming 每次变化 +1。渲染层用它驱动共享 `Item`
// 组件在插槽内容变化时刷新（任务列表富标签，见 renderTaskItem 注释）。
let streamingRevision = 0;
watch(
  [smoothedText, () => props.isStreaming],
  () => {
    streamingRevision += 1;
  },
  {flush: 'sync'},
);

const preparedPlugins = computed(() => {
  if (props.plugins == null) return undefined;
  try {
    return prepareMarkdownPlugins(props.plugins);
  } catch (error) {
    reportMarkdownPluginFailure('configuration', 'transform', error);
    return undefined;
  }
});
let syntaxIdentity: string | undefined;
const syntaxPlugins = computed<ReadonlyArray<MarkdownPluginEntry> | undefined>(previous => {
  const prepared = preparedPlugins.value;
  const identity = prepared?.syntaxIdentity;
  if (identity === syntaxIdentity) return previous;
  syntaxIdentity = identity;
  return identity ? prepared?.syntaxEntries : undefined;
});
const parserOptions = computed(() => ({
  sourceIds: sourceIds.value,
  autolink: props.autolink,
  math: props.components?.math != null,
  plugins: syntaxPlugins.value,
  isFinal: !props.isStreaming,
}));
const renderSource = computed(() =>
  props.isStreaming
    ? trimStreamingArtifacts(smoothedText.value, parserOptions.value)
    : source.value,
);

let incrementalState = createIncrementalState<boolean>();
const blockNodes = computed<ReadonlyArray<MarkdownAstBlockContent<RuntimeExtensionNode>>>(() => {
  if (props.display === 'inline') return [];
  const input = renderSource.value;
  const options = parserOptions.value;
  let root: MarkdownAstRoot<RuntimeExtensionNode>;
  if (!props.isStreaming) {
    root = parseMarkdownAstInternal(input, options, true);
  } else if (smoothedText.value === '') {
    incrementalState = createIncrementalState<boolean>();
    root = {type: 'root', children: []};
  } else {
    root = parseMarkdownAstIncremental(input, incrementalState, options);
  }
  return applyMarkdownTransforms(
    root, preparedPlugins.value, input, !props.isStreaming, 'block',
  ).children;
});
const inlineNodes = computed<ReadonlyArray<MarkdownAstPhrasingContent<RuntimeExtensionNode>>>(() => {
  if (props.display !== 'inline') return [];
  const input = renderSource.value;
  const nodes = parseInlineAstRuntime(input, parserOptions.value);
  const transformed = applyMarkdownTransforms(
    {type: 'root', children: [{type: 'paragraph', children: nodes}]},
    preparedPlugins.value, input, !props.isStreaming, 'inline',
  );
  const paragraph = transformed.children[0];
  return paragraph?.type === 'paragraph' ? paragraph.children : nodes;
});
const headingProjection = computed(() =>
  projectMarkdownHeadings({type: 'root', children: blockNodes.value}, preparedPlugins.value),
);
const codeLanguages = computed<ReadonlyArray<CodeLanguage> | undefined>(previous =>
  sameCodeLanguageList(previous, props.codeLanguages) ? previous : props.codeLanguages,
);

// ---------------------------------------------------------------------------
// 流式淡入边界（官方 Markdown.tsx 的 maxSpans / boundaries）
// ---------------------------------------------------------------------------
const themeTokens = useTheme();

/** 同时存活（仍在淡入）的 span 上限：`ceil(--duration-fast-max / tick)`，封顶 12。 */
const maxSpans = computed<number>(() =>
  computeMaxSpans(
    themeTokens.token('--duration-fast-max'),
    themeTokens.token('--duration-fast-min'),
  ),
);

// 官方：边界位置按「上一次 render 的**已渲染文本**长度」推进（渲染游标坐标）。
// 上一次 render 的长度在组件更新后记录，等价官方 render 末尾写 prevBlocksRef。
let prevRenderedTextLength = 0;
let boundaryRing: number[] = [];
const boundaries = computed<ReadonlyArray<number>>(() => {
  if (!props.isStreaming) return [];
  // 官方 boundaries useMemo 的依赖：平滑文本长度（每次增长重新计算）。
  void smoothedText.value.length;
  const next = computeBoundaries(
    boundaryRing,
    prevRenderedTextLength,
    maxSpans.value,
  );
  boundaryRing = next;
  return next;
});
onUpdated(() => {
  prevRenderedTextLength =
    props.display === 'inline'
      ? countInlineTextLength(inlineNodes.value)
      : countBlockTextLength(blockNodes.value);
});

// ---------------------------------------------------------------------------
// 链接组件（官方 useLinkComponent：as → LinkProvider → 原生 <a>）
// ---------------------------------------------------------------------------
const linkComponent = useLinkComponent();
// 官方 Markdown.tsx: `const direction = useDirection();`（Provider 环境方向），
// 根作用域的 around 与 provider 同向；嵌套块（blockquote / list item 等）的
// around 由 innerDirectionScope 按块自身文本方向收缩。
const providerDirection = useDirection();
const direction = computed<BlockDirectionScope>(() => ({
  provider: providerDirection.value,
  around: providerDirection.value,
}));

const t = useComponentTranslator();

// ---------------------------------------------------------------------------
// 渲染上下文
// ---------------------------------------------------------------------------
const contentWidthValue = computed<string | null>(() => {
  const width = props.contentWidth;
  if (!width) return null;
  return typeof width === 'number' ? `${width}px` : width;
});

const renderContext = computed<MarkdownRenderContext>(() => {
  const citation =
    props.sources != null
      ? {
          sources: props.sources,
          numberMap: new Map<string, number>(),
          nextNumber: 1,
          style: props.citationStyle,
        }
      : null;
  return {
    density: props.density,
    headingLevelStart: props.headingLevelStart,
    contentWidthValue: contentWidthValue.value,
    contentAlign: props.contentAlign,
    headingProjection: headingProjection.value,
    plugins: preparedPlugins.value,
    inlinePlugins: props.inlinePlugins,
    codeLanguages: codeLanguages.value,
    taskListLabel: t('@astryx.markdown.taskList'),
    citation,
    onLinkClick: props.onLinkClick,
    linkComponent: linkComponent.value,
    components: props.components,
    direction: direction.value,
    // 官方 render pass 的 StreamingCursor 只读部分：active + boundaries（+ 修订号）。
    streaming: {
      active: props.isStreaming,
      boundaries: boundaries.value,
      revision: streamingRevision,
    },
  };
});

// ---------------------------------------------------------------------------
// 渲染节点容器（递归由 Markdown.render.ts 的纯函数完成）
// ---------------------------------------------------------------------------
const MarkdownBlockNodes = defineComponent({
  name: 'AstryxMarkdownBlockNodes',
  props: {
    nodes: {
      type: Array as PropType<ReadonlyArray<MarkdownAstBlockContent<RuntimeExtensionNode>>>,
      required: true,
    },
    ctx: {
      type: Object as PropType<MarkdownRenderContext>,
      required: true,
    },
  },
  setup(nodeProps) {
    return () => renderMarkdownBlocks(nodeProps.nodes, nodeProps.ctx);
  },
});

const MarkdownInlineNodes = defineComponent({
  name: 'AstryxMarkdownInlineNodes',
  props: {
    nodes: {
      type: Array as PropType<ReadonlyArray<MarkdownAstPhrasingContent<RuntimeExtensionNode>>>,
      required: true,
    },
    ctx: {
      type: Object as PropType<MarkdownRenderContext>,
      required: true,
    },
  },
  setup(nodeProps) {
    return () => renderMarkdownInline(nodeProps.nodes, nodeProps.ctx);
  },
});

</script>

<style>
@layer astryx-base {
  /* ---------------------------------------------------------------------
   * 根元素（官方 styles.root / styles.inlineRoot）
   * ------------------------------------------------------------------- */
  .astryx-markdown {
    font-family: var(--font-family-body);
    color: var(--color-text-primary);
    line-height: var(--text-body-leading);
    font-size: var(--text-body-size);
    width: 100%;
    max-width: 100%;
    min-width: 0;
    overflow-wrap: break-word;
  }

  /* display="inline"：<span class="astryx-markdown">（官方 styles.inlineRoot） */
  span.astryx-markdown {
    display: inline;
    width: auto;
    max-width: none;
    font-family: inherit;
    color: inherit;
    line-height: inherit;
    font-size: inherit;
  }

  /* ---------------------------------------------------------------------
   * 标题（官方 styles.headingBase + h1..h6）
   * ------------------------------------------------------------------- */
  .astryx-markdown-heading {
    font-family: var(--font-family-heading);
    color: var(--color-text-primary);
    max-width: var(--astryx-markdown-content-width, none);
    /* 官方 spacingHeadingMajorDefault（源 depth <= 3） */
    margin-top: var(--spacing-6);
    margin-bottom: var(--spacing-3);
  }
  /* 官方 getElementSpacing 按源 markdown 深度选档（depth >= 4 = minor），
   * 与投影后的 HTML 级别无关（headingLevelStart 可把 ## 投到 h4）。 */
  .astryx-markdown-heading:where(.astryx-markdown__heading-depth-4),
  .astryx-markdown-heading:where(.astryx-markdown__heading-depth-5),
  .astryx-markdown-heading:where(.astryx-markdown__heading-depth-6) {
    /* 官方 spacingHeadingMinorDefault */
    margin-top: var(--spacing-4);
    margin-bottom: var(--spacing-2);
  }
  .astryx-markdown-heading:where([data-density='compact']) {
    /* 官方 spacingHeadingMajorCompact（源 depth <= 3） */
    margin-top: var(--spacing-4);
    margin-bottom: var(--spacing-2);
  }
  .astryx-markdown-heading:where([data-density='compact'].astryx-markdown__heading-depth-4),
  .astryx-markdown-heading:where([data-density='compact'].astryx-markdown__heading-depth-5),
  .astryx-markdown-heading:where([data-density='compact'].astryx-markdown__heading-depth-6) {
    /* 官方 spacingHeadingMinorCompact */
    margin-top: var(--spacing-3);
    margin-bottom: var(--spacing-1);
  }

  .astryx-markdown-heading:where([data-level='1']) {
    font-size: var(--text-heading-1-size);
    font-weight: var(--text-heading-1-weight);
    line-height: var(--text-heading-1-leading);
  }
  .astryx-markdown-heading:where([data-level='2']) {
    font-size: var(--text-heading-2-size);
    font-weight: var(--text-heading-2-weight);
    line-height: var(--text-heading-2-leading);
  }
  .astryx-markdown-heading:where([data-level='3']) {
    font-size: var(--text-heading-3-size);
    font-weight: var(--text-heading-3-weight);
    line-height: var(--text-heading-3-leading);
  }
  .astryx-markdown-heading:where([data-level='4']) {
    font-size: var(--text-heading-4-size);
    font-weight: var(--text-heading-4-weight);
    line-height: var(--text-heading-4-leading);
  }
  .astryx-markdown-heading:where([data-level='5']) {
    font-size: var(--text-heading-5-size);
    font-weight: var(--text-heading-5-weight);
    line-height: var(--text-heading-5-leading);
  }
  .astryx-markdown-heading:where([data-level='6']) {
    font-size: var(--text-heading-6-size);
    font-weight: var(--text-heading-6-weight);
    line-height: var(--text-heading-6-leading);
  }

  /* ---------------------------------------------------------------------
   * 段落（官方 Markdown 用 <div role="paragraph"> + spacingParagraph*）
   * ------------------------------------------------------------------- */
  .astryx-markdown-paragraph {
    max-width: var(--astryx-markdown-content-width, none);
    /* 官方 spacingParagraphDefault */
    margin-top: var(--spacing-3);
    margin-bottom: var(--spacing-3);
  }
  .astryx-markdown-paragraph:where([data-density='compact']) {
    /* 官方 spacingParagraphCompact */
    margin-top: var(--spacing-1);
    margin-bottom: var(--spacing-1);
  }

  /* ---------------------------------------------------------------------
   * 块级容器：代码块 / 引用 / 列表 / 表格 / 分隔线 / 图片
   * ------------------------------------------------------------------- */
  .astryx-markdown-codeblock {
    max-width: 100%;
    /* 官方 spacingCodeblockDefault */
    margin-top: var(--spacing-4);
    margin-bottom: var(--spacing-4);
  }
  .astryx-markdown-codeblock:where([data-density='compact']) {
    margin-top: var(--spacing-2);
    margin-bottom: var(--spacing-2);
  }
  .astryx-markdown .astryx-markdown-blockquote {
    max-width: var(--astryx-markdown-content-width, none);
    margin-inline: var(--astryx-markdown-align-margin, 0);
    /* 官方 spacingBlockquoteDefault（覆盖 Blockquote 自身 margin:0） */
    margin-top: var(--spacing-4);
    margin-bottom: var(--spacing-4);
  }
  .astryx-markdown .astryx-markdown-blockquote:where([data-density='compact']) {
    margin-top: var(--spacing-2);
    margin-bottom: var(--spacing-2);
  }

  .astryx-markdown-list {
    max-width: var(--astryx-markdown-content-width, none);
    margin-inline: var(--astryx-markdown-align-margin, 0);
    /* 官方 spacingListDefault */
    margin-top: var(--spacing-3);
    margin-bottom: var(--spacing-3);
  }
  .astryx-markdown-list:where([data-density='compact']) {
    margin-top: var(--spacing-1);
    margin-bottom: var(--spacing-1);
  }

  .astryx-markdown-table {
    /* 官方 styles.tableWrapper：容器内边距变量归零，避免 Table 的容器补偿 */
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
    max-width: 100%;
    min-width: var(--astryx-markdown-block-min-width, auto);
    margin-inline: var(--astryx-markdown-align-margin, 0);
    /* 官方 spacingTableDefault */
    margin-top: var(--spacing-4);
    margin-bottom: var(--spacing-4);
  }
  .astryx-markdown-table:where([data-density='compact']) {
    margin-top: var(--spacing-2);
    margin-bottom: var(--spacing-2);
  }

  /* 官方 markdownTableCellStyles.tableOuterEdge（静态 StyleX 类 → 此处规则） */
  .astryx-markdown-table .astryx-table {
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border);
  }
  /* 官方 markdownTableCellStyles.cell
   * 官方由 StyleX 的 `:not(#\#)` 提权产物保证「Markdown 单元格 xstyle」压过
   * Table 的密度 / 溢出规则；Vue 侧 Table 的 `.astryx-table-cell[data-density]`
   * 等选择器（0,2,0 ~ 0,3,0）在样式表里更靠后，必须用更高特异性（4 类）复刻
   * 同样的层叠结果（content-box / padding 8 / overflow visible）。 */
  .astryx-markdown-table .astryx-table-scroll-wrapper .astryx-table .astryx-table-cell {
    box-sizing: content-box;
    overflow: visible;
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-2);
  }
  /* 官方 markdownTableCellStyles.headerCell + dynamicStyles.cellMinWidth */
  .astryx-markdown-table .astryx-table-scroll-wrapper .astryx-table .astryx-table-header-cell {
    box-sizing: content-box;
    overflow: visible;
    overflow-wrap: break-word;
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-2);
    text-overflow: clip;
    white-space: normal;
    min-width: var(--astryx-markdown-table-min-width);
  }
  /* 官方 markdownTableCellStyles.code：表格单元格内的行内代码保持整词 */
  .astryx-markdown-table .astryx-code {
    word-break: normal;
  }
  /* 官方 markdownTableCellStyles.ruleOnTableEnd：与表格方向相反的单元格，
   * 列分隔线改画在表格的 inline-end 侧（RTL 表格）。 */
  .astryx-markdown-table__rule-on-table-end {
    border-inline-end-width: 0;
    border-inline-start-width: var(--border-width);
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border);
  }
  .astryx-markdown-table__rule-on-table-end:last-child {
    border-inline-start-width: 0;
  }
  /* 官方 cellAlignStyles（textAlign: start / center / end）。
   * 需压过 Table 表头基样式 `.astryx-table-header-cell[data-density]`
   * （text-align: start，0,2,0）→ 用 3 类选择器提权。 */
  .astryx-markdown-table .astryx-table-scroll-wrapper .astryx-markdown-table__align-start {
    text-align: start;
  }
  .astryx-markdown-table .astryx-table-scroll-wrapper .astryx-markdown-table__align-center {
    text-align: center;
  }
  .astryx-markdown-table .astryx-table-scroll-wrapper .astryx-markdown-table__align-end {
    text-align: end;
  }

  .astryx-markdown-hr {
    /* 官方 styles.hr */
    border-width: 0;
    border-top-width: var(--border-width);
    border-top-style: solid;
    border-top-color: var(--color-border);
    /* 官方 spacingHrDefault */
    margin-top: var(--spacing-6);
    margin-bottom: var(--spacing-6);
  }
  .astryx-markdown-hr:where([data-density='compact']) {
    margin-top: var(--spacing-3);
    margin-bottom: var(--spacing-3);
  }

  .astryx-markdown-image {
    /* 官方 spacingImageDefault */
    margin-top: var(--spacing-3);
    margin-bottom: var(--spacing-3);
  }
  .astryx-markdown-image:where([data-density='compact']) {
    margin-top: var(--spacing-2);
    margin-bottom: var(--spacing-2);
  }

  /* 官方 dynamicStyles.proseAlign/blockAlign：仅在 contentAlign 非 start 时
     元素携带此内部类；变量本身内联写入。 */
  .astryx-markdown__align-margin {
    margin-inline: var(--astryx-markdown-align-margin);
  }

  /* ---------------------------------------------------------------------
   * 首/末块外边距归零（官方 styles.noMarginBlockStart / noMarginBlockEnd，
   * Markdown.tsx renderBlocks 按块下标用 JS 组合样式 —— 不是 :first-child
   * 结构伪类）。Vue 等价物：渲染层按块下标加内部修饰类
   * `astryx-markdown__block--first` / `--last`（Markdown.render.ts），本条
   * 规则双类特异度压过上面的 spacing 规则，效果与官方原子替换一致：
   * 首块 margin-top、末块 margin-bottom 归 0，其余块保持间距。
   * ------------------------------------------------------------------- */
  .astryx-markdown-heading.astryx-markdown__block--first,
  .astryx-markdown-paragraph.astryx-markdown__block--first,
  .astryx-markdown-list.astryx-markdown__block--first,
  .astryx-markdown-codeblock.astryx-markdown__block--first,
  .astryx-markdown-table.astryx-markdown__block--first,
  .astryx-markdown-image.astryx-markdown__block--first,
  .astryx-markdown-hr.astryx-markdown__block--first,
  .astryx-markdown-blockquote.astryx-markdown__block--first {
    margin-top: 0;
  }
  .astryx-markdown-heading.astryx-markdown__block--last,
  .astryx-markdown-paragraph.astryx-markdown__block--last,
  .astryx-markdown-list.astryx-markdown__block--last,
  .astryx-markdown-codeblock.astryx-markdown__block--last,
  .astryx-markdown-table.astryx-markdown__block--last,
  .astryx-markdown-image.astryx-markdown__block--last,
  .astryx-markdown-hr.astryx-markdown__block--last,
  .astryx-markdown-blockquote.astryx-markdown__block--last {
    margin-bottom: 0;
  }

  /* ---------------------------------------------------------------------
   * 行内内容（官方 styles.bold / strikethrough / link / image）
   * ------------------------------------------------------------------- */
  .astryx-markdown__strong {
    font-weight: var(--font-weight-semibold);
  }
  .astryx-markdown__strikethrough {
    color: var(--color-text-secondary);
  }
  .astryx-markdown__link {
    color: var(--color-text-accent);
    text-decoration: underline;
  }
  .astryx-markdown__image {
    max-width: 100%;
    border-radius: var(--radius-element);
  }

  /* ---------------------------------------------------------------------
   * 流式淡入（官方 `streamingStyles.fadeIn`，isStreaming 已在 Markdown.render.ts
   * 接线：新增文本片段包 `<span class="astryx-markdown__streaming-fade-in">`）。
   * 声明逐条照抄官方 stylex.create（默认 `--duration-medium`；reduced motion 用
   * `0s` 让 `@starting-style` 的 opacity 跳变不参与动画；`@starting-style` 置 0）。
   * ------------------------------------------------------------------- */
  .astryx-markdown__streaming-fade-in {
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-markdown__streaming-fade-in {
      transition-duration: 0s;
    }
  }
  @starting-style {
    .astryx-markdown__streaming-fade-in {
      opacity: 0;
    }
  }

  /* HeadingLinksRenderer layout and controls. */
  .astryx-markdown__heading-links-row {
    display: flex;
    align-items: last baseline;
    min-width: 0;
    max-width: 100%;
    overflow: visible;
    isolation: isolate;
  }
  .astryx-markdown__heading-links-heading {
    flex: 0 1 auto;
    min-width: 0;
    margin-block: 0;
  }
  .astryx-markdown__heading-links-control-slot {
    position: relative;
    display: inline-block;
    flex-shrink: 0;
    z-index: 1;
    width: var(--size-element-sm);
    margin-inline-start: var(--spacing-1-5);
    color: var(--color-text-secondary);
    font-family: inherit;
    font-size: inherit;
    font-weight: inherit;
    line-height: inherit;
  }
  @media (any-pointer: coarse) {
    .astryx-markdown__heading-links-control-slot {
      width: 24px;
    }
  }
  .astryx-markdown__heading-links-baseline-probe {
    visibility: hidden;
  }
  .astryx-markdown__heading-links-copy-button {
    position: absolute;
    top: 50%;
    width: var(--size-element-sm);
    height: var(--size-element-sm);
    padding-block: 0;
    padding-inline: 0;
    color: inherit;
    font-family: inherit;
    font-size: inherit;
    font-weight: inherit;
    line-height: inherit;
  }
  @media (any-pointer: coarse) {
    .astryx-markdown__heading-links-copy-button {
      width: 24px;
      height: 24px;
    }
  }
  .astryx-markdown__heading-links-glyph {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1em;
    height: 1em;
  }

}
</style>
