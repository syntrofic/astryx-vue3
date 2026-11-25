# Markdown

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Content / Markdown · 官方源码 `Markdown`（15073 行）

Renders a markdown string as Astryx-styled components. Use Markdown for user-generated content, AI responses, and documentation; it handles headings, lists, tables, code blocks, and citations with consistent styling.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `string` | ✅ | `` | The markdown string to render. |
| `display` | `'block' \| 'inline'` |  | `'block'` | Display type. Markdown defaults to block. Use 'inline' for markdown spans embedded inside text. |
| `density` | `'default' \| 'compact'` |  | `'default'` | Controls spacing between block-level elements. |
| `headingLevelStart` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` |  | `1` | The HTML heading level that markdown # maps to. Shifts all heading levels down to fit the surrounding page hierarchy. Levels exceeding h6 are clamped to h6. |
| `isStreaming` | `boolean` |  | `false` | Enables streaming mode; it uses incremental parsing and a smooth fade-in animation for chunk-by-chunk text delivery. |
| `onLinkClick` | `(href: string, event: MouseEvent) => void \| false` |  | `` | Handler for link clicks. Return false to prevent the default navigation behavior. Link destinations in the markdown follow the shared navigation rule described on the Link `href` prop, and Markdown also rejects every data: URL in a link or an image: a rejected destination renders as plain text and never reaches this handler or a custom link renderer. A custom link renderer replaces the default link and does not receive this handler. |
| `sources` | `Record<string, MarkdownSource>` |  | `` | Citation sources keyed by ID. When provided, [id] and 【id】 markers in the markdown that match a key are rendered as citation chips. |
| `citationStyle` | `'label' \| 'number'` |  | `'label'` | How citations are displayed inline. 'label' shows a chip with source title, icon, and border. 'number' shows a compact numbered badge. |
| `contentWidth` | `number \| string` |  | `680` | Max width for prose content (paragraphs, headings, lists, blockquotes). Tables and code blocks are unconstrained and can expand to the full container width. Use for readable line lengths in wide layouts. |
| `contentAlign` | `'start' \| 'center'` |  | `'start'` | Alignment of prose content within the container when contentWidth is narrower than the available space. |
| `plugins` | `readonly MarkdownPluginEntry[]` |  | `` | Ordered extensions created by createMarkdownPlugin(). Plugins may add bounded syntax, immutable typed AST transforms, and typed extension renderers. Use isMarkdownExtensionNode() to narrow extension data observed from other plugins. Renderer callbacks are pure; return a child component when hooks are needed. Omitted and empty lists preserve the released Markdown behavior. |
| `inlinePlugins` | `MarkdownInlinePlugin[]` |  | `` | Transforms regex matches in parsed text nodes into custom inline React elements. Use for prefixed identifiers, mentions, and other shorthand patterns. Inline code, fenced code blocks, and math are unaffected. |
| `autolink` | `'gfm'` |  | `` | Opt-in autolinking of bare URLs and emails. 'gfm' applies GitHub-Flavored Markdown autolink-literal rules: bare https?://..., www...., <scheme:url>, <email>, and user@host all become links. Trailing sentence punctuation and unbalanced trailing close-parens are excluded; matches inside code spans, code blocks, existing links, and image alt text are skipped. Default behavior (option unset) is unchanged. |
| `codeLanguages` | `ReadonlyArray<CodeLanguage>` |  | `` | CodeBlock language values a fence may name, each imported on its own (e.g. graphql from @astryxdesign/core/CodeBlock/languages/graphql) or made with createCodeLanguage. A fence whose language word is one of a listed value's identifiers renders with it, ahead of a built-in; a diff-<identifier> fence takes the diff layer over it; a later entry wins. Pass the same list to RichTextEditor or RichTextView so read and edit match. |
| `components` | `MarkdownComponents` |  | `` | Custom React component overrides for rendered Markdown elements (code, inlineCode, math, link, heading, paragraph, image, blockquote, hr, citation). Providing math enables `$…$` inline and `$$…$$` display parsing and receives `{value, display}`; omit it when dollar text should stay literal. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name for the root element. Prefer xstyle for styling; className is provided for integration with non-StyleX systems. |
| `style` | `CSSProperties` |  | `` | Inline styles for the root element. Prefer xstyle for styling; inline styles bypass StyleX optimization. |
| `data-testid` | `string` |  | `` | Test selector for automated testing frameworks. |

**关键词**：`markdown`、`rich text`、`prose`、`renderer`、`streaming`、`markup`、`formatted text`、`md`、`markdown renderer`

## Vue 用法

# Markdown

> 移植自 `@astryxdesign/core@0.7.17` `src/Markdown/`（目录 15,073 行；核心 `Markdown.tsx` 2,666 行 + `parser.ts` 5,294 行）。
> 本仓库实现为**最小语法子集 + 官方 DOM/样式/安全策略逐项对齐**，未覆盖部分统一登记 `TEMP-PENDING`（见 §6 与 `docs/parity/Markdown.md`）。

## 1. 文件

| 文件 | 来源 / 作用 |
| --- | --- |
| `Markdown.vue` | 组件本体（模板 + `<script setup>` + 非 scoped `@layer astryx-base` 样式）。根元素、props、Copy 控件、`v-bind` 合并。对应官方 `Markdown.tsx` L2249-L2664。 |
| `Markdown.types.ts` | `MarkdownProps` / `MarkdownComponents` / `MarkdownSource` / `MarkdownInlinePlugin` / `MarkdownSourceLines`。对应官方 `Markdown.tsx` L150-L382 + `index.ts` 类型段。 |
| `Markdown.ast.ts` | canonical AST 类型 + `visitMarkdownNodes` / `markdownAstText`。**逐字移植**官方 `ast.ts`（337 行）。 |
| `Markdown.parser.ts` | 最小解析器（块级 + 行内），产出官方同形状 AST；`slugify` / `uniqueSlug` 逐字移植；流式增量解析缓存（`createIncrementalState` / `parseMarkdownBlocksIncremental` / `trimStreamingArtifacts` / `findSettledBoundary`）对应官方 `parser.ts` L4184-L5250 的裁剪版。 |
| `Markdown.render.ts` | 渲染层：`renderInline` / `renderBlock` / 表格列宽算法 / 围栏语言分层（复用 CodeBlock 的 `parseFenceLanguage` + parser 的 legacy 语言投影）/ 流式文本游标与 fade span。对应官方 `Markdown.tsx` L1007-L2232 与 `wrapTextWithFade`。 |
| `Markdown.streaming.ts` | 流式纯逻辑（官方 `Markdown/streaming.ts` + `Markdown.tsx` 的计数/maxSpans）：`computeBoundaries` / `computeSegments` / `computeMaxSpans` / 文本长度计数。无 Vue 依赖、SSR 安全。 |
| `Markdown.direction.ts` | `firstStrongDirection` + `blockDirection` + `innerDirectionScope`（官方 i18n / `blockDirection.ts` 语义逐字保留）。 |
| `Markdown.characterReferences.ts` | 字符引用解码（`&copy;` / `&#169;` / `&#xA9;`）。**逐字移植**官方 `characterReferences.ts`（156 行，含命名实体表）。 |
| `Markdown.url.ts` | 官方 URL 安全策略（`utils/safeUrl` 的逐字内联副本 + Markdown 的 `data:` 全阻断）。 |
| `markdown-extra.css` | 嵌套列表 marker 轮换的 CSS 覆写（官方内部 `ListMarkerScope` 的视觉，不在 Markdown 的 StyleX 声明面内）。 |
| `Markdown.fixtures.ts` | parity:dom 输入（34 条，覆盖块/行内/密度/宽度/对齐/inline/citation/安全 URL/表格/围栏语言分层）。 |
| `Markdown.test.ts` | vitest（34 例）：SSR DOM 契约、语法、安全、citation、自定义渲染器、点击行为、围栏语言分层、流式（fade span / 内容不重复 / 停止吸附 / SSR 首帧 / 增量缓存复用）。 |
| `index.ts` | 公开导出（组件 + 类型 + 解析入口 + 字符引用 + URL 策略 + 方向工具）。流式实现的内部 API（`Markdown.streaming.ts` / parser 增量函数）不对外导出。 |
| `composables/useStreamingText.ts`（目录外） | 官方 `hooks/useStreamingText.ts` 的 Vue 移植（平滑逐字揭示；Markdown 的 `isStreaming` 使用它）。 |

## 2. 使用

```vue
<script setup lang="ts">
import {Markdown} from '@syntrofic/core/Markdown';
const source = '## 标题\n\n**粗体**、*斜体*、`行内代码`、[链接](https://example.com)。';
</script>

<template>
  <Markdown :children="source" />
  <!-- 或默认插槽（文本）： -->
  <Markdown>{{ source }}</Markdown>
</template>
```

行内模式（嵌入正文）：

```vue
<Markdown display="inline" :children="'`code` 与 **bold**'" />
```

引用 chip：

```vue
<Markdown
  :sources="{doc1: {title: 'Doc One', url: 'https://example.com/doc1'}}"
  citation-style="label"
>
  See [doc1].
</Markdown>
```

## 3. API 映射（React → Vue）

| 官方 | Vue |
| --- | --- |
| `children: string`（必填） | `children` prop 或默认插槽（文本）；两者都空时渲染空根元素 |
| `display` / `density` / `headingLevelStart` / `citationStyle` / `contentWidth` / `contentAlign` | 同名 props，默认值一致（`block` / `default` / `1` / `label` / `680` / `start`） |
| `onLinkClick(href, event)`（返回 `false` 阻止导航） | 同名 prop；Vue 事件对象为原生 `MouseEvent` |
| `sources` / `components` / `xstyle` / `className` / `style` / `data-testid` / `id` | 同名；`className`/`style`/其余原生属性经 attrs 合并 |
| `components.heading = React.ComponentType<{level, children, id}>` | Vue 组件，props `{level, id}` + 默认插槽 |
| `components.paragraph / blockquote` | Vue 组件 + 默认插槽 |
| `components.code = ({code, language})` | Vue 组件，props `{code, language}` |
| `components.inlineCode = ({children})` | Vue 组件 + 默认插槽（代码文本） |
| `components.link = ({href, children})` | Vue 组件，props `{href}` + 默认插槽 |
| `components.image = ({src, alt})` | Vue 组件，props `{src, alt}` |
| `components.hr` | Vue 组件（无 props） |
| `components.citation = ({source, number, variant})` | Vue 组件，同名 props |
| `components.math = ({value, display})` | Vue 组件同名 props；**当前不会启用 math 解析**（TEMP-PENDING） |
| `ref` → 根元素 | `defineExpose({el})` |
| `isStreaming` | ✅ 已实现（2026-11-25）：`useStreamingText` 平滑揭示 + settled 前缀增量解析 + 新增片段 fadeIn span。默认 `false` 时输出与静态渲染完全一致（fixtures / SSR 不变） |
| `plugins` / `inlinePlugins` / `autolink` / `codeLanguages` | 接受但**不改变输出**（TEMP-PENDING） |

## 4. 已覆盖语法（与官方 AST 形状一致）

