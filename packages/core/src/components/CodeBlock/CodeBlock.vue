<template>
  <SyntaxThemeShell>
    <pre
      ref="root"
      v-bind="rootAttrs"
      :class="rootClass"
      :style="rootStyle">
      <CodeHeaderNodes />
      <CollapseShell><div ref="viewportRef" class="astryx-code-block__viewport" dir="ltr"
        v-bind="viewportAttrs"><div ref="contentRef" v-bind="getContentProps()" class="astryx-code-block__content"
        :class="contentClass"><code ref="codeElement" :class="codeClass" :style="codeStyle"><CodeLineNodes /></code></div></div></CollapseShell>
      <CodeCornerNodes />
    </pre>
  </SyntaxThemeShell>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CodeBlock/CodeBlock.tsx（1435 行）

/**
 * @file CodeBlock.vue
 * @input props: code / language / title / hasLanguageLabel / hasLineNumbers /
 *   startLineNumber / highlightLines / isDiff / hasCopyButton / onCopy /
 *   onCopyError / endContent / isWrapped / maxHeight / isCollapsible /
 *   collapsibleThreshold / size / width / container / xstyle
 * @output `<pre class="astryx-code-block" data-size data-language data-container>`
 *   + header（title / language label + Copy）/ 代码 viewport（dir=ltr role=group +
 *   data-scroll-* 契约）/ 行容器（`data-line`）/ Copy 按钮。
 * @position CodeBlock 实现。
 *
 * 行为对齐官方（本波次范围）：
 * - header 出现条件 = title != null || languageLabel != null；
 * - header 文案：`title` + `' — '` + languageLabel；
 * - `language` 接受内建标识符字符串或 `CodeLanguage` 语言值：标签显示
 *   `languageLabel()`（字符串本身 / 值的 `name`），`data-language` 反射
 *   `languageKey()`（字符串本身 / 值的第一个 identifier）；`createCodeLanguage`
 *   的自定义 tokenize 语言任意长度都同步出 token（官方 FR13）；
 * - viewport 的滚动契约属性（data-scroll-axis / -inline-start/end / -block-start/end）
 *   与 dir="ltr" / role="group" / aria-label 逐字符照抄；
 * - width 动态变量（fit-content 时附带 min/max-width，其它值仅 width）；
 * - Copy 按钮（IconButton）写入剪贴板并切换 label 到 "Copied"；
 * - isCollapsible + 行数 >= collapsibleThreshold 时可折叠（grid 0fr/1fr）；
 * - isDiff 渲染 unified diff（glyph 列 + `data-diff` 行背景 + 基础语言 token）；
 * - hasLineNumbers 渲染 gutter（CSS counter 列）；
 * - **语法高亮**：内建 grammar + `CodeLanguage` 语言值（tokenizer.ts）逐行 token 化，
 *   输出与官方一致的 `astryx-token-<type> xds-token-<type>` span（跨行 token 不合并，
 *   逐行切分）；plaintext / text / 无 grammar 的语言不产生 token span（纯文本）。
 *
 * - 支持 CSS Custom Highlight API、实例 syntaxTheme 和旧 tokenizer prop。
 *
 * viewport 由共享滚动能力提供尺寸、边缘状态与键盘访问。复制使用共享剪贴板
 * hook，随当前 locale 和图标主题响应；折叠区域保留可解析的 ARIA 连线。
 */

import {
  computed,
  h,
  onMounted,
  onBeforeUnmount,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  watch,
  type CSSProperties,
  type FunctionalComponent,
  type VNode,
  type VNodeChild,
} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {isRenderableValue} from '../../utils/isRenderable';
import {toRenderable} from '../TopNav/renderNode';
import {useClipboardCopy} from '../../composables/useClipboard';
import {useScrollableArea} from '../../composables/useScrollableArea';
import {devPropError} from '../../composables/devWarning';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n/useComponentTranslator';
import english from '../../i18n/generated-english/CodeBlock/CodeBlock.generated';
import SyntaxTheme from '../../theme/syntax/SyntaxTheme.vue';
import {applyHighlightRangesChunked} from './highlightRanges';
import {ensureHighlightStyles} from './highlightStyles';
import {ComponentIcon, Icon} from '../Icon';
import {IconButton} from '../IconButton';
import type {CodeBlockProps} from './CodeBlock.types';
import {
  isCustomCodeLanguage,
  languageKey,
  languageLabel as languageWord,
  sameCodeLanguage,
} from './grammar';
import {
  SYNC_TOKENIZE_THRESHOLD,
  splitDiffLines,
  flatTokensToLines,
  tokenize,
  tokenizeAsync,
  type CodeLanguageInput,
  type DiffLineKind,
  type SyntaxToken,
  type TokenLine,
} from './tokenizer';

