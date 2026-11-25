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
| `tokenizer`（已废弃）/ `highlightMode` / `syntaxTheme` | 旧 tokenizer 回调、范围或 span 渲染策略、实例语法主题 |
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

`highlightMode` 默认 `auto`，支持 CSS Highlight API 的非 Safari 浏览器在挂载后使用文本 Range。
`spans` 使用 token span，`ranges` 显式选择 Range 路径，diff 始终使用 span。
`syntaxTheme` 可按实例覆盖语法颜色，旧 `tokenizer` 回调仍可用并优先于语言 grammar。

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
| `applyHighlightRangesChunked` / `applyHighlightRangesBatch` / `applyHighlightRangesFlat` / `cleanupRanges` | ✅ |
| `ensureHighlightStyles` / `TOKEN_TYPES` | ✅ |

另有 `@internal` 导出（官方 `tokenizer.ts` 有、官方 `index.ts` 没有）：`parseFenceLanguage` /
`splitDiffLines` / `diffLineKind` / `fileHeaderLines` / `DiffLineKind`，供本包 Markdown 复用。

## 键盘 / ARIA 对照

| 官方行为 | Vue 版 |
| --- | --- |
| viewport `role="group"` + 语言名 aria-label；溢出时进入 Tab 序（focus ring 内缩） | 共享滚动状态控制测量与动态 Tab stop，粗指针显示溢出边缘淡化 |
| Copy 按钮 label 随状态切换（Copy code / Copied / Copy failed） | 本地化标签、提示与播报，成功和失败都有状态图标 |
| 可折叠 header：点击/Enter/Space 折叠，`aria-expanded`/`aria-controls` | 点击、Enter 与 Space 均可切换。折叠内容保留挂载并应用 inert |
| `startLineNumber` / `highlightLines` 使用文件坐标 | ✅ data-line / 行背景 |

## Vue 使用方式

使用 `end-content` 插槽或传入 Vue 渲染值可追加控件。组件模板 ref 通过 `el` 暴露对应的 `<pre>`。
Markdown 默认围栏渲染器使用同一个 CodeBlock 和复制控件。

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