块级：
- ATX 标题（`#` … `######`）→ `h1..h6`，`headingLevelStart` 位移、超过 h6 钳制；根级标题生成官方同款 slug id（`slugify` + `uniqueSlug`）；
- 段落 → `<div role="paragraph">`（官方刻意不用 `<p>`，避免块级子内容重排 DOM）；
- 围栏代码块（```` ``` ```` / `~~~`）→ `div.astryx-markdown-codeblock > CodeBlock`：`diff` 是 plaintext 上的 diff 层、`diff-<lang>` 是 `<lang>` 上的 diff 层（官方 `parseFenceLanguage`）；代码块可折叠、折行（官方 `isCollapsible` / `isWrapped`），语言/`isDiff` 透传给 CodeBlock（语法高亮由 CodeBlock 承担）；
- 引用块（`>`，含 lazy continuation）→ `Blockquote`；
- 有序/无序列表（含嵌套）→ `div.astryx-markdown-list > List > ListItem`，`start` 属性与计数器；
- 任务列表（`- [x]` / `- [ ]`，逐项且全为段落时）→ `CheckboxList` / `CheckboxListItem`（只读、`label="Task list"`）；
- GFM 管道表格（对齐行 `:---` / `:---:` / `---:`）→ `Table`（`dividers="grid"`、`textOverflow="wrap"`、按内容计算 `ch` 列宽下限、单元格对齐）；
- 主题分隔线 → `<hr>`；独立图片块 → `div.astryx-markdown-image > img`（空 URL 渲染为 `[alt]` 文本块）。

行内：
- 文本：反斜杠转义 + HTML 字符引用解码（官方实体表）；软换行保留 `\n`、硬换行 → `<br>`；
- `**strong**` / `*em*` / `_em_` / `~~del~~`（`***x***` → `<strong><em>x</em></strong>`，官方强调顺序）；
- 行内代码 `` `code` `` → `Code`；
- 行内链接 `[label](url)`：外链加 `target="_blank" rel="noopener noreferrer"`，内链交给 `useLinkComponent()`（LinkProvider / 原生 `<a>`）；`onLinkClick` 返回 `false` 时 `preventDefault`；
- 行内图片 `![alt](src)`；
- citation：`[id]` / `【id】`（id 命中 `sources` 的 key 时；编号按渲染遇到顺序，`label` / `number` 两种形态）。

## 5. 安全（与官方同一策略，未放宽）

- 链接/图片目标只来自 `Markdown.parser.ts` 的 URL 白名单（`Markdown.url.ts`）：
  - 共享导航规则阻断 `javascript:`、`vbscript:`、`data:text/html`；
  - Markdown 额外阻断**所有** `data:` URL（任意媒体类型）；
  - 被拒绝的目的地不产生 `link`/`image` 节点 → 按原文文本渲染（例如 `[x](javascript:...)`、`![x](data:...)`）。
- 空白目标：链接渲染为 `<span>`（官方 `href === ''` 分支）；图片渲染为 `[alt]`。
- **本组件不输出 `v-html`**：全部内容以 VNode 文本/元素渲染，不存在「先 `v-html` 后清洗」的注入面。若调用方用自定义渲染器返回 HTML 字符串，输出安全由调用方拥有（与官方契约一致）。
- URL 策略常量与判定顺序逐字来自官方（`sanitizeUrl` / `isSafeMarkdownParserUrl` / `normalizedMarkdownDestination`）。

## 6. TEMP-PENDING / 未覆盖

1. **完整 parser 语法**（`parser.ts` 5,294 行）：setext 标题、缩进代码块、链接引用定义（`[ref]: url`）、HTML 块/内联 HTML、footnote、单列表格、自动化链接（`autolink="gfm"`）、`$…$` math、插件扩展语法、source position（增量解析的 math/插件失效链未移植，见 §8）。未覆盖语法按普通文本渲染（不丢内容）。
2. **插件子系统**（`plugins/` 3,700+ 行 + `plugin-renderer`）：`plugins`、`createMarkdownPlugin`、`markdownSoftBreaksPlugin`、`markdownSourceLinesPlugin`、`createMarkdownHeadingLinks`、`createMarkdownFrontmatter` 等全部未移植；`plugins` prop 接受但不生效。因此官方的 `data-source-line` 与 heading-links 复制按钮也不会出现。
3. **inlinePlugins** 未移植（类型保留）。
4. ~~**isStreaming**~~ **已清（2026-11-25）**：平滑文本（`useStreamingText`，官方同名同义、SSR 安全）+ settled 前缀增量解析缓存（`parseMarkdownBlocksIncremental`）+ 新增文本片段包 `<span class="astryx-markdown__streaming-fade-in">` 并逐条照抄官方 `streamingStyles.fadeIn` 声明。**未移植**：官方增量解析的 math/插件语法失效条件、source position 与 link reference definitions（本子集 parser 没有对应语法）；`trimStreamingArtifacts` 只移植了 legacy（无 math）路径。详见 §8。
5. **`codeLanguages`**：未移植（CodeBlock 语言列表扩展）。
6. **嵌套列表 marker 字形**：官方内部 `ListMarkerScope` 按 `listDepth % 3` 轮换 `disc/circle/square` 与 `decimal/lower-alpha/lower-roman`。Vue `List` 的公开 `listStyle` 只有 `none/disc/decimal/circle`，且 `data-list-style` 必须保持官方的 `disc`/`decimal`；因此 DOM 保持一致，字形由 `markdown-extra.css` 按 depth 修饰类覆写（circle/square/lower-alpha/lower-roman）。
7. **i18n**：任务列表标签固定英文 `Task list`；Copy 控件的 label / tooltip 固定英文 `Copy code` / `Copied`（官方经 `useComponentTranslator`）。文本方向**已接线**：`direction` 读 `useDirection()`，`blockDirection` / `innerDirectionScope` 逻辑与 RTL 表格的列规则/对齐交换均已落地（见 `docs/parity/Markdown.md` RTL 段）。
8. **语法高亮**：由 CodeBlock 承担（已移植官方 tokenizer/grammar，见 `components/CodeBlock/README.md`）；Markdown 只按官方规则传 `language`/`isDiff`，围栏内容自动得到 `astryx-token-*` span。**围栏语言分层**已改用 CodeBlock 的 `parseFenceLanguage` + parser 的 legacy 语言投影（官方 `Markdown.tsx` 同款），`diff-`（空后缀）按官方语义是普通语言 `diff-` 的 legacy 投影 `diff`、不是 diff 层。
9. **共享 utils 副本**：`sanitizeUrl` 策略与 `firstStrongDirection` 按官方源码逐字内联在 Markdown 目录（`utils/`、`i18n/` 由其它任务维护，且内部导出不在公共 index 上）。对应共享模块落地后应改为导入并删除副本。

已清项（2026-11-25，W10-A01）：**Copy 按钮 tooltip** —— 官方 `CodeBlock.tsx` 的 `IconButton tooltip` 由
Button 内建 tooltip（Tooltip/Layer sibling 模式）承担；Vue 版 Copy 控件现在直接把 `tooltip="Copy code"`
传给 `IconButton`，SSR 输出官方同形的悬空 `aria-describedby`（tooltip 与可访问名相同时按官方省略）+
惰性 `<template>` 哨兵。原先在 `renderCopyButton` 末尾手写的 `h('template')` 哨兵已删除。

## 7. 样式契约

- 根元素 `class="astryx-markdown"` + `data-density`（`themeProps('markdown', {density})`）；block 根 `<div role="document">`，inline 根 `<span>`。
- 每个块反射官方 `themeProps`：`astryx-markdown-heading`(+`data-level`)、`astryx-markdown-paragraph`、`astryx-markdown-list`、`astryx-markdown-codeblock`、`astryx-markdown-blockquote`、`astryx-markdown-table`、`astryx-markdown-hr`、`astryx-markdown-image`。
- `contentWidth` / `contentAlign` 走「类规则 + 内联 CSS 变量」（ADR-4）：`--astryx-markdown-content-width`、`--astryx-markdown-align-margin`、`--astryx-markdown-block-min-width`、`--astryx-markdown-codeblock-align`；官方对应 `stylex.props` 动态变量，parity:dom 的 `@style` 归一化一致。
- 所有颜色/间距/字号/圆角/动效走 `var(--token)`，令牌名逐条来自官方 `theme/tokens.stylex.ts`（经 gen 规格对照）。
- 首/末块外边距归零用 `:first-child` / `:last-child`（官方 `noMarginBlockStart/End` 类），`data-*` 分支选择器用 `:where()` 降低特异度。

## 8. 流式（`isStreaming`）

官方实现链（`Markdown.tsx` L2249-L2664 + `hooks/useStreamingText.ts` + `Markdown/streaming.ts`）在 Vue 侧的落点：

| 环节 | 官方 | Vue |
| --- | --- | --- |
| 平滑揭示 | `useStreamingText(children, isStreaming)`：rAF 时钟按 `--duration-fast-min/10`（natural）或 `/20`（fast）推进，每 tick 10/4 个 UTF-16 码元，切片吸附 grapheme 边界；reduced-motion / `speed='instant'` / `isStreaming=false` 立即返回全文 | `composables/useStreamingText.ts`：签名 `(targetText: MaybeRefOrGetter<string>, isStreaming: MaybeRefOrGetter<boolean>, options?: {speed?: 'natural' \| 'fast' \| 'instant'}) => ComputedRef<string>`（与官方同名同义；SSR 不触碰 `window`/rAF，首帧为空串）。导出 `snapToGraphemeBoundary` 与 `StreamingTextSpeed` / `UseStreamingTextOptions` 类型 |
| 增量解析 | `parsedBlocks = useMemo(...)`：`trimStreamingArtifacts(smoothedText)` → `parseMarkdownAstIncremental(input, incrementalStateRef.current, options)`；`smoothedText === ''` 时重置缓存 | `Markdown.parser.ts`：`createIncrementalState` / `parseMarkdownBlocksIncremental` / `trimStreamingArtifacts` / `findSettledBoundary`。策略与官方一致：settled 文本必须仍是输入前缀（`startsWith`）才复用已解析块，否则整篇重解析；尾部先裁剪未完成结构（裸列表标记 / 孤立表头）再解析；跨 settled 边界的相邻同形列表合并（`mergeSettledBlocks`）；`sourceIds` 变化使 settled 块失效。对子集 parser 额外保守两条（避免流式输出与静态不一致）：跨空行的 `> a⏎⏎> b` 引用块不 settle；列表可能吸收后续行时不 settle |
| 淡入边界 | `boundaries`：每次已渲染文本增长把上一次 render 的已渲染文本长度压入环形缓冲，上限 `maxSpans = ceil(--duration-fast-max / tick)`（≤12） | 同公式：`Markdown.vue` 用 `computeBoundaries` + `computeMaxSpans`；上一次 render 的已渲染长度在 `onUpdated` 记录（等价官方 render 末尾写 `prevBlocksRef`）。inline 模式用行内文本计数 |
| fade span | `wrapTextWithFade`：文本节点按边界切成 settled / fading 片段，fade 片段包 `<span {...stylex.props(streamingStyles.fadeIn)}>`，稳定 key `fade-{nodeKey}-b{boundary}`；整段旧时原样返回字符串 | `Markdown.render.ts` 的 `wrapTextWithFade` 逐字移植：`<span>` + 内部类 `astryx-markdown__streaming-fade-in` + 稳定 key（`settled-*` / `fade-*-b*`）。声明在 `Markdown.vue` 的 `@layer astryx-base` 中，逐条照抄官方：`opacity:1`、`transition-property:opacity`、`transition-duration:var(--duration-medium)`（reduced motion 为 `0s`）、`transition-timing-function:var(--ease-standard)`、`@starting-style{opacity:0}` |

共享组件约束（列表 / 任务列表的标签刷新）：

- 共享 `Item` 的内部渲染子组件只在**响应式 prop** 变化时重渲染，Vue 插槽内容变化不会触发它（`Item.vue` 的 `ItemInner` 不订阅 `slots`）。因此流式过程中插槽里的标签会停留在旧文本。
- 普通列表：`ListItem` 的标签改走 **`label` prop**（VNode 数组，Item.content() 用 `pushContent` 展开，DOM 与 `#label` 插槽完全一致；`parity:dom Markdown` 34/34 仍 ✅），prop 变化即刷新。
- 任务列表：官方富标签只能走 `#label` 插槽（`CheckboxListItem.label` 只收 string），因此流式期间交替传一个视觉无效的 `align`（`'center'`/`'start'` 都不参与 Item 的 CSS 布局，只有 `'first-line'` 影响样式）来驱动 `ItemInner` 重渲染；`isStreaming` 停止时 `align` 回到默认值并做最后一次刷新，静态 DOM 恢复官方形态。这是对共享 `Item` 插槽刷新缺口的局部规避，`Item` 修复后应删除（已在 `docs/parity/Markdown.md` §2.5 登记）。

安全 / SSR：

- **默认 `isStreaming=false`**：`useStreamingText` 直接返回全文，`wrapTextWithFade` 走 `active=false` 早退返回原始字符串 —— SSR DOM 与改动前逐字节一致（`parity:dom Markdown` 34/34 ✅ 0 ❌，fixtures 未改）。
- `isStreaming=true` 的 SSR 首帧：官方 `useStreamingText` 首帧 `restart.len = 0` → 返回空串，因此服务端与客户端首帧都渲染空文档（无水合不一致）；单测显式锁定。
- 本组件仍不输出 `v-html`，流式 span 只包裹已解析出的文本 VNode。

验收（本机实测）：

```bash
node_modules/.bin/vitest run packages/core/src/components/Markdown   # 34 passed（其中流式 4 例：SSR 首帧 / fade span + 内容不重复 / 停止吸附 / 增量缓存）
node scripts/parity/parity-dom.mjs Markdown                           # fixtures ✅ 34 / ❌ 0
node scripts/parity/parity-css.mjs Markdown                           # keys 58 · ✅ 45 · ⚠️ 13 · ❌ 0（fadeIn 由「占位」变为 ✅ 6 decls）
node scripts/audit-contract.mjs                                       # Markdown ✅
```

## 一致性

# Markdown 一致性报告

- 官方来源：`packages/core/src/Markdown/Markdown.tsx`（2,666 行）+ `parser.ts`（5,294 行）+ `ast.ts` / `characterReferences.ts` / `url.ts` / `blockDirection.ts` / `Markdown.doc.mjs`（目录合计 15,073 行）
- Vue 实现：`packages/core/src/components/Markdown/`（流式 `isStreaming` 已于 2026-11-25 补齐，见 §2.5）
；插件子系统/完整 CommonMark 仍为 **TEMP-PENDING（G14：Markdown 插件子系统）**，见
- 覆盖：fixtures 34 条 —— heading / headings-all / heading-level-start-3 / paragraph-inline / paragraph-softbreak / paragraph-hardbreak / link-external / link-internal / link-unsafe / image / image-empty / list-unordered / list-ordered / list-ordered-start / list-nested / task-list / code-fenced-language / code-fenced-no-lang / code-fenced-diff / code-fenced-diff-language / code-fenced-diff-empty-suffix / code-fenced-punctuated-language / blockquote / hr / table / table-alignment / density-compact / content-width-500 / content-align-center / inline-display / citation-label / citation-number / heading-inline-code / mixed。
- 验收记录（2026-11-25）：
  - `node_modules/.bin/vitest run packages/core/src/components/Markdown` → **34 passed**（Wave 10 流式补齐后；其中流式 4 例）
  - `node scripts/parity/parity-dom.mjs Markdown` → **fixtures ✅ 34 / ❌ 0 · 组件 1/1 通过**
  - `node scripts/parity/parity-css.mjs Markdown` → **keys 58 · ✅ 45 · ⚠️ 13 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**（`fadeIn` 由「声明面占位」变为真实实现所在选择器：✅ 6 decls；剩余 ⚠️ 均为动态值/HeadingLinks 插件占位）
  - `node scripts/audit-contract.mjs` → 6 件套齐全、稳定类名/`@layer`/令牌检查通过

## 1. DOM 结论（parity:dom 逐节点比对）

与官方 SSR 输出归一化后一致的部分（30 条 fixtures 全部通过）：

- 根元素：block → `<div role="document" class="astryx-markdown" data-density>`；inline → `<span class="astryx-markdown" data-density>`；`xstyle` / `className` / `style` / 其余 attrs 合并顺序与官方 `mergeProps` 一致。
- 每个块的稳定类名 + `data-*` 反射：`astryx-markdown-heading`(+`data-density`,`data-level`)、`astryx-markdown-paragraph`、`astryx-markdown-list`、`astryx-markdown-codeblock`、`astryx-markdown-blockquote`、`astryx-markdown-table`、`astryx-markdown-hr`、`astryx-markdown-image`。
- 块级 `dir`：官方 `blockDirection` 语义（首强方向字符；列表项/引用内部用 `innerDirectionScope`）逐项一致；表格单元格含数字时没有 `dir`（与官方一致）。
- 段落是 `<div role="paragraph">`（不是 `<p>`）。
- 列表经 `List` / `ListItem` 渲染：`ul/ol[role="list"][data-density="compact"][data-list-style]`、`li.astryx-item.astryx-list-item[data-density][data-align][dir]`、`start` 属性与 `counter-reset` 内联变量值（`astryx-list 2`）一致。
- 任务列表经 `CheckboxList` / `CheckboxListItem`：`div.astryx-field.astryx-checkbox-list` → 隐藏组标签 `Task list` → `role="group"` → `ul[data-list-style="none"]`，每行只读 checkbox + 富标签结构一致。
- 代码块：`div.astryx-markdown-codeblock > pre.astryx-code-block`，header / copy 按钮 / 滚动契约属性（`data-scroll-*`、`role="group"`、`aria-label`）/ 行容器 `data-line` 一致；Copy 按钮的 tooltip 由 Button 内建 tooltip/Tooltip/Layer 渲染，SSR 仅输出官方同形的惰性 `<template>` 哨兵（关闭态），Markdown 不再手写哨兵。
- 引用块（`Blockquote`）、表格（`Table` + `TableHeader/TableBody/TableRow/TableHeaderCell/TableCell`，`dividers="grid"`、`textOverflow="wrap"`、按内容计算的 `ch` 列宽下限、`data-density="balanced"`）、分隔线、图片块一致。
- 行内：`strong/em/del/code/a/img/br`、外链 `target="_blank" rel="noopener noreferrer"`、内链无 target；citation chip（`span.astryx-citation[data-variant]`）与官方一致。
- 动态样式落点（ADR-4）：`@style` 归一化后自定义属性数量与值一致 —— `--astryx-markdown-content-width`（官方 `--x-maxWidth`）、`--astryx-markdown-align-margin`（官方 `--x-marginInline`）、`--astryx-markdown-block-min-width`（官方 `--x-minWidth`，表格）、`--astryx-markdown-codeblock-align`（官方 `--x-marginInline`，CodeBlock xstyle）。

## 2. 样式结论（parity:css 58 keys）

- 51 keys ✅；7 条 ⚠️（均非缺陷）：
  1. `Markdown.dynamicStyles.proseWidth` / `proseAlign`、`HeadingLinksRenderer.dynamicStyles.proseWidth` / `proseAlign`（4 条）：官方动态值（`maxWidth` / `marginInline` 函数参数）无法在源码层解析；Vue 侧为 `var(--astryx-markdown-content-width, none)` / `var(--astryx-markdown-align-margin, 0)`（ADR-4 已批准模式，带 fallback 故不匹配严格 `var(--x)` 正则 → 记 ⚠️）。
  2. `blockWidth` / `blockAlign` / `cellMinWidth`（3 条）：官方动态值 → `min(<contentWidth>, 100%)` / `auto` / `<n>ch`，Vue 侧同值走内联 CSS 变量 + 类规则；in-source 值无法静态解析 → ⚠️。
- 声明面完整包含官方同目录的 `markdownTableCellStyles`（cell/headerCell/code/ruleOnTableEnd/tableOuterEdge）、`cellAlignStyles`、`streamingStyles` 与 `plugins/HeadingLinksRenderer`。`streamingStyles.fadeIn` 自 Wave 10 起为**真实实现**（`isStreaming` 的 fade span 选择器 `.astryx-markdown__streaming-fade-in` 在 `Markdown.render.ts` 产出），声明逐条照抄官方（reduced motion 用 `0s` 使 `@starting-style` 跳变不参与动画）。`HeadingLinksRenderer` 的 row/heading/controlSlot/baselineProbe/copyButton/glyph 仍属**未移植插件子系统**，Vue 侧在 `Markdown.vue` 末尾按官方源码逐条镜像、当前 DOM 不产出，使 L3 声明面无 ❌，并已在 README §6 登记。`ruleOnTableEnd` / `cellAlignStyles` 为真实实现（RTL 表格单元格的列分隔线与对齐交换）。
- `markdown-extra.css` 的嵌套列表 marker 覆写不参与 parity:css（不在官方 Markdown 声明面内，视觉来自 List 内部 API；parity:css 只扫描 `.vue`）。

## 2.5 流式（`isStreaming`，Wave 10 补齐）

官方链：`Markdown.tsx` L2249-L2664 → `hooks/useStreamingText.ts`（225 行）→
`Markdown/streaming.ts`（130 行）→ `wrapTextWithFade`（L951-L990）。

| 环节 | 结论 |
| --- | --- |
| 平滑揭示 | `composables/useStreamingText.ts` 逐段移植：rAF 时钟、`--duration-fast-min/10`（natural）/`/20`（fast）节奏、10/4 码元每 tick、grapheme 边界吸附（`snapToGraphemeBoundary` 逐字）、reduced-motion/`instant`/停止时立即全文。Vue 接口 `(targetText, isStreaming, options?) => ComputedRef<string>`，SSR 不触窗、首帧空串 |
| 增量解析 | `Markdown.parser.ts`：`findSettledBoundary`（官方 legacy 路径 + 子集 parser 两条保守规则）、`trimStreamingArtifacts`（官方 legacy 路径逐条）、`trimUnsettledStructural`（裸列表标记/孤立表头）、`mergeSettledBlocks`（跨边界同形列表合并，`listMarkerShapes` WeakMap 同官方）。缓存失效条件：settled 文本不再是输入前缀、`sourceIds` 变化、平滑文本清空 |
| 边界与 span | `Markdown.streaming.ts`：`computeBoundaries` / `computeSegments` 逐字移植；`Markdown.vue` 的 `maxSpans = ceil(--duration-fast-max / tick)`（≤12）、上一次 render 已渲染长度经 `onUpdated` 记录；`Markdown.render.ts` 的 `wrapTextWithFade` 逐字移植，fade span 类 `.astryx-markdown__streaming-fade-in` 声明逐条照抄官方 `streamingStyles.fadeIn` |
| SSR | `isStreaming=false`（默认）输出与改动前逐字节一致；`isStreaming=true` 的 SSR 首帧与官方一致为空文档（`restart.len=0`），客户端逐字揭示，无水合不一致；单测锁定 |
| 列表标签刷新（偏差/规避） | 共享 `Item` 的内部渲染子组件只订阅响应式 prop，Vue 插槽变化不触发重渲染（`ItemInner` 不读 `slots` 的响应式依赖），流式期间插槽标签会停留旧文本。规避：普通列表的 `ListItem` 标签改走 `label` prop（VNode 数组 → Item.content() 展开，DOM 与插槽一致，parity:dom 34/34 仍 ✅）；任务列表富标签只能走插槽，流式期间交替传视觉无效的 `align`（center/start）驱动 `ItemInner` 刷新，停止后回到默认值并输出静态 DOM。Item 修复插槽响应式后应删除此规避（属共享组件缺口，不在本组件写入范围） |

测试（`Markdown.test.ts`，4 例）：SSR 首帧空文档 + 非流式完整；可控 rAF 下新增片段带 fadeIn 类且文本不重复；`isStreaming=false` 吸附全文且 fade span 消失；settled 前缀块按引用复用、前缀替换时缓存失效。

## 3. 已登记偏差

| 位置 | 官方 | Vue 版 | 原因 / 影响 |
| --- | --- | --- | --- |
| 语法覆盖 | 完整 CommonMark 0.31 + GFM 子集 + 插件协议（parser 5,294 行） | 最小子集（标题/段落/列表/代码块/引用/表格/分隔线/图片/强调/链接/行内代码/citation） | 禁止新增依赖且官方 parser 无现成纯函数可复用；未覆盖语法按文本回退（不丢内容）。已在 README §6 列出逐项清单 |
| 插件子系统 | `plugins` / `inlinePlugins` / `createMarkdownHeadingLinks` / `markdownSourceLinesPlugin` / 插件 AST 变换 | 接受 props 但不生效；扩展节点按 `source` 文本回退 | `plugins/` 3,700+ 行 + plugin-renderer；超出最小子集。用户可见影响：无 `data-source-line`、无 heading 复制链接按钮、无自定义语法 |
| ~~`isStreaming`~~ **已清（2026-11-25，Wave 10）** | 平滑揭示（`useStreamingText`）+ settled 前缀增量解析 + 逐 span 淡入（`computeBoundaries` / `computeSegments` / `streamingStyles.fadeIn`） | ✅ 已对齐：`composables/useStreamingText.ts` + `Markdown.parser.ts` 增量缓存 + `Markdown.streaming.ts` 边界/分段 + `Markdown.render.ts` fade span（内部类 `.astryx-markdown__streaming-fade-in`，声明逐条照抄官方）。默认 `isStreaming=false`，SSR DOM 与 fixtures 不变（`parity:dom` 34/34 ✅） | 未移植：官方增量解析的 math/插件语法失效条件、source position、link reference definitions；`trimStreamingArtifacts` 仅 legacy（无 math）路径。子集 parser 额外两条保守 settle 规则（跨空行引用块、可能吸收后续行的列表），避免流式与静态解析不一致；详见 README §8 |
| `codeLanguages` / `autolink` | 扩展 CodeBlock 语言值 / GFM autolink | 接受但不改变输出 | 未移植；裸 URL 仍为文本 |
| `math` | 提供 `components.math` 时解析 `$…$` / `$$…$$` | 不解析（始终按文本） | math 解析在 parser 内；未提供 `components.math` 时官方行为与本实现一致 |
| 嵌套列表 marker | 内部 `ListMarkerScope` 按 depth 轮换 disc/circle/square、decimal/lower-alpha/lower-roman | DOM 相同（`data-list-style` 仍为 disc/decimal）；字形用 `markdown-extra.css` 按 depth 类覆写 | Vue `List` 公开 `listStyle` 不含 square/lower-alpha/lower-roman 且不能按 item 覆盖；视觉已复刻，差异仅在实现路径 |
| Copy 按钮 tooltip | `IconButton tooltip` → Tooltip/Layer（可见提示 + 惰性 `<template>` 哨兵） | ✅ 已对齐（2026-11-25，W10-A01 已清）：Copy 控件直接给 `IconButton` 传 `tooltip="Copy code"`（官方 `CodeBlock.tsx` L1233-L1237），由 Button 内建 tooltip 输出可见提示、悬空 `aria-describedby` 与惰性 `<template>` 哨兵 | 原先 `renderCopyButton` 末尾手写的 `h('template')` 哨兵已删除；tooltip 文案仍为英文（i18n 未接线） |
| 语法高亮 | CodeBlock tokenizer + grammar + token span | 同样输出官方 `astryx-token-*` span（CodeBlock 已移植 tokenizer/grammar） | Markdown 只按官方规则传 `language`/`isDiff`；围栏语言分层见 §5 |
| i18n | `useComponentTranslator`（Task list / Copy code / Copied） | 固定英文默认文案 | i18n（InternationalizationProvider）并行波次；文案 key 与英文值一致 |
| 文本方向 provider | `useDirection()`（InternationalizationProvider） | ✅ 已接线（Wave 9）：`direction` computed 读 `useDirection()`，`blockDirection` / `innerDirectionScope` 与 RTL 表格列规则/对齐交换均已实现 | 无残留 |
| 共享模块副本 | `utils/safeUrl.ts` / `i18n/firstStrongDirection.ts` 导入 | `Markdown.url.ts` / `Markdown.direction.ts` 逐字内联副本 | `utils/`、`i18n/` 由 Lead/其它任务维护，内部导出不在公共 index；共享模块落地后改为导入并删除副本 |

## 4. 未覆盖 / 后续

- **完整 CommonMark/GFM 语法**：setext 标题、缩进代码块、链接引用定义、HTML 块/内联 HTML、footnote、单列表格、GFM autolink、`$…$` math、内联 HTML、软/硬换行边界情形、强调嵌套边界（`**a*b**` 等复杂 delimiter run）—— 建议后续以官方 `parser.ts` 为唯一事实来源补齐或引入官方 parser 的纯函数移植。
- **插件子系统**：`plugins/`（protocol/semanticFence/sourceDecoration/textTransform/headingLinks/frontmatter/softBreaks/sourceLines）、`plugin-renderer/`、`remark.ts`（1,574 行）、`Markdown.fr23.sampling.ts`。
- **流式剩余**：官方 `parseMarkdownAstIncremental` 的 math 分支、插件语法身份失效、source position / link reference definitions（本子集 parser 无对应语法）；`Markdown/streaming.ts` 已移植（`computeBoundaries` / `computeSegments` 逐字，计数与 maxSpans 同公式）。
- **parser 公开 API**：官方 `parseMarkdown`（legacy `BlockNode`）/`parseInline`（legacy `InlineNode`）未实现，因此 `index.ts` 不导出同名符号（避免误导）；已实现 `parseMarkdownAst` / `parseInlineAst` / `decodeMarkdownCharacterReferences`。流式增量解析以内部 API 形式实现（`createIncrementalState` / `parseMarkdownBlocksIncremental` / `trimStreamingArtifacts`，仅 `Markdown.vue` 与测试使用，未进公开 index），语义见 README §8。
- **i18n 文案**：Task list / Copy / Copied / 失败文案。
- **source position**：AST 不填 `position`（不影响渲染；source-lines 插件未移植）。
- **raw HTML**：官方将 raw HTML 视为不支持内容（保留为文本），本实现同样按文本渲染（未做 HTML 解析，因此无注入面）。

## 5. 与其他组件的关系

复用的已完成组件（均各自通过 parity:dom）：`Text`（类型）、`Code`、`CodeBlock`、`Blockquote`、`Link`（`useLinkComponent`）、`Citation`、`List` / `ListItem`、`Table` / `TableHeader` / `TableBody` / `TableRow` / `TableHeaderCell` / `TableCell`、`CheckboxList` / `CheckboxListItem`、`Icon` / `ComponentIcon`、`IconButton`、`Button`（经 IconButton）。**未修改任何其它组件目录**；唯一的跨目录依赖均为公开 `index.ts` 导出。

## 5. 围栏语言解析（2026-11-24 修正）

官方 `Markdown.tsx` code 分支（L1572-L1628）的语言分层是：

1. `legacyLanguage` = parser 挂在 code 节点上的「释放版语言投影」（`info` 的首个 `\w*` 词）；无标记时回退 `node.lang`；
2. `parseFenceLanguage(node.lang ?? legacyLanguage)`（CodeBlock 的纯函数）判定 `diff` / `diff-<lang>` 分层；
3. 非 diff 围栏 → CodeBlock 的 `language` = `legacyLanguage`；diff 围栏 → `language` = `fence.language` 的首个 `\w*` 词，`isDiff=true`；
4. 自定义 `components.code` 渲染器收到 `language=legacyLanguage`（保持官方契约）。

Vue 版修正前在 `Markdown.render.ts` 内自带一份 `fenceLanguage()`（与官方有三处偏差），现改为：

- `Markdown.render.ts` 直接使用 CodeBlock 以 `@internal` 导出的 `parseFenceLanguage`；
- `Markdown.parser.ts` 围栏分支用 `markMarkdownAstLegacyCodeLanguage(node, info 首个 \w* 词)` 记录官方同款 legacy 投影；
- 删除本地 `fenceLanguage()`；`codeLanguages` 语言值列表仍未移植（`language` 直接取官方 `fenceWord`）。

修正后的行为对照（均有单测 + parity fixture 锁定）：

| 围栏 info | 官方语义 | 修正前 Vue | 修正后 Vue |
| --- | --- | --- | --- |
| ` ```diff ` | plaintext 上的 diff 层（`data-language="plaintext"`，header `diff`，有 `data-diff`） | 同 | 同（保持） |
| ` ```diff-ts ` | `ts` 上的 diff 层（`data-language="ts"`，header `ts diff`，token span 用 ts grammar） | 同 | 同（保持） |
| ` ```diff- `（空后缀） | 普通语言 `diff-` 的 legacy 投影 `diff` → **不是 diff 层**（`data-language="diff"`，无 `data-diff`） | 误判为 plaintext 上的 diff 层（`data-language="plaintext"` + `data-diff`） | 与官方一致 |
| ` ```ts.foo ` | 非 diff，legacy 词 `ts` → 高亮 | 同（本地 word 匹配） | 与官方一致（显式 legacy 投影） |
| 自定义 `components.code` | 收到 `legacyLanguage`（`diff-ts` → `diff`） | 收到 `node.lang`（完整首个 token） | 与官方一致 |

parity:dom 新增 4 条围栏 fixture（`code-fenced-diff` / `code-fenced-diff-language` /
`code-fenced-diff-empty-suffix` / `code-fenced-punctuated-language`）全部通过。

---

## RTL / 方向（Wave 9）

- 官方 `Markdown.tsx: const direction = useDirection();` 的**Provider 方向传播**已接线：
  原硬编码根作用域 `{provider:'ltr', around:'ltr'}` 改为 computed 读 `useDirection()`；
  嵌套块（blockquote / list item 等）仍经 `innerDirectionScope` 按块自身文本首强方向收缩，
  块级 `dir` 只在与外层/Provider 方向不同时输出（官方 `blockDirection` 语义不变）。
- 未移植：`HeadingLinksRenderer` 的标题链接锚点定位（其 `rtlStyles.centerInline` 已在
  `i18n/rtlWiring.test.ts` 的 allowlist 登记）。

---

## L5 视觉回归（Wave 10 收口，2026-11-24/25）

验收：`node scripts/parity/parity-visual.mjs Markdown` → **fixtures ✅ 34 / ❌ 0 · 组件 1/1 通过 · 最大差异率 0.000%**
（收口前：❌ 14，含 11 条尺寸不符，最大 2.11%）。`parity:dom Markdown` 34/34 ✅、
`parity:css Markdown` keys 58 · ✅ 44 · ⚠️ 14 · ❌ 0（⚠️ 均为既有已解释项）。

逐根因（均经 Chromium 逐元素 computed style 对照确认）：

| # | 现象（修复前） | 根因 | 修法 |
| --- | --- | --- | --- |
| 1 | `heading-level-start-3` 800×64 vs 800×56 | 官方 `getElementSpacing` 按**源 markdown 深度**（`node.depth`）选间距档（depth≤3 major / depth≥4 minor）；Vue 按**投影后的 HTML 级别**（`headingLevelStart` 可把 `##` 投到 h4）用 `data-level` 选档 | `Markdown.render.ts` 给标题加内部修饰类 `astryx-markdown__heading-depth-<node.depth>`；`Markdown.vue` 的间距规则改用该深度类（字体/行高仍按投影 `data-level`）。parity 归一化丢弃内部类，DOM 契约不变 |
| 2 | `list-ordered*` 800×58 vs 800×72（行高 28 vs 35） | 兄弟组件 `List/ListItem.vue`：编号 marker 错误地同时带 `astryx-list-item__marker`（容器类，`margin-top: (1em*leading-6)/2 = 7px`）与 number 类；官方 `markerStyles.number` **不带**容器类 | 修根因：ListItem 的 number marker 只保留 `astryx-list-item__marker-number[-–kind]` 三件套（官方 markerStyles.number 同款，min-width 16px 等价容器宽度）。见 `docs/parity/ListItem.md` |
| 3 | `task-list` 同尺寸但 2.07%（checkbox 右移 8px、行 padding 8px vs 0） | 官方任务列表包 `<ListEdgeScope edge="flush">`；Vue `CheckboxListItem` 尚未消费 List 的 edge 上下文，行 inset 取 `.astryx-item` 默认 8px | `Markdown.render.ts` 给任务列表 wrapper 加内部修饰类 `astryx-markdown__task-list`；`markdown-extra.css` 里 `--_item-inset-inline: 0px` 复刻 flush（私有变量不在官方 Markdown 声明面，放 extra.css 避免 parity:css「多余属性」） |
| 4 | `table` 0.22% / `table-alignment` 2.11%（单元格 padding 8/12、`box-sizing`、`overflow`、`white-space`、`text-align` 全部被共享 Table 压回） | 官方 `markdownTableCellStyles.cell/headerCell` 是 StyleX xstyle（编译后 `:not(#\#)` 提权），压过 Table 密度/溢出规则；Vue 的 `.astryx-markdown-table .astryx-table-cell`（0,2,0）被后置的 `.astryx-table-cell[data-density]`（0,2,0）/ wrap 模式（0,3,0）反压 | 按 `docs/02-porting-conventions.md` §15：把覆盖写成更高特异性的复合选择器（`.astryx-markdown-table .astryx-table-scroll-wrapper .astryx-table .astryx-table-cell`，4 类），对齐列宽算法（content-box + 8px padding 后与官方逐像素一致） |
| 5 | `code-fenced-*` 尺寸 800×82 vs 800×354… | **兄弟组件 CodeBlock**：Vue 编译器在 `<pre>` 子树保留模板缩进空白，`white-space: pre/pre-wrap` 把它渲染成真实文本行（title 3 行、header 76 vs 44、整块 +~272px）；详见 `docs/parity/CodeBlock.md` | 由 CodeBlock owner（w10-l5-size）改为 header/corner/line 用函数式组件 `h()` 构造，`<pre>` 内不再有文本节点；本组件侧无改动，仅复验 |
| 6 | `code-fenced-*` 尺寸修正后仍 0.146%–0.26%（Copy 字形颜色） | CodeBlock 的 `.astryx-code-block-copy-button { color: var(--color-syntax-comment) }`（0,1,0）被共享 Button 的 `.astryx-button[data-variant='ghost']`（0,2,0）压掉（CodeBlock fixtures 全部 `hasCopyButton:false`，故 CodeBlock L5 未暴露；Markdown 默认渲染 Copy） | 同 §15：改为复合选择器 `.astryx-code-block .astryx-code-block-copy-button`（见 `docs/parity/CodeBlock.md`） |

归档里 `content-width-500` / `mixed` 的尺寸差由 #5 的 CodeBlock 根因导致，随 #5 一并消失。

L5 harness 侧修正（非组件实现）：`scripts/parity/parity-visual.mjs` 的 Vue 样式装配补入
`packages/core/src/theme/*.vue` 的 `<style>`（Vite 构建产物本来会包含；缺失会让 MediaTheme
消费方出现假差异），以及 CodeBlock 高亮注入样式的对称处理。见 `docs/visual/report.md`。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。