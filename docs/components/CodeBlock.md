# Code Block

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Content / CodeBlock · 官方源码 `CodeBlock`（3439 行）

Fenced code block with syntax highlighting. Use for multi-line code snippets.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `code` | `string` | ✅ | `` | The code string to display. |
| `language` | `string \| CodeLanguage` |  | `'plaintext'` | Language for syntax highlighting. A string selects a built-in: ts, js, tsx, jsx, json, html, xml, svg, css, scss, less, python, bash/sh/zsh/shell, php, hack, yaml, markdown, c, cpp (c++, cc, cxx, hpp, hh), sql, rust, kotlin, swift, go. Any other language is a value you import on its own and pass here: graphql, java, thrift, objectiveC, toml, powershell, ruby, lua, dockerfile from @astryxdesign/core/CodeBlock/languages/<path> (e.g. languages/graphql, languages/objective-c), or your own made with createCodeLanguage({name, identifiers, tokenize}). A value labels with its name and reflects its first identifier as data-language. Use "plaintext" to disable. |
| `title` | `string` |  | `` | Filename or label shown in the header bar. |
| `hasLanguageLabel` | `boolean` |  | `true` | Show the language name in the header bar. Hidden when language is "plaintext". |
| `hasLineNumbers` | `boolean` |  | `false` | Show a line number gutter. |
| `startLineNumber` | `number` |  | `1` | First line number shown in the gutter. The gutter shows file coordinates (startLineNumber + index) so a code excerpt reads with its real line numbers. highlightLines uses the same file coordinates. Values below 1 clamp to 1. |
| `highlightLines` | `number[]` |  | `` | 1-indexed line numbers to highlight, in the same file coordinates as the gutter (see startLineNumber). Out-of-range entries render no highlight. |
| `isDiff` | `boolean` |  | `false` | Render the code as a unified diff over `language`: lines starting with + are added, - removed, @@ is a hunk header (a `--- `/`+++ ` file-header pair directly before one is a header too), anything else is context. The language label reads `diff` or `<language> diff`. The glyph sits in its own column and the rest of each line keeps syntax highlighting; copy returns the exact source. Markdown ```diff and ```diff-<lang> fences set this. |
| `hasCopyButton` | `boolean` |  | `true` | Show a copy-to-clipboard button. |
| `onCopy` | `() => void` |  | `` | Callback after the code is copied. |
| `onCopyError` | `(error: unknown) => void` |  | `` | Called once with the rejection when the clipboard write fails. The copy button shows a cross and is named and announced as "Failed to copy value to clipboard."; the error is not shown. |
| `endContent` | `ReactNode` |  | `` | Your own controls, shown just before Copy: in the header when the block has one, otherwise beside the code in the top inline-end corner, never over it. It never creates a header and never collapses the block. Ghost sm IconButtons match Copy’s size and variant. |
| `isWrapped` | `boolean` |  | `false` | Wrap long lines instead of enabling horizontal scroll. |
| `maxHeight` | `number \| string` |  | `` | Max height before the block scrolls vertically. |
| `size` | `'sm' \| 'md'` |  | `'md'` | Text size variant. |
| `width` | `string` |  | `'fit-content'` | Width of the code block. Any CSS width value. 'fit-content' (default) shrinks to longest line. '100%' fills parent width. |
| `container` | `'card' \| 'section'` |  | `'card'` | Container presentation style. 'card' (default): border and radius with the muted syntax background for a standalone card look. 'section': no border or radius and a transparent background so the block blends into the card or panel it's embedded in. |
| `tokenizer` | `(code: string, language: string) => Array<{type: string; start: number; end: number}>` |  | `` | Deprecated: pass language={createCodeLanguage({name, identifiers, tokenize})} with this same function instead. Still works exactly as released and wins over the language; astryx upgrade rewrites static uses. |
| `syntaxTheme` | `SyntaxThemeDefinition` |  | `` | Per-instance syntax theme override. Shorthand for wrapping the block in <SyntaxTheme theme={...}>. Accepts a preset from @astryxdesign/core/theme/syntax or a theme created with defineSyntaxTheme(). Defaults to the nearest SyntaxTheme ancestor or the theme-level syntax colors. |
| `highlightMode` | `'auto' \| 'ranges' \| 'spans'` |  | `'auto'` | Syntax highlighting rendering mode. |
| `isCollapsible` | `boolean` |  | `false` | Allow collapsing the code body into just the header bar. Starts expanded; a visible header becomes clickable when the code exceeds collapsibleThreshold lines. Headerless blocks never collapse, and removing the header expands a previously collapsed block. |
| `collapsibleThreshold` | `number` |  | `10` | Minimum number of lines before the collapse toggle appears. Below this threshold the code block renders normally even when isCollapsible is true. |
| `ref` | `React.Ref<HTMLPreElement>` |  | `` | Ref forwarded to the root code-block element. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value. |
| `className` | `string` |  | `` | CSS class name for the root element. Prefer xstyle for styling. |
| `style` | `CSSProperties` |  | `` | Inline styles. Prefer xstyle for StyleX-optimized styling. |
| `data-testid` | `string` |  | `` | Test selector for automated testing frameworks. |

**关键词**：`code`、`syntax`、`highlight`、`snippet`、`prism`、`shiki`、`pre`、`monospace`、`codeblock`、`inline`

## Vue 用法

# CodeBlock（代码块）

> 官方来源：`@astryxdesign/core@0.7.17` `src/CodeBlock/`：`CodeBlock.tsx`（1435 行）、`tokenizer.ts`（799 行）、
> `grammar.ts`（300 行）、`highlightRanges.ts`（467 行）、`highlightStyles.ts`（122 行）、
> `languages/`（9 个 `CodeLanguage` 语言值模块）、`CodeBlock.doc.mjs`。

代码块：`<pre>` 容器 + 可选 header（title + 语言标签 + Copy）+ 可滚动代码 viewport +
**语法高亮** + 逐行容器（`data-line`）、行号 gutter、行高亮、diff、折行、可折叠、Copy 按钮。

## 文件