defineOptions({name: 'AstryxCodeBlock', inheritAttrs: false});

const props = withDefaults(defineProps<CodeBlockProps>(), {
  language: 'plaintext',
  title: undefined,
  hasLanguageLabel: true,
  hasLineNumbers: false,
  startLineNumber: 1,
  highlightLines: undefined,
  isDiff: false,
  hasCopyButton: true,
  onCopy: undefined,
  onCopyError: undefined,
  endContent: null,
  isWrapped: false,
  maxHeight: undefined,
  isCollapsible: false,
  collapsibleThreshold: 10,
  size: 'md',
  width: 'fit-content',
  container: 'card',
  xstyle: undefined,
  highlightMode: 'auto',
});

const SyntaxThemeShell: FunctionalComponent = (_attrs, {slots}) =>
  props.syntaxTheme
    ? h(SyntaxTheme, {theme: props.syntaxTheme}, {default: slots.default})
    : slots.default?.()[0] ?? null;

const slots = useSlots();
const attrs = useAttrs();
const root = shallowRef<HTMLPreElement | null>(null);
defineExpose({el: root});
registerEnglishFallback(english);
const t = useComponentTranslator();
const copyLabel = computed(() => t('@astryx.codeBlock.copyCode'));
const copiedLabel = computed(() => t('@astryx.codeBlock.copied'));
const failedLabel = computed(() => t('@astryx.codeBlock.copyFailed'));
const {copy, isCopied: copied, isFailed: copyFailed} = useClipboardCopy({
  announce: copiedLabel,
  announceFailure: failedLabel,
  onError: error => props.onCopyError?.(error),
});

// ---------------------------------------------------------------------------
// 语言 / header
// ---------------------------------------------------------------------------
/**
 * 官方 `useTokenLines` 的语言稳定化：内联 `createCodeLanguage({...})` 在父级
 * 每次渲染时都是新对象，只要 painting 相同就沿用旧值，避免重复 tokenize。
 */
const languageProp = computed<CodeLanguageInput>(
  () => props.language ?? 'plaintext',
);
const language = shallowRef<CodeLanguageInput>(languageProp.value);
watch(
  languageProp,
  next => {
    if (!sameCodeLanguage(language.value, next)) language.value = next;
  },
  {immediate: true},
);

/** 官方 `languageWord(language)`：字符串本身，或语言值的 `name`（标签用）。 */
const languageName = computed(() => languageWord(language.value));
/** 官方 `languageKey(language)`：字符串本身，或语言值的第一个 identifier（`data-language` 用）。 */
const languageAttr = computed(() => languageKey(language.value));
const languageLabel = computed(() => {
  if (!props.hasLanguageLabel) return null;
  if (props.isDiff) {
    return languageName.value === 'plaintext' ? 'diff' : t('@astryx.codeBlock.diffLabel', {language: languageName.value});
  }
  return languageName.value !== 'plaintext' ? languageName.value : null;
});
const headerTitle = computed(() => {
  const title = props.title;
  if (title != null && languageLabel.value != null) return `${title} — ${languageLabel.value}`;
  return title ?? languageLabel.value ?? '';
});
const showHeader = computed(() => props.title != null || languageLabel.value != null);
const viewportLabel = computed(() => languageLabel.value ?? t('@astryx.codeBlock.code'));
const {viewportRef, contentRef, getViewportProps, getContentProps} = useScrollableArea({
  axis: 'both',
  stickyContainment: 'always',
  keyboardAccess: () => ({owner: 'viewport', role: 'group', label: viewportLabel.value}),
});

// ---------------------------------------------------------------------------
// 行 / diff / 语法高亮
// ---------------------------------------------------------------------------
/** 官方 `buildSpanLine` 的空行占位：U+200B（零宽空格），保持行高与可选中性。 */
const ZERO_WIDTH_SPACE = '\u200b';

/** 一行内的渲染片段：语法 token 段（包 span）或官方同款裸文本段。 */
interface TokenPart {
  type?: string;
  text: string;
}

interface CodeLine {
  number: number;
  text: string;
  diffKind: DiffLineKind | null;
  glyph: string;
  parts: TokenPart[];
}

const startLine = computed(() => {
  const value = Number.isFinite(props.startLineNumber) ? Math.floor(props.startLineNumber) : 1;
  return Math.max(1, value);
});

/** 官方 `lines`：split 后去掉末尾空行（`code` 以 `\n` 结尾时）。 */
const codeLines = computed(() => {
  // 官方 CodeBlock.tsx（非生产构建）：`code` 必须是字符串，否则 throw devPropError。
  if (import.meta.env.DEV && typeof props.code !== 'string') {
    throw devPropError(
      'CodeBlock',
      'code',
      'must be a string, for example <CodeBlock code="const a = 1;" language="ts" />. CodeBlock does not read children.',
    );
  }
  const value = props.code.split('\n');
  if (value.length > 1 && value[value.length - 1] === '') value.pop();
  return value;
});

/** 官方 diff 分层：glyph 列 / 基础语言看到的 content / 行分类。 */
const diff = computed(() => (props.isDiff ? splitDiffLines(codeLines.value) : null));

/** 官方 diff 模式下基础语言看到的是去掉 glyph 列的文本。 */
const tokenSource = computed(() =>
  diff.value != null ? diff.value.content.join('\n') : props.code,
);

/**
 * 官方 useTokenLines 的同步段：< SYNC_TOKENIZE_THRESHOLD 时同步 tokenize；
 * 更长的代码首发为空（SSR 与官方一致：长代码首屏无 token span），
 * 客户端挂载后异步补 token。
 */
const syncTokenLines = computed<TokenLine[] | null>(() => {
  if (props.tokenizer) {
    const source = tokenSource.value;
    return flatTokensToLines(props.tokenizer(source, languageName.value), source);
  }
  // 自定义语言（createCodeLanguage 的 tokenize）与官方一致：任意长度都同步出 token。
  if (
    tokenSource.value.length >= SYNC_TOKENIZE_THRESHOLD &&
    !isCustomCodeLanguage(language.value)
  ) {
    return null;
  }
  return tokenize(tokenSource.value, language.value);
});
const asyncTokenLines = shallowRef<{
  code: string;
  language: CodeLanguageInput;
  lines: TokenLine[];
} | null>(null);
const tokenLines = computed<TokenLine[]>(() => {
  const sync = syncTokenLines.value;
  if (sync != null) return sync;
  const asyncResult = asyncTokenLines.value;
  if (
    asyncResult != null &&
    asyncResult.code === tokenSource.value &&
    sameCodeLanguage(asyncResult.language, language.value)
  ) {
    return asyncResult.lines;
  }
  return [];
});

let mounted = false;
let tokenizeAbort: AbortController | null = null;
async function tokenizeLargeCode(): Promise<void> {
  tokenizeAbort?.abort();
  const code = tokenSource.value;
  const currentLanguage = language.value;
  if (
    code.length < SYNC_TOKENIZE_THRESHOLD ||
    props.tokenizer ||
    isCustomCodeLanguage(currentLanguage)
  ) {
    return;
  }
  const controller = new AbortController();
  tokenizeAbort = controller;
  try {
    const lines = await tokenizeAsync(code, currentLanguage, controller.signal);
    if (!controller.signal.aborted) {
      asyncTokenLines.value = {code, language: currentLanguage, lines};
    }
  } catch {
    if (!controller.signal.aborted) {
      asyncTokenLines.value = {code, language: currentLanguage, lines: []};
    }
  }
}
onMounted(() => {
  mounted = true;
  browserHighlightAPI.value = hasHighlightAPI();
  safari.value = isSafari();
  if (browserHighlightAPI.value) ensureHighlightStyles();
  void tokenizeLargeCode();
});
watch(
  () => [tokenSource.value, language.value, props.tokenizer] as const,
  () => {
    if (mounted) void tokenizeLargeCode();
  },
);

onBeforeUnmount(() => tokenizeAbort?.abort());

function hasHighlightAPI(): boolean {
  return typeof CSS !== 'undefined' && 'highlights' in CSS &&
    typeof Highlight !== 'undefined';
}

function isSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return ua.includes('AppleWebKit') && !ua.includes('Chrome');
}

const browserHighlightAPI = shallowRef(false);
const safari = shallowRef(false);
const codeElement = shallowRef<HTMLElement | null>(null);
const useRanges = computed(() =>
  !props.isDiff && props.highlightMode !== 'spans' &&
  (props.highlightMode === 'ranges' || (browserHighlightAPI.value && !safari.value)),
);

watch(
  [codeElement, useRanges, tokenLines, codeLines, browserHighlightAPI],
  ([element, ranges, tokens, , supported], _previous, onCleanup) => {
    if (element && ranges && supported && tokens.length > 0) {
      onCleanup(applyHighlightRangesChunked(element, tokens));
    }
  },
  {flush: 'post'},
);

/**
 * 官方 `buildSpanLine`：token 段包 span，其余为裸文本节点（不额外包 span，
 * 否则 DOM 与官方不一致）；整行为空或无 token 时输出 U+200B 占位。
 */
function buildParts(lineText: string, tokens: SyntaxToken[]): TokenPart[] {
  if (tokens.length === 0) {
    return [{text: lineText || ZERO_WIDTH_SPACE}];
  }
  const parts: TokenPart[] = [];
  let cursor = 0;
  for (const token of tokens) {
    if (token.start > cursor) parts.push({text: lineText.slice(cursor, token.start)});
    const end = Math.min(token.end, lineText.length);
    parts.push({type: token.type, text: lineText.slice(token.start, end)});
    cursor = end;
  }
  if (cursor < lineText.length) parts.push({text: lineText.slice(cursor)});
  return parts.length > 0 ? parts : [{text: ZERO_WIDTH_SPACE}];
}

const lines = computed<CodeLine[]>(() => {
  const kinds = diff.value?.kinds;
  const glyphs = diff.value?.glyphs;
  const content = diff.value?.content;
  return codeLines.value.map((text, index) => {
    const diffKind = kinds?.[index] ?? null;
    const glyph = glyphs?.[index] ?? '';
    // Header 行显示原始文本；其余 diff 行显示去掉 glyph 后的内容并在其上着色。
    const sourceText =
      diff.value == null ? text : diffKind === 'header' ? text : (content?.[index] ?? '');
    const tokens = diffKind === 'header' ? [] : (tokenLines.value[index] ?? []);
    return {
      number: startLine.value + index,
      text,
      diffKind,
      glyph,
      parts: useRanges.value ? [] : buildParts(sourceText, tokens),
    };
  });
});

const highlightSet = computed(() => new Set(props.highlightLines ?? []));
/**
 * 官方 dynamicStyles.gutterWidth：行号列宽 = 最大行号位数 × `ch`，作为内联
 * CSS 变量写在 `<code>` 上（类里的 3ch 只是无行号测量值时的兜底）。
 */
const codeStyle = computed<CSSProperties | undefined>(() => {
  if (!props.hasLineNumbers) return undefined;
  const maxLineDigits = String(startLine.value + lines.value.length - 1).length;
  return {'--_codeblock-gutter-width': `${maxLineDigits}ch`} as CSSProperties;
});
function lineClass(index: number): string {
  const number = startLine.value + index;
  return cx(
    'astryx-code-block__line',
    props.isWrapped && 'astryx-code-block__line--wrapped',
    highlightSet.value.has(number) && 'astryx-code-block__line--highlighted',
    props.isDiff && 'astryx-code-block__line--diff',
  );
}
function diffMarkerClass(line: CodeLine): string {
  return cx(
    'astryx-code-block__diff-marker',
    line.diffKind === 'added' && 'astryx-code-block__diff-marker--added',
    line.diffKind === 'removed' && 'astryx-code-block__diff-marker--removed',
  );
}

/**
 * 行内容用 render 函数生成，而不是 SFC 模板：官方 JSX 的 `<code>` 子节点没有
 * 任何缩进空白文本节点，而 SFC 模板（`<template v-for>` + 换行缩进）会留下
 * whitespace-only 文本节点；`.astryx-code-block__code` 是 `white-space: pre`
 * （官方同款），这些空白会变成真实的换行/空格参与布局（L5 实测每行 20px→100px）。
 * 用函数式组件按官方 DOM 精确构造：div[data-line] > span.line-content > token span / 裸文本。
 */
function renderCodeLine(line: CodeLine, index: number): VNode {
  return h(
    'div',
    {
      key: index,
      'data-line': line.number,
      'data-diff':
        line.diffKind != null && line.diffKind !== 'context' ? line.diffKind : undefined,
      class: lineClass(index),
    },
    [
      props.isDiff
        ? h('span', {'data-diff-marker': '', class: diffMarkerClass(line)}, line.glyph || ' ')
        : null,
      h(
        'span',
        {dir: 'auto', class: 'astryx-code-block__line-content'},
        useRanges.value ? line.text || ZERO_WIDTH_SPACE : line.parts.map((part, partIndex) =>
          part.type
            ? h(
                'span',
                {
                  key: partIndex,
                  class: ['astryx-token-' + part.type, 'xds-token-' + part.type],
                },
                part.text,
              )
            : part.text,
        ),
      ),
    ],
  );
}

/** 官方 LINE_CHUNK_SIZE / LINE_CHUNK_THRESHOLD（CodeBlock.tsx）。 */
const LINE_CHUNK_SIZE = 20;
const LINE_CHUNK_THRESHOLD = 100;

function CodeLineNodes(): VNode[] {
  const nodes = lines.value.map((line, index) => renderCodeLine(line, index));
  if (lines.value.length < LINE_CHUNK_THRESHOLD) return nodes;
  const chunks: VNode[] = [];
  for (let start = 0; start < nodes.length; start += LINE_CHUNK_SIZE) {
    const chunk = nodes.slice(start, start + LINE_CHUNK_SIZE);
    // 官方 chunk：`content-visibility:auto`（styles.lineChunk）+ 内联
    // `contain-intrinsic-block-size: auto <n>lh`，长代码滚动时跳过离屏块渲染。
    chunks.push(
      h(
        'div',
        {
          key: `chunk-${start}`,
          class: 'astryx-code-block__line-chunk',
          style: {containIntrinsicBlockSize: `auto ${chunk.length}lh`},
        },
        chunk,
      ),
    );
  }
  return chunks;
}

// ---------------------------------------------------------------------------
// Copy
// ---------------------------------------------------------------------------
async function handleCopy(): Promise<void> {
  if (await copy(props.code)) props.onCopy?.();
}

// ---------------------------------------------------------------------------
// 折叠
// ---------------------------------------------------------------------------
const canCollapse = computed(
  () => showHeader.value && props.isCollapsible && lines.value.length >= props.collapsibleThreshold,
);
const collapsed = shallowRef(false);
watch(canCollapse, enabled => {
  if (!enabled) collapsed.value = false;
}, {flush: 'sync'});
const isCollapsed = computed(() => canCollapse.value && collapsed.value);
const regionId = useId();
function toggleCollapsed(): void {
  if (canCollapse.value) collapsed.value = !collapsed.value;
}
function handleCollapseKey(event: KeyboardEvent): void {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  toggleCollapsed();
}
const CollapseShell: FunctionalComponent = (_attrs, {slots: shellSlots}) => {
  const body = shellSlots.default?.();
  if (!canCollapse.value) return body?.[0] ?? null;
  return h('div', {
    id: regionId,
    inert: isCollapsed.value ? true : undefined,
    class: [
      'astryx-code-block__collapse-grid',
      isCollapsed.value && 'astryx-code-block__collapse-grid--collapsed',
    ],
  }, [h('div', {class: 'astryx-code-block__collapse-inner'}, body)]);
};

// ---------------------------------------------------------------------------
// 属性 / 类
// ---------------------------------------------------------------------------
const hasEndContent = computed(
  () => slots['end-content'] != null || slots.end != null || isRenderableValue(props.endContent),
);
const hasControls = computed(() => props.hasCopyButton || hasEndContent.value);

const themedData = computed(() =>
  themeProps('code-block', {
    size: props.size,
    language: languageAttr.value,
    container: props.container,
  }),
);
const headerData = computed(() =>
  themeProps('code-block-header', {
    size: props.size,
    language: languageAttr.value,
    container: props.container,
  }),
);
const titleData = computed(() =>
  themeProps('code-block-title', {size: props.size, language: languageAttr.value}),
);

const callerAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown> & {
    class?: unknown;
    style?: unknown;
  };
  return rest;
});
const callerClass = computed(() => (attrs.class as string | undefined) ?? undefined);

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  const {class: _themedClass, ...themedAttrs} = themedData.value;
  Object.assign(out, themedAttrs);
  Object.assign(out, callerAttrs.value);
  return out;
});

const rootClass = computed(() =>
  cx(
    themedData.value.class,
    `astryx-code-block--container-${props.container}`,
    `astryx-code-block--size-${props.size}`,
    props.isWrapped && 'astryx-code-block--wrapped',
    hasControls.value && !showHeader.value && 'astryx-code-block--corner',
    props.isCollapsible && 'astryx-code-block--collapsible',
    props.className,
    callerClass.value,
  ),
);

const rootStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {};
  const width = props.width || 'fit-content';
  style['--astryx-code-block-width'] = width;
  if (width === 'fit-content') {
    style['--astryx-code-block-min-width'] = 'min(100%, 400px)';
    style['--astryx-code-block-max-width'] = '100%';
  }
  return toStyle(style as CSSProperties, props.xstyle, attrs.style as XStyle) as CSSProperties;
});

const viewportAttrs = computed(() => getViewportProps({
  style: props.maxHeight == null
    ? undefined
    : {maxHeight: typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight},
}));

const contentClass = computed(() =>
  cx(
    'astryx-code-block__content-wrapper',
    showHeader.value && !props.hasLineNumbers && 'astryx-code-block__content--compact',
  ),
);
const codeClass = computed(() =>
  cx(
    'astryx-code-block__code',
    props.isWrapped && 'astryx-code-block__code--wrapped',
    props.hasLineNumbers && 'astryx-code-block__code--numbered',
    props.isDiff && 'astryx-code-block__code--diff',
  ),
);
const headerInnerClass = computed(() =>
  cx('astryx-code-block__header', canCollapse.value && 'astryx-code-block__header--collapsible'),
);
const cornerClusterClass = computed(() =>
  cx(
    'astryx-code-block__corner-cluster',
    props.size === 'sm' ? 'astryx-code-block__corner-cluster--sm' : 'astryx-code-block__corner-cluster--md',
  ),
);

// ---------------------------------------------------------------------------
// header / corner 用 render 函数生成（理由同 CodeLineNodes）
// ---------------------------------------------------------------------------
/**
 * 官方 JSX 在 `<pre>` 子树里没有缩进空白文本节点；SFC 模板会把缩进留成文本节点，
 * 而 `<pre>` 的 UA `white-space: pre` 会继承到 header/title 等后代，使空白变成
 * 真实文本行（L5 实测 title 20px→60px）。因此 header 与 corner cluster 也用
 * 函数式组件精确构造，保持与官方 DOM 逐节点一致。
 */
function endContentNodes(): VNodeChild {
  const endSlot = slots['end-content'] ?? slots.end;
  if (endSlot) return endSlot();
  const node = props.endContent;
  return Array.isArray(node) ? node : toRenderable(node);
}

const CopyGlyph: FunctionalComponent = () => h(ComponentIcon, {
  slot: 'code-block-copy',
  state: {copied: copied.value && !copyFailed.value},
  fallback: {icon: copyFailed.value ? 'close' : copied.value ? 'check' : 'copy', size: 'sm'},
  color: 'inherit',
});

function copyNodes(): VNode[] {
  const copySlot = slots.copy;
  if (copySlot) return copySlot();
  if (!props.hasCopyButton) return [];
  return [
    h(IconButton, {
      ...themeProps('code-block-copy-button'),
      variant: 'ghost',
      size: 'sm',
      icon: CopyGlyph,
      tooltip: copyFailed.value ? failedLabel.value : copyLabel.value,
      label: copyFailed.value ? failedLabel.value : copied.value ? copiedLabel.value : copyLabel.value,
      onClick: (event: Event) => {
        event.stopPropagation();
        void handleCopy();
      },
    }),
  ];
}

function CodeHeaderNodes(): VNode | null {
  if (!showHeader.value) return null;
  return h(
    'div',
    {
      ...headerData.value,
      class: [
        'astryx-code-block-header',
        'astryx-code-block__header-row',
        props.hasLineNumbers && 'astryx-code-block__header-row--divider',
      ],
    },
    [
      h(
        'div',
        {
          class: headerInnerClass.value,
          'data-collapsible': canCollapse.value ? '' : undefined,
          ...(canCollapse.value ? {
            role: 'button',
            tabindex: 0,
            'aria-expanded': !isCollapsed.value,
            'aria-controls': regionId,
            'aria-label': !props.title?.trim() && !languageLabel.value ? t('@astryx.codeBlock.code') : undefined,
            onClick: toggleCollapsed,
            onKeydown: handleCollapseKey,
          } : {}),
        },
        [
          h('span', {...titleData.value, class: 'astryx-code-block-title'}, [
            canCollapse.value
              ? h('span', {class: 'astryx-code-block__collapse-chevron'}, [
                  h(Icon, {
                    icon: 'chevronRight',
                    size: 'xsm',
                    color: 'inherit',
                    class: [
                      'astryx-code-block__collapse-chevron-icon',
                      !isCollapsed.value && 'astryx-code-block__collapse-chevron-icon--expanded',
                    ],
                  }),
                ])
              : null,
            headerTitle.value,
          ]),
        ],
      ),
      hasControls.value
        ? h('div', {class: 'astryx-code-block__header-controls'}, [
            endContentNodes(),
            ...copyNodes(),
          ])
        : null,
    ],
  );
}

function CodeCornerNodes(): VNode | null {
  if (!(hasControls.value && !showHeader.value)) return null;
  return h('div', {class: cornerClusterClass.value}, [endContentNodes(), ...copyNodes()]);
}
</script>

<style>
@layer astryx-base {
  /* ---- root ---- */
  .astryx-code-block {
    --_codeblock-direction: ltr;
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    margin: 0;
    background-color: var(--color-syntax-background);
    overflow: hidden;
    width: var(--astryx-code-block-width);
    min-width: var(--astryx-code-block-min-width, auto);
    max-width: var(--astryx-code-block-max-width, none);
  }

  .astryx-code-block[dir='rtl'] {
    --_codeblock-direction: rtl;
  }

  /* ---- container ---- */
  .astryx-code-block--container-card {
    border-radius: var(--radius-element);
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border);
  }

  .astryx-code-block--container-section {
    border-radius: 0;
    border-width: 0;
    border-style: none;
    border-color: transparent;
    --color-syntax-background: transparent;
  }

  /* ---- rootCorner（corner cluster 布局） ---- */
  .astryx-code-block--corner {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr);
  }

  /* ---- header ---- */
  .astryx-code-block__header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-inline: var(--spacing-4);
    background-color: var(--color-syntax-background);
    position: sticky;
    top: 0;
    z-index: 1;
    padding-block: var(--spacing-2);
  }

  .astryx-code-block__header-row--divider {
    border-bottom-width: var(--border-width);
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
  }

  .astryx-code-block__header {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    font-weight: inherit;
    text-align: start;
    font: inherit;
  }

  .astryx-code-block__header--collapsible {
    cursor: pointer;
    user-select: none;
  }

  .astryx-code-block__header--collapsible:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-code-block__header-controls {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    flex-shrink: 0;
  }

  .astryx-code-block-title {
    display: flex;
    align-items: center;
    min-width: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    --_astryx-text-overflow-wrap: anywhere;
    font-size: var(--text-supporting-size);
    font-family: var(--font-family-code);
    font-weight: var(--font-weight-medium);
    color: var(--color-syntax-comment);
    margin: 0;
    line-height: var(--text-supporting-leading);
  }

  /* ---- 折叠 ---- */
  /* 官方 rtlStyles.mirror（放在 chevron 外层 span 上；内层 Icon 仍负责旋转，
     两者都是 transform，合并会互相覆盖） */
  .astryx-code-block__collapse-chevron:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }

  @keyframes astryx-code-block-chevron-reveal {
    from {
      width: 0;
      margin-inline-end: 0;
      opacity: 0;
    }
    to {
      width: 14px;
      margin-inline-end: var(--spacing-1);
      opacity: 1;
    }
  }

  .astryx-code-block__collapse-chevron {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 14px;
    height: 14px;
    margin-inline-end: var(--spacing-1);
    overflow: hidden;
    color: var(--color-syntax-comment);
    animation-duration: var(--duration-medium);
    animation-timing-function: var(--ease-standard);
    animation-name: astryx-code-block-chevron-reveal;
  }

  .astryx-code-block__collapse-chevron-icon {
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-code-block__collapse-chevron {
      animation-name: none;
    }
    .astryx-code-block__collapse-chevron-icon {
      transition-duration: 0s;
    }
  }

  .astryx-code-block__collapse-chevron-icon--expanded {
    transform: rotate(90deg);
  }

  .astryx-code-block__collapse-grid {
    display: grid;
    grid-template-rows: 1fr;
    transition-property: grid-template-rows;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-code-block__collapse-grid--collapsed {
    grid-template-rows: 0fr;
  }

  .astryx-code-block__collapse-inner {
    overflow: hidden;
    min-height: 0;
  }

  /* ---- viewport ---- */
  .astryx-code-block__viewport {
    min-height: 0;
  }

  .astryx-code-block__viewport:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: calc(-1 * var(--focus-outline-width));
  }

  .astryx-code-block__content {
    display: flex;
    min-width: fit-content;
  }

  .astryx-code-block__content--compact {
    margin-top: calc(-1 * var(--spacing-2));
  }

  /* ---- code ---- */
  .astryx-code-block__code {
    display: block;
    flex: 1;
    min-width: max-content;
    direction: var(--_codeblock-direction);
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
    margin: 0;
    font-family: var(--font-family-code);
    color: var(--color-syntax-variable);
    tab-size: 2;
    white-space: pre;
    word-break: normal;
    overflow-wrap: normal;
    font-size: var(--text-code-size);
    line-height: var(--text-code-leading);
  }

  .astryx-code-block--size-sm .astryx-code-block__code {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  .astryx-code-block__code--wrapped {
    min-width: auto;
    white-space: pre-wrap;
    word-break: break-all;
    overflow-wrap: break-word;
  }

  .astryx-code-block__code--numbered {
    position: relative;
    --_codeblock-gutter-width: 3ch;
  }

  .astryx-code-block__code--numbered::after {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-start: calc(var(--spacing-4) + var(--_codeblock-gutter-width) + var(--spacing-3));
    width: 0;
    border-inline-start-width: var(--border-width);
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border);
    pointer-events: none;
  }

  /* ---- lines ---- */
  .astryx-code-block__line {
    line-height: var(--text-code-leading);
  }

  /* 官方 span 只有 display:block + min-width:0（官方 DOM: x1lliihq xeuugli）。
     不要加 content-visibility:auto：无 contain-intrinsic-size 时被跳过渲染的行会
     塌成 0 高（L5 实测 3 行代码逐行 0px，整块 26px 而非 86px）。 */
  .astryx-code-block__line-content {
    display: block;
    min-width: 0;
  }

  /* 官方 styles.lineChunk（CodeBlock.tsx）：仅 >=100 行时长代码按 20 行分块；
     内联 contain-intrinsic-block-size 见 CodeLineNodes。 */
  .astryx-code-block__line-chunk {
    content-visibility: auto;
  }

  .astryx-code-block__code--numbered .astryx-code-block__line {
    display: grid;
    grid-template-columns: var(--_codeblock-gutter-width) 1fr;
    column-gap: calc(var(--spacing-3) + var(--border-width) + var(--spacing-4));
  }

  .astryx-code-block__code--numbered .astryx-code-block__line::before {
    content: attr(data-line);
    content: attr(data-line) / '';
    grid-column: 1;
    align-self: start;
    text-align: end;
    color: var(--color-syntax-punctuation);
    user-select: none;
    font-family: var(--font-family-code);
  }

  /* ---- diff ---- */
  .astryx-code-block__code--diff .astryx-code-block__line {
    display: grid;
    grid-template-columns: 1ch 1fr;
    column-gap: var(--spacing-2);
  }

  .astryx-code-block__diff-marker {
    color: var(--color-text-secondary);
    user-select: none;
    white-space: pre;
  }

  .astryx-code-block__code--numbered.astryx-code-block__code--diff .astryx-code-block__line {
    grid-template-columns: var(--_codeblock-gutter-width) auto 1fr;
    column-gap: 0;
  }

  .astryx-code-block__code--numbered.astryx-code-block__code--diff .astryx-code-block__diff-marker {
    margin-inline-start: calc(var(--spacing-3) + var(--border-width) + var(--spacing-4));
    margin-inline-end: var(--spacing-2);
  }

  /* 官方 lineAdded / lineRemoved / lineDiffHeader（CodeBlock.tsx L382-407）：
     只有变更行 / hunk 头行承载负外边距出血 + 补偿 padding —— tint 满幅跑到
     gutter 下面、文本位置不变；context 行（无 data-diff）不出血。三种行编译成
     同一份原子规则，这里用属性存在选择器镜像同一形状（data-diff 只可能取
     added/removed/header，context 行根本不带该属性）。 */
  .astryx-code-block__line[data-diff] {
    margin-inline: calc(-1 * var(--spacing-4));
    padding-inline: var(--spacing-4);
  }

  /* 行背景占位（added/removed/header 由 line 的 data-diff 属性选中；
     行内文本保持语法主题颜色，官方 lineAdded/lineRemoved 只给 ::before
     （gutter 行号）上 marker 色，正文不整行染色）。 */
  .astryx-code-block__line[data-diff='added'] {
    background-color: var(--color-syntax-added);
  }

  .astryx-code-block__line[data-diff='removed'] {
    background-color: var(--color-syntax-removed);
  }

  .astryx-code-block__line[data-diff='header'] {
    background-color: var(--color-syntax-diff-header);
    color: var(--color-syntax-punctuation);
  }

  /* 官方 stylex.props 把 lineHighlighted 放在最后合并：高亮替换 diff tint 而
     不是叠加（CodeBlock.tsx L531-534「Last on purpose」）。静态 CSS 里用同等
     特异性（0,2,0）+ 更靠后的位置复刻同一赢家。margin/padding 出血与
     [data-diff] 行一致（官方 lineHighlighted L367-372 同样是
     calc(-1 * --spacing-4) + padding --spacing-4）。 */
  .astryx-code-block__line.astryx-code-block__line--highlighted {
    background-color: var(--color-accent-muted);
    margin-inline: calc(-1 * var(--spacing-4));
    padding-inline: var(--spacing-4);
  }

  .astryx-code-block__line[data-diff='added']::before {
    color: var(--color-syntax-added-marker);
  }

  .astryx-code-block__line[data-diff='removed']::before {
    color: var(--color-syntax-removed-marker);
  }

  .astryx-code-block__diff-marker--added {
    color: var(--color-syntax-added-marker);
  }

  .astryx-code-block__diff-marker--removed {
    color: var(--color-syntax-removed-marker);
  }

  /* ---- copy / corner cluster ---- */
  /* 官方 styles.copyButton 是 Button 的 xstyle（编译后提权类），压过 Button
   * ghost 变体自带的 `color`；Vue 侧共享 Button 的 `.astryx-button[data-variant]`
   * 特异性更高，需用复合选择器表达同一覆盖方向（contracts §15）。 */
  .astryx-code-block .astryx-code-block-copy-button {
    color: var(--color-syntax-comment);
  }

  .astryx-code-block__corner-cluster {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    align-self: start;
    margin-inline: var(--spacing-2);
  }

  .astryx-code-block__corner-cluster--md {
    height: calc(2 * var(--spacing-3) + var(--text-code-size) * var(--text-code-leading));
  }

  .astryx-code-block__corner-cluster--sm {
    height: calc(2 * var(--spacing-3) + var(--text-supporting-size) * var(--text-code-leading));
  }
}
</style>