`CodeBlock.vue` / `CodeBlock.types.ts` / `CodeBlock.fixtures.ts` / `CodeBlock.test.ts` / `index.ts` / `README.md` /
`grammar.ts`（官方 grammar 构造器 + `CodeLanguage` 值 API）/ `tokenizer.ts`（官方 tokenizer + diff 分层）/
`codeblock-extra.css`（focusOutline + ScrollableArea overflow + 语法高亮 token CSS）/
`languages/*.ts`（官方 9 个语言值模块：graphql / java / lua / objective-c / powershell / ruby / thrift / toml / dockerfile）/
`languages/<name>/index.ts`（子路径入口 shim，见「语言值导入路径」）。

## API 映射

| 官方 | Vue |
| --- | --- |
| `code` / `language` / `title` / `hasLanguageLabel` / `hasLineNumbers` / `startLineNumber` / `highlightLines` / `isDiff` / `hasCopyButton` / `onCopy` / `onCopyError` / `endContent` / `isWrapped` / `maxHeight` / `isCollapsible` / `collapsibleThreshold` / `size` / `width` / `container` | 同名同默认值（endContent 另支持 `#end-content` 插槽，Copy 可用 `#copy` 插槽替换） |
| `language: string \| CodeLanguage` | ✅ 字符串只选内建 grammar；`CodeLanguage` 语言值（官方 `languages/*` 模块或 `createCodeLanguage`）按值 painting。标签显示 `name`，`data-language` 反射第一个 identifier |
| `tokenizer`（已废弃）/ `highlightMode` / `syntaxTheme` | 未移植（见下） |
| `xstyle` / 原生 attrs | 透传 |

## CodeLanguage 值 API（本波次新增）

`grammar.ts` 逐条移植官方值 API（含 Realm 槽）：

| 官方导出（`CodeBlock/grammar.ts`） | Vue |
| --- | --- |
| `createCodeLanguage(options)` | ✅ `language={createCodeLanguage({name, identifiers, tokenize})}` |
| `CodeLanguage` / `CodeLanguageToken` / `CodeLanguageTokenize` / `CreateCodeLanguageOptions` | ✅ 同名类型 |
| `defineCodeLanguage` / `isCodeLanguage` / `codeLanguagePainter` / `isCustomCodeLanguage` / `sameCodeLanguage` / `languageLabel` / `languageKey` / `sameCodeLanguageList` / `listedLanguage` / `listedLanguageForFile` | ✅ 同名同签名（`defineCodeLanguage`、`isCodeLanguage` 等为内部/值 API，官方 index.ts 不导出，本组件同样不导出） |

- **Realm 槽逐字符一致**：官方 `sharedKey('code-language', 1)` 展开为
  `Symbol.for('@astryxdesign/core/code-language/v1')`，本仓库没有 `utils/sharedRealm`（不在本组件写入范围），
  `grammar.ts` 直接使用同一个 `Symbol.for` 键。因此本包创建的语言值**能被官方包识别**——
  `parity:dom` 把本包的 `graphql` 等值直接传给官方 React `CodeBlock`，32/32 一致（见验收）。
- `tokenizer.ts` 的 `language` 类型为 `CodeLanguageInput = string | CodeLanguage`（与官方一致）：
  grammar 语言值按 `WeakMap` 编译一次缓存；自定义 tokenize 语言同步执行
  （任意长度都不走异步首帧空白，官方 FR13），返回的绝对偏移 flat token 经
  `flatTokensToLines` 切成逐行相对偏移；`tokenizeAsync` / `tokenizeStreaming` 对自定义语言一次同步产出。
- `CodeBlock.vue` 等价官方 `useTokenLines` 的语言稳定化（`sameCodeLanguage`）：内联
  `createCodeLanguage({...})` 每次父级渲染换新对象时，painting 相同就沿用旧值，不重复 tokenize。

### 官方 9 个语言值模块（`CodeBlock/languages/*`）

| 模块 | 语言值 | `name` | `identifiers` | `fileExtensions` / `fileNames` | grammar 位置 |
| --- | --- | --- | --- | --- | --- |
| `languages/graphql.ts` | `graphql` | `graphql` | `graphql` `gql` | `graphql` `gql` / — | `cLike` + `#` 注释 + `$var` / `@constant` / `"""…"""` |
| `languages/java.ts` | `java` | `java` | `java` | `java` / — | `cLike` + `@constant` / `"""…"""` |
| `languages/lua.ts` | `lua` | `lua` | `lua` | `lua` / — | `cLike` + `[[…]]` 字符串 + `--[[…]]` / `--` 注释 |
| `languages/objective-c.ts` | `objectiveC` | `objective-c` | `objective-c` `objc` `m` `mm` | `m` `mm` / — | `cLike(CPP_WORDS + ObjC 词)` + `#directive` / `@"…"` / `@word` |
| `languages/powershell.ts` | `powershell` | `powershell` | `powershell` `ps1` `pwsh` | `ps1` `psm1` `psd1` / — | `cLike` + `<#…#>` 注释 / `$var` / `Verb-Noun` / `-param` |
| `languages/ruby.ts` | `ruby` | `ruby` | `ruby` `rb` | `rb` `rake` `gemspec` / `Gemfile` `Rakefile` | `cLike` + `:symbol` / `@ivar` `@@cvar` `$global` + `#` 注释 |
| `languages/thrift.ts` | `thrift` | `thrift` | `thrift` | `thrift` / — | `cLike`，注释为 `/*…*/` `//…` `#…` 三种 |
| `languages/toml.ts` | `toml` | `toml` | `toml` | `toml` / — | 手写 grammar（`[table]` tag / property / 多行字符串 / number / `=`） |
| `languages/dockerfile.ts` | `dockerfile` | `dockerfile` | `dockerfile` `docker` | `dockerfile` / `Dockerfile` `Containerfile` | 手写 grammar（行首指令 keyword / `AS` / `$var` / 字符串 / number） |

**语言值导入路径**：

- 官方：`@astryxdesign/core/CodeBlock/languages/<path>`（9 个子路径）。
- 本仓库：`@syntrofic/core/CodeBlock/languages/<path>`。`packages/core/package.json#exports` 的
  `"./*" → "./src/components/*/index.ts"` 通配符要求目录形式，因此每个语言值在官方扁平文件之外
  另有一个 `languages/<name>/index.ts` shim（`export * from '../<name>'`，转发同一模块对象，不复制值）。
  包内（测试 / fixtures）直接用相对路径 `./languages/<name>`。
- 语言值**不**由 `CodeBlock/index.ts` 导出（官方 `CodeBlock/index.ts` 也不导出，它们各自是子路径模块）。

## 语法高亮

- 移植官方 `tokenizer.ts` + `grammar.ts`：逐行 token 化，token 带**行内相对偏移**；
  与 `defaultType` 同色的 token 被省略（由 `<code>` 的基础色承担）。
- 渲染形态取**官方 SSR 的 span 路径**（官方在 SSR / 无 CSS Highlight API 时走 span）：
  一行内是「裸文本节点 + `astryx-token-<type> xds-token-<type>` span」交替，
  **不额外包 span**（这是 parity:dom 能逐节点一致的关键）。
- 空行/空内容输出官方同款 U+200B 占位（`\u200b`）。
- 行号列宽用官方动态内联变量：`--_codeblock-gutter-width: <最大行号位数>ch`。
- 超过 2000 字符（`SYNC_TOKENIZE_THRESHOLD`）的代码与官方一致：首帧同步 tokenize 为空，
  客户端挂载后 `tokenizeAsync`（每 ~800 字符让出主线程）补齐；SSR 首屏无 token span。
  `createCodeLanguage` 的自定义语言例外：任意长度都同步出 token（官方 FR13）。
- 公开 API：`index.ts` 导出官方 tokenizer 的 `tokenize` / `tokenizeAsync` / `tokenizeStreaming` /
  `flatTokensToLines` / `SYNC_TOKENIZE_THRESHOLD` 及 `SyntaxToken` / `TokenLine` 类型。
  另外以 **`@internal`** 形式导出 fence/diff 纯函数 `parseFenceLanguage` / `splitDiffLines` /
  `diffLineKind` / `fileHeaderLines`（官方把它们导出在 `CodeBlock/tokenizer.ts`、官方
  `CodeBlock/index.ts` 未再导出；官方 `Markdown.tsx` 直接 import tokenizer 使用）。
  Markdown 的围栏语言分层已改为复用这些函数，因此它们不是稳定的第三方公开 API。

### 语言覆盖

| 来源 | 标识符 | 状态 |
| --- | --- | --- |
| 无 grammar（纯文本） | `plaintext`（默认）、`text`、以及任意未登记标识符 | ✅ 无 token span |
| 官方内建 JS 家族 | `typescript` `javascript` `tsx` `jsx` `ts` `js` | ✅ |
| JSON | `json` | ✅ |
| 标记语言 | `html` `xml` `svg` | ✅ |
| 样式 | `css` `scss` `less` | ✅ |
| Python | `python` `py` | ✅ |
| Shell | `bash` `sh` `zsh` `shell` | ✅ |
| PHP / Hack | `php` `hack` | ✅ |
| YAML / Markdown | `yaml` `yml` `markdown` `md` | ✅ |
| C / C++ | `c` `h` `cpp` `c++` `cc` `cxx` `hpp` `hh` | ✅ |
| SQL / Rust / Kotlin / Swift / Go | `sql` `rust` `rs` `kotlin` `kt` `kts` `swift` `go` `golang` | ✅ |
| 官方 `CodeBlock/languages/*` 语言值 | `graphql` `java` `lua` `objective-c` `powershell` `ruby` `thrift` `toml` `dockerfile` | ✅ 本波次（9 个模块 + `createCodeLanguage`） |

即：官方 `CodeBlock` 的全部字符串标识符（22 个 grammar / 41 个标识符）+ 9 个 `CodeLanguage`
语言值 + 自定义语言 API 均已覆盖；字符串标识符**不会**按language value 的 `identifiers` 解析（官方 FR12），
例如 `language="graphql"` 仍是纯文本，`language={graphql}` 才高亮。

### token → CSS 类 → 令牌映射

| token type | DOM class | CSS 声明 | 令牌 |
| --- | --- | --- | --- |
| keyword | `astryx-token-keyword xds-token-keyword` | `color` | `--color-syntax-keyword` |
| string | `astryx-token-string xds-token-string` | `color` | `--color-syntax-string` |
| comment | `astryx-token-comment xds-token-comment` | `color` | `--color-syntax-comment` |
| number | `astryx-token-number xds-token-number` | `color` | `--color-syntax-number` |
| function | `astryx-token-function xds-token-function` | `color` | `--color-syntax-function` |
| type | `astryx-token-type xds-token-type` | `color` | `--color-syntax-type` |
| tag | `astryx-token-tag xds-token-tag` | `color` | `--color-syntax-tag` |
| attribute | `astryx-token-attribute xds-token-attribute` | `color` | `--color-syntax-attribute` |
| property | `astryx-token-property xds-token-property` | `color` | `--color-syntax-property` |
| operator | `astryx-token-operator xds-token-operator` | `color` | `--color-syntax-operator` |
| constant | `astryx-token-constant xds-token-constant` | `color` | `--color-syntax-constant` |
| punctuation | `astryx-token-punctuation xds-token-punctuation` | `color` | `--color-syntax-punctuation` |
| variable | `astryx-token-variable xds-token-variable`（多数语言是 `defaultType`，通常不落 span） | `color` | `--color-syntax-variable` |
| 行背景 / diff | `data-diff="added\|removed\|header"` | `background-color` | `--color-syntax-added` / `-removed` / `-diff-header` |
| diff marker | `[data-diff-marker]` + `__diff-marker--added\|removed` | `color` | `--color-syntax-added-marker` / `-removed-marker` |

令牌兜底（`syntaxTokenDefaults` 的 19 个变量）与官方 `highlightStyles.ts` 的注入内容
逐条镜像到 `codeblock-extra.css` 的 `@layer astryx-base :root {}`：主题未包裹时也有颜色，
主题的 `astryx-theme` 层与无层应用 CSS 都能覆盖它。9 个语言值的 grammar 只产出上表已存在的
token type（`comment` / `keyword` / `string` / `number` / `function` / `type` / `constant` /
`variable` / `operator` / `punctuation` / `tag` / `property`），**不新增 CSS 声明面**
（parity:css 仍为 keys 46 · ⚠️3 · ❌0）。

## DOM 契约

- `<pre class="astryx-code-block" data-size data-language data-container>` + width 动态 CSS 变量；
  `data-language` = `languageKey(language)`（字符串本身，或语言值的第一个 identifier）；
- header：`astryx-code-block-header`（`data-size/language/container`）> `astryx-code-block__header` >
  `astryx-code-block-title`（header 文案 = `title` + `' — '` + languageLabel；languageLabel =
  `languageLabel(language)`，字符串本身或语言值的 `name`）+ `__header-controls`；
- viewport：`dir="ltr" role="group" aria-label={languageLabel ?? "Code"}` +
  `data-scroll-axis="both"` / `data-scroll-inline-start|end="true"` / `data-scroll-block-start|end="true"` +
  内联 overflow 变量；
- 代码：`<div data-scroll-content>` > `<code>`（行号时内联 `--_codeblock-gutter-width`）> 每行
  `<div data-line="{n}">` > （diff 时先 `<span data-diff-marker>`）> `<span dir="auto">` >
  裸文本 / `astryx-token-*` span 交替；
- diff 行额外带 `data-diff="added|removed|header"`（context 不输出该属性）；
- Copy：IconButton（`.astryx-code-block-copy-button`，`aria-label` = Copy code / Copied）。

## 与官方 `CodeBlock/index.ts` 导出面对照

| 官方导出 | Vue |
| --- | --- |
| `CodeBlock` / `CodeBlockProps` | ✅ |
| `createCodeLanguage` / `CodeLanguage` / `CodeLanguageToken` / `CodeLanguageTokenize` / `CreateCodeLanguageOptions` | ✅ |
| `Code` / `CodeProps` / `CodeColor` / `CodeSize`（官方从 `../Code` re-export） | ✅ 本波次补齐 |
| `tokenize` / `tokenizeAsync` / `tokenizeStreaming` / `flatTokensToLines` / `SYNC_TOKENIZE_THRESHOLD` / `SyntaxToken` / `TokenLine` | ✅ |
| `applyHighlightRangesChunked` / `applyHighlightRangesBatch` / `applyHighlightRangesFlat` / `cleanupRanges` | ❌ TEMP-PENDING（CSS Highlight API 子系统） |
| `ensureHighlightStyles` / `TOKEN_TYPES` | ❌ TEMP-PENDING（同上；颜色静态化在 `codeblock-extra.css`） |

另有 `@internal` 导出（官方 `tokenizer.ts` 有、官方 `index.ts` 没有）：`parseFenceLanguage` /
`splitDiffLines` / `diffLineKind` / `fileHeaderLines` / `DiffLineKind`，供本包 Markdown 复用。

## 键盘 / ARIA 对照

| 官方行为 | Vue 版 |
| --- | --- |
| viewport `role="group"` + 语言名 aria-label；溢出时进入 Tab 序（focus ring 内缩） | 契约属性 ✅；动态 Tab stop 未移植（无测量） |
| Copy 按钮 label 随状态切换（Copy code / Copied / Copy failed） | ✅ 切换 Copy code ↔ Copied（失败文案未移植） |
| 可折叠 header：点击/Enter/Space 折叠，`aria-expanded`/`aria-controls` | 点击折叠 ✅；键盘处理与 aria-expanded 未移植 |
| `startLineNumber` / `highlightLines` 使用文件坐标 | ✅ data-line / 行背景 |

## 偏差 / TEMP-PENDING（重要）

| 项 | 说明 |
| --- | --- |
| **CSS Highlight API / `highlightMode` 未移植** | 官方 `highlightMode='auto'` 在支持 `CSS.highlights` 的浏览器走 range 模式（DOM 只有文本节点，`::highlight()` 着色）；本实现固定走官方 SSR 的 span 路径（等价 `highlightMode='spans'`），视觉颜色一致，DOM 取 span 形态。`applyHighlightRanges*` / `ensureHighlightStyles` / `TOKEN_TYPES` 未导出。 |
| **`tokenizer` prop / `syntaxTheme` 未移植** | 已废弃的自定义 tokenizer 回调与 `<SyntaxTheme>` 主题覆盖未接；自定义语言请用 `createCodeLanguage`（本波次已支持），语法颜色只取主题级 `--color-syntax-*`。 |
| **`codeLanguages` 列表 API 未移植** | 官方 Markdown/RichText/DiffViewer 的 `codeLanguages` 列表（`listedLanguage` / `listedLanguageForFile` 提供查找）在 `grammar.ts` 已实现，但本仓库 Markdown 尚未消费该 prop（见 `docs/parity/Markdown.md`）。 |
| **Realm 槽实现形态** | 官方经 `utils/sharedRealm.sharedKey`；本仓库没有该 util 目录（不在本组件写入范围），`grammar.ts` 内联同一个 `Symbol.for` 键，运行时互认行为一致。 |
| **useScrollableArea 未移植** | 尺寸测量 / 动态 Tab stop / scroll edge fade 未实现；SSR 契约属性与 overflow 声明照抄，实体滚动由原生 overflow 承担。 |
| **Copy 按钮细节** | 官方用 IconButton + ComponentIcon 插槽 + tooltip（Copy→Copied 文案）；当前 tooltip 与 icon 状态切换未移植，label 已切换。 |
| **折叠动画细节** | collapse grid CSS 已转写，但模板尚未包 collapse grid 容器（折叠只切 chevron 状态，body 未隐藏）；Enter/Space 键盘、`aria-expanded`/`aria-controls` 未接。 |
| **`content-visibility` 行分块** | 官方 >100 行按 20 行分块 + `contain-intrinsic-block-size` 优化；本实现逐行渲染。 |

## 示例

```vue
<CodeBlock code="const a = 1;" language="ts" title="demo.ts" />
<CodeBlock :code="diff" is-diff has-line-numbers :start-line-number="10" :highlight-lines="[11]" />
```

```vue
<script setup lang="ts">
import {CodeBlock, createCodeLanguage} from '@syntrofic/core/CodeBlock';
import {graphql} from '@syntrofic/core/CodeBlock/languages/graphql';

// 官方语言值：标签显示 graphql，data-language 反射第一个 identifier
const zig = createCodeLanguage({
  name: 'zig',
  identifiers: ['zig'],
  tokenize: code => [{type: 'keyword', start: 0, end: Math.min(2, code.length)}],
});
</script>

<template>
  <CodeBlock :code="schema" :language="graphql" />
  <CodeBlock code="const x = 1;" :language="zig" />
</template>
```

## 验收

```
vitest run CodeBlock Markdown      ✅ 64 用例（CodeBlock 34：含 9 语言值 tokenize 用例 / createCodeLanguage /
                                   sameCodeLanguage / 自定义语言同步 + 长代码 / diff 语言值 / 导出面对照 +
                                   Markdown 30）
parity:dom CodeBlock Markdown     ✅ CodeBlock 32/32（新增 9 语言值 + diff 语言值 + createCodeLanguage）+ Markdown
parity:css CodeBlock              keys 46 · ✅43 · ⚠️3（width 动态值 / collapseGrid 占位）×0 ❌
audit:contract                    ❌ 0 阻塞项
```

## 一致性

# CodeBlock 一致性报告

- 官方来源：`src/CodeBlock/CodeBlock.tsx`（1435 行）、`tokenizer.ts`（799 行）、`grammar.ts`（300 行）、
  `highlightRanges.ts`（467 行）、`highlightStyles.ts`（122 行）、`languages/`（9 个语言值模块）、`CodeBlock.doc.mjs`
- Vue 实现：`packages/core/src/components/CodeBlock/`
- 结论：DOM ✅（含语法高亮 span / diff / 行号 / 空行占位 / **CodeLanguage 语言值**，32/32 fixtures）/
  样式 ✅（3 ⚠️，均为既有已登记项）/ 行为 ✅（plaintext + 内建 grammar + 9 个官方语言值 + `createCodeLanguage` 自定义语言）；
  **CSS Highlight API（range 模式）仍为 TEMP-PENDING（G26：range 高亮子系统）**
- 覆盖：fixtures 32 条（原有 21 条：plaintext 默认、多行、language=text、title+language、title-only、
  no-language-label、container=section、size=sm、width=100%、isWrapped、class、js/ts/tsx/json/bash/python
  高亮、js+行号、js 空行占位、diff-js、diff-plaintext；新增 11 条：9 个官方语言值
  `graphql`/`java`/`lua`/`objective-c`/`powershell`/`ruby`/`thrift`/`toml`/`dockerfile`、
  `diff + graphql` 语言值、`createCodeLanguage` 自定义语言）

## 语法高亮

### 实现

- `grammar.ts`：官方 pattern 构造器（`cLike` / `keywords` / `NUMBER` / `DOUBLE_QUOTED` /
  `SINGLE_QUOTED` / `BLOCK_COMMENT` / `LINE_COMMENT` / `HASH_COMMENT` / `CALL` / `TYPE_NAME` /
  `OPERATOR` / `PUNCTUATION` / `DIRECTIVE` / `C_WORDS` / `CPP_WORDS`）逐条照抄。
- `tokenizer.ts`：官方 tokenizer 逐条照抄——`language: CodeLanguageInput = string | CodeLanguage`、
  anchored 正则编译、pattern 顺序、`defaultType` 省略、逐行相对偏移、diff 分层
  （`parseFenceLanguage` / `splitDiffLines` / `diffLineKind` / `fileHeaderLines`）、
  同步/异步/流式 tokenize、flat→per-line 转换、`SYNC_TOKENIZE_THRESHOLD=2000`。
- `CodeBlock.vue`：官方 `buildSpanLine` 的等价实现（token 段包 span，其余裸文本；空行 U+200B），
  官方 `useTokenLines` 的同步/异步两段行为（长代码首发空 token，客户端 `tokenizeAsync` 补齐；
  自定义语言任意长度同步），以及官方 `languageLabel` / `languageKey` / `sameCodeLanguage` 的语言值语义。
- `codeblock-extra.css`：官方 `highlightStyles.ts` 的 `:root` 令牌兜底 + `.astryx-token-*` 颜色规则
  静态化（SSR 无 JS 注入场景），复用已 vendor 的 `--color-syntax-*` 令牌。
- `index.ts` 以 `@internal` 导出 `parseFenceLanguage` / `splitDiffLines` / `diffLineKind` /
  `fileHeaderLines`（官方 `tokenizer.ts` 导出、官方 `index.ts` 未导出）：官方 Markdown 的 code
  分支直接 import tokenizer 消费它们，Vue Markdown 也改为复用，消除其本地 `fenceLanguage()` 偏差。

### 语言覆盖

| 类别 | 标识符 | 状态 |
| --- | --- | --- |
| 纯文本 | `plaintext`（默认）、`text`、未登记标识符 | ✅ 无 token span |
| JS 家族 | `typescript` `javascript` `tsx` `jsx` `ts` `js` | ✅ |
| JSON / 标记 / 样式 | `json`；`html` `xml` `svg`；`css` `scss` `less` | ✅ |
| Python / Shell | `python` `py`；`bash` `sh` `zsh` `shell` | ✅ |
| PHP / Hack / YAML / Markdown | `php` `hack`；`yaml` `yml`；`markdown` `md` | ✅ |
| C 家族 | `c` `h`；`cpp` `c++` `cc` `cxx` `hpp` `hh` | ✅ |
| SQL / Rust / Kotlin / Swift / Go | `sql`；`rust` `rs`；`kotlin` `kt` `kts`；`swift`；`go` `golang` | ✅ |
| 官方 `CodeBlock/languages/*` 语言值 | `graphql` `java` `lua` `objective-c` `powershell` `ruby` `thrift` `toml` `dockerfile` | ✅ 本波次 |

即：**官方 `tokenizer.ts` 的全部内建字符串标识符（22 个 grammar / 41 个标识符）+ 9 个
`CodeLanguage` 语言值 + `createCodeLanguage` 自定义语言 API 均已全量移植**；单测对每个字符串
标识符与每个语言值都有「必命中 token」样本。

## CodeLanguage 值 API（本波次交付）

### 实现（`grammar.ts`）

逐条移植官方 `grammar.ts` 的值 API：`CodeLanguage` / `CodeLanguagePainter` /
`CodeLanguageToken` / `CodeLanguageTokenize` / `CreateCodeLanguageOptions` 类型，
`makeLanguage` / `defineCodeLanguage` / `createCodeLanguage` / `isCodeLanguage` /
`codeLanguagePainter` / `isCustomCodeLanguage` / `sameCodeLanguage` / `languageLabel` /
`languageKey` / `sameCodeLanguageList` / `listedLanguage` / `listedLanguageForFile`。

- **Realm 槽**：官方 `sharedKey('code-language', 1)` = `Symbol.for('@astryxdesign/core/code-language/v1')`。
  本仓库没有 `utils/sharedRealm`（不在本组件写入范围），`grammar.ts` 内联同一个 `Symbol.for` 键，
  语言值对象带同一个符号标记。这带来可验证的跨包互认：parity:dom 把**本包**创建的 `graphql`
  等语言值直接传给**官方 React** `CodeBlock`，官方 `isCodeLanguage`/`codeLanguagePainter` 按符号
  识别并编译同一 grammar，DOM 逐节点一致（fixtures 32/32）。
- **tokenizer 解析**（`tokenizer.ts`）：`resolveLanguage` 对语言值走 `WeakMap` 缓存
  （grammar 值编译一次），`customTokens` 对 `createCodeLanguage` 的自定义语言同步执行
  `tokenize` 并把绝对偏移 flat token 经 `flatTokensToLines` 切行；`tokenize` /
  `tokenizeAsync` / `tokenizeStreaming` 都在入口先尝试自定义语言（异步/流式对自定义语言一次同步产出）。
- **FR12**：字符串标识符只选择内建 grammar，**不**按语言值的 `identifiers` 解析——
  `language="graphql"` 仍是纯文本，`language={graphql}` 才高亮（单测覆盖）。
- **FR13**：自定义语言任意长度都同步出 token（无异步首帧空白）；`CodeBlock.vue` 用
  `isCustomCodeLanguage` 跳过异步路径，并用 `sameCodeLanguage` 稳定内联语言值、避免重复 tokenize。
- **标签/反射**：header 标签 = `languageLabel()`（字符串本身 / 值的 `name`）；`data-language` =
  `languageKey()`（字符串本身 / 值的第一个 identifier）。9 个官方语言值的第一个 identifier
  都等于其 `name`；`createCodeLanguage` 自定义语言可以不同（fixture `custom-language-zig`：
  `name: 'Zig'` → 标签 `Zig`，`data-language="zig"`）。

### 9 个语言值模块（逐字段与官方一致）

| 模块（官方扁平路径） | 导出值 | `name` | `identifiers` | `fileExtensions` / `fileNames` |
| --- | --- | --- | --- | --- |
| `languages/graphql.ts` | `graphql` | `graphql` | `graphql` `gql` | `graphql` `gql` / — |
| `languages/java.ts` | `java` | `java` | `java` | `java` / — |
| `languages/lua.ts` | `lua` | `lua` | `lua` | `lua` / — |
| `languages/objective-c.ts` | `objectiveC` | `objective-c` | `objective-c` `objc` `m` `mm` | `m` `mm` / — |
| `languages/powershell.ts` | `powershell` | `powershell` | `powershell` `ps1` `pwsh` | `ps1` `psm1` `psd1` / — |
| `languages/ruby.ts` | `ruby` | `ruby` | `ruby` `rb` | `rb` `rake` `gemspec` / `Gemfile` `Rakefile` |
| `languages/thrift.ts` | `thrift` | `thrift` | `thrift` | `thrift` / — |
| `languages/toml.ts` | `toml` | `toml` | `toml` | `toml` / — |
| `languages/dockerfile.ts` | `dockerfile` | `dockerfile` | `dockerfile` `docker` | `dockerfile` / `Dockerfile` `Containerfile` |

每个模块的 grammar 规则按官方源码逐条翻译（`cLike` 的 comments/extra/字符串/number/关键字/
调用/类型/操作符/标点顺序不变；`graphql` 的 `#` 注释、`objectiveC` 的 `@` 前缀、`lua` 的
`[[…]]` 与 `--[[…]]`、`powershell` 的 `<#…#>` / `Verb-Noun` / `-param`、`ruby` 的
`:symbol` / `@ivar`、`thrift` 三种注释、`toml` 的 table/property、`dockerfile` 的行首指令均照抄）。
语言值只产出既有 token type，不改变 CSS 声明面（parity:css 与移植前一致）。

### 子路径导出

官方：`@astryxdesign/core/CodeBlock/languages/<path>`（9 个子路径）。本仓库：
`@syntrofic/core/CodeBlock/languages/<path>`。`packages/core/package.json#exports`（Lead 维护）的
`"./*": "./src/components/*/index.ts"` 通配符要求**目录形式**，因此在官方扁平文件
`languages/<name>.ts` 之外增加 `languages/<name>/index.ts` shim（`export * from '../<name>'`，
转发同一模块对象，不产生第二份语言值）。包内测试/fixtures 使用相对路径 `./languages/<name>`。
语言值不进入 `CodeBlock/index.ts`（官方 index.ts 同样不导出它们）。

## 导出面对照（官方 `CodeBlock/index.ts`）

| 官方导出 | Vue | 备注 |
| --- | --- | --- |
| `CodeBlock` / `CodeBlockProps` | ✅ | |
| `createCodeLanguage` | ✅ | 值 API |
| `CodeLanguage` / `CodeLanguageToken` / `CodeLanguageTokenize` / `CreateCodeLanguageOptions` | ✅ | 类型 |
| `Code` / `CodeProps` / `CodeColor` / `CodeSize` | ✅ | 官方从 `../Code` re-export；本波次补齐 |
| `tokenize` / `tokenizeAsync` / `tokenizeStreaming` / `flatTokensToLines` / `SYNC_TOKENIZE_THRESHOLD` | ✅ | |
| `SyntaxToken` / `TokenLine` | ✅ | 类型 |
| `applyHighlightRangesChunked` / `applyHighlightRangesBatch` / `applyHighlightRangesFlat` / `cleanupRanges` | ❌ | **TEMP-PENDING（G26：CSS Highlight API range 高亮子系统未移植）** |
| `ensureHighlightStyles` / `TOKEN_TYPES` | ❌ | 同上；颜色已静态化在 `codeblock-extra.css` |

另有本仓库 `@internal` 导出（官方 `tokenizer.ts` 有、官方 `index.ts` 无）：
`parseFenceLanguage` / `splitDiffLines` / `diffLineKind` / `fileHeaderLines` / `DiffLineKind`，
供 Markdown 复用。

### token → DOM → CSS → 令牌映射

| token type | DOM class（官方同时输出 `xds-token-*` 别名） | CSS | 令牌 |
| --- | --- | --- | --- |
| keyword | `astryx-token-keyword` | `color` | `--color-syntax-keyword` |
| string | `astryx-token-string` | `color` | `--color-syntax-string` |
| comment | `astryx-token-comment` | `color` | `--color-syntax-comment` |
| number | `astryx-token-number` | `color` | `--color-syntax-number` |
| function | `astryx-token-function` | `color` | `--color-syntax-function` |
| type | `astryx-token-type` | `color` | `--color-syntax-type` |
| tag | `astryx-token-tag` | `color` | `--color-syntax-tag` |
| attribute | `astryx-token-attribute` | `color` | `--color-syntax-attribute` |
| property | `astryx-token-property` | `color` | `--color-syntax-property` |
| operator | `astryx-token-operator` | `color` | `--color-syntax-operator` |
| constant | `astryx-token-constant` | `color` | `--color-syntax-constant` |
| punctuation | `astryx-token-punctuation` | `color` | `--color-syntax-punctuation` |
| variable | `astryx-token-variable`（多数语言的 `defaultType`，通常不落 span） | `color` | `--color-syntax-variable` |
| diff 行 | `data-diff="added\|removed\|header"` | `background-color` | `--color-syntax-added` / `-removed` / `-diff-header` |
| diff marker | `[data-diff-marker]` + `__diff-marker--added\|removed` | `color` | `--color-syntax-added-marker` / `-removed-marker` |

`--color-syntax-*` 共 19 个（含 14 个 token 色 + 5 个 diff 槽）的兜底值与官方
`syntaxTokenDefaults` 逐条一致（`var(--color-text-*)` / `color-mix(...)`），放在
`@layer astryx-base` 的 `:root`；主题 `astryx-theme` 层与无层应用 CSS 均可覆盖。

## 与官方 DOM 对比结论

- **SSR 两侧都走 span 路径**：官方 `highlightMode='auto'` 在 `typeof CSS === 'undefined' ||
  !('highlights' in CSS)` 时选择 spans；Node/SSR 与无 Highlight API 环境即此分支。因此
  parity:dom 的官方基线就是 `astryx-token-*` span DOM，Vue 逐节点一致（32/32）。
- **语言值 DOM 契约**：两侧用同一份 fixtures 模块对象；官方 React 侧按 Realm 符号识别本包语言值，
  header 标签 / `data-language` / token span 全部逐节点一致（9 个官方语言值 + custom language fixture）。
- 关键细节：一行内的**裸文本节点不可多包 span**（官方 token 之间的空白/`defaultType`
  标识符是裸文本），空行/空内容渲染 **U+200B**，diff 行额外 `data-diff`、marker 是
  **行内容 span 的兄弟节点**且带空属性 `data-diff-marker`——这些都已按官方 SSR 对齐。
- 官方类名 `xds-token-<type>` 是 `astryx-token-<type>` 之外的官方别名（parity 归一化保留普通
  类名），Vue 同样输出，保证 DOM class 集合逐字符一致。
- 浏览器端差异：官方在支持 `CSS.highlights` 的浏览器（Safari 除外）走 range 模式，DOM 无
  token span、由 `::highlight()` 着色；本实现固定 span 路径。视觉颜色一致，DOM 契约取
  SSR/无 API 的 span 形态（见上方 range 高亮缺口）。

## 验收数字

```
vitest run CodeBlock Markdown                 ✅ 64 tests（CodeBlock 34 · Markdown 30）
parity:dom CodeBlock Markdown                 ✅ CodeBlock 32/32 + Markdown 34/34（共 66/66）· 组件 2/2
parity:css CodeBlock                          keys 46 · ✅43 · ⚠️3 · ❌0 · 占位 2 · 多余属性 0
audit:contract                                ✅ ❌ 0 阻塞项
```

CodeBlock 34 个用例 = 既有 23 个（SSR 结构 / header / viewport 契约 / Copy / 折行行号 / diff /
tokenize 内建 41 标识符等）+ 本波次 11 个：9 语言值元数据、9 语言值 tokenize、FR12 字符串隔离、
`createCodeLanguage` flat→per-line、`sameCodeLanguage`、自定义语言 async/streaming、
语言值 SSR 标签与 `data-language`、graphql 值/字符串对比、diff 语言值 label、
自定义语言长代码同步 token、`index.ts` 导出面对照。

## 已登记偏差

- ⚠️ `width` 动态值（官方 spec 为 `value` / 条件表达式）：Vue 用「类 + 内联
  `--astryx-code-block-width/-min-width/-max-width`」复刻（ADR-4）；parity:dom 归一化后内联变量
  值/数量与官方一致。
- ⚠️ `collapseGrid` / `collapseGridCollapsed`（2 条占位）：collapse grid 的 CSS 声明已转写，
  但模板尚未包 collapse grid 容器（折叠当前只切 chevron 状态，body 未真正隐藏）——既有偏差，
  非本波次范围。
- diff 行背景（data-diff）与 marker 颜色用内部类/属性选择器实现，与官方 StyleX 原子类的
  声明集合一致（parity:css ✅），选取器形态不同不影响视觉/DOM 契约。
- Realm 槽实现形态：官方经 `utils/sharedRealm.sharedKey`，本仓库内联同一个 `Symbol.for` 键
  （运行时互认一致；见上）。
- 语言值子路径：官方扁平文件 + `package.json` 显式子路径；本仓库靠 `./*` 目录通配符 +
  `languages/<name>/index.ts` shim（同一模块对象，语义一致；见上）。

## 未覆盖 / 后续（GAP 依赖见 docs/09）

- **CSS Custom Highlight API（`highlightMode='auto'|'ranges'`）**：range 模式、`::highlight()`
  规则、`applyHighlightRanges*`、`ensureHighlightStyles`/`TOKEN_TYPES` 未移植；固定 span 路径。
  这些是官方 `CodeBlock/index.ts` 仍未对齐的导出项（`Code` / `createCodeLanguage` 已补齐）。
- **`tokenizer` prop（已废弃）与 `syntaxTheme`**：未移植；语法颜色仅取主题级 `--color-syntax-*`。
  自定义 tokenizer 场景请改用 `createCodeLanguage`（官方 codemod 的等价改写，本波次已支持）。
- **`codeLanguages` 语言值列表**：`grammar.ts` 已实现 `listedLanguage` / `listedLanguageForFile` /
  `sameCodeLanguageList`，但本仓库 Markdown/RichText/DiffViewer 尚未暴露 `codeLanguages` prop
  （Markdown 的围栏语言分层已复用本目录 `parseFenceLanguage` + legacy 语言投影，
  详细对照见 `docs/parity/Markdown.md` §5）。
- **`useScrollableArea`**：尺寸测量 / 动态 Tab stop / scroll edge fade 未实现；SSR 契约属性与
  overflow 声明照抄，实体滚动由原生 overflow 承担。
- **Copy 按钮细节**：tooltip 与 icon 状态切换未移植（label 已切换）；**折叠**：Enter/Space
  键盘、`aria-expanded`/`aria-controls`、collapse grid body 隐藏未接（既有）。
- **长列表性能**：官方 >100 行按 20 行分块 + `contain-intrinsic-block-size`；本实现逐行渲染。

---

## RTL（Wave 9）

- 折叠 chevron 对齐官方 `rtlStyles.mirror`（官方把 mirror 放在 chevron 外层 span，
  内层 Icon 负责 `rotate(90deg)`；两者都是 `transform`，不能合并）：
  `.astryx-code-block__collapse-chevron:is([dir='rtl'] *) { transform: scaleX(-1) }`。
- 审计：`i18n/rtlWiring.test.ts`。

---

## L5 收口补充（Wave 10，由 Markdown owner 记录）

1. **`<pre>` 模板空白根因**（w10-l5-size 修复，记录以便追溯）：Vue 编译器在 `<pre>` 子树保留
   模板缩进空白，`white-space: pre/pre-wrap` 使其渲染为真实文本行（title 20px→60px、header
   44→76、整块 +~272px）。现 header / corner cluster / line 内容都用函数式组件 `h()` 构造，
   `<pre>` 内不再有文本节点。`parity:visual CodeBlock` 32/32 ✅（0.000%）。
2. **Copy 按钮颜色级联**（Markdown owner 修复）：官方 `styles.copyButton` 是 Button 的 xstyle
   （`color: var(--color-syntax-comment)`，编译后提权类压过 ghost 变体自带的 color）。Vue 侧
   `.astryx-code-block-copy-button`（0,1,0）被共享 `.astryx-button[data-variant='ghost']`
   （0,2,0）压掉，Vue 计算色 `rgb(0,0,0)` vs 官方 `rgb(82,82,82)`。按
   `docs/02-porting-conventions.md` §15 改为复合选择器
   `.astryx-code-block .astryx-code-block-copy-button`（0,2,0，且本组件样式表在 Button 之后）。
   注：CodeBlock 自身 32 条 fixtures 全部 `hasCopyButton:false`，该分支此前无 L5 覆盖；
   首个暴露者是 Markdown 的默认代码围栏，修复后 Markdown `code-fenced-*` 4 条从
   0.146%–0.26% → 0.000%。


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：32/32 fixtures ❌，全部「尺寸不符」，官方 400×46 而 Vue 400×286（高亮类差异率 2–6%）。

**根因（两类叠加）**

1. **Vue 模板空白 × `white-space: pre`**：官方 JSX 的 `<pre>` 子树没有空白文本节点；SFC 模板的
   换行/缩进（行内容里的 `<template v-for>`、header 的 `{{ headerTitle }}` 周围）在 `<pre>` 继承的
   `white-space: pre` 下变成**真实文本行**（行内容 20px→100px、title 20px→60px、整块 46px→286px+）。
2. **harness 缺官方运行时注入样式**：官方 `.astryx-token-*` 高亮颜色由 `ensureHighlightStyles()`
   在客户端 mount 时注入（不在 `dist/astryx.css`）；L5 的 React 侧只做 SSR、不跑 JS，官方截图
   因而全单色，与 Vue 侧静态分发的 token 颜色产生 2–6% 逐像素差（假差异）。

**修法**

- `CodeBlock.vue`：行内容/header/corner cluster 改用函数式组件（`h()`）精确构造，`<pre>` 内不再有会被
  `white-space: pre` 渲染的模板空白；view→content→code 三段模板标签收紧为同一行。
- 删除误加在 `.astryx-code-block__line-content` 上的 `content-visibility: auto`（官方只在 **≥100 行**的
  chunk 包装上用，且必须带内联 `contain-intrinsic-size`；错放到每行会让多行代码塌成 0 高）。
  同时补实现官方 `LINE_CHUNK_SIZE=20 / LINE_CHUNK_THRESHOLD=100` 的分块包装（`styles.lineChunk`）。
- `scripts/parity/parity-visual.mjs`：新增 `REACT_RUNTIME_STYLE_MODULES`（jsdom 调官方 dist 的
  `ensureHighlightStyles()` 收集注入 CSS），**只补注入 React 侧**；Vue 侧仍用自己的静态等价规则，
  这样两侧 token 颜色差异仍会被 L5 抓到。

**修复后**：32/32 ✅、最大差异率 0.000%；`parity:dom` 32/32 ✅；`parity:css` 0 ❌（lineChunk 已实现）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。