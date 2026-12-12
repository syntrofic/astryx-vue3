# CodeBlock 一致性报告

- 官方来源：`src/CodeBlock/CodeBlock.tsx`（1435 行）、`tokenizer.ts`（799 行）、`grammar.ts`（300 行）、
  `highlightRanges.ts`（467 行）、`highlightStyles.ts`（122 行）、`languages/`（9 个语言值模块）、`CodeBlock.doc.mjs`
- Vue 实现：`packages/core/src/components/CodeBlock/`
- 结论：DOM ✅（含语法高亮 span / diff / 行号 / 空行占位 / **CodeLanguage 语言值**，32/32 fixtures）/
  样式 ✅（3 ⚠️，均为既有已登记项）/ 行为 ✅（plaintext + 内建 grammar + 9 个官方语言值 + `createCodeLanguage` 自定义语言）。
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
| `applyHighlightRangesChunked` / `applyHighlightRangesBatch` / `applyHighlightRangesFlat` / `cleanupRanges` | ✅ | 浏览器 Range 注册与清理 |
| `ensureHighlightStyles` / `TOKEN_TYPES` | ✅ | 浏览器注册规则，SSR span 颜色继续由 `codeblock-extra.css` 提供 |

另有本仓库 `@internal` 导出（官方 `tokenizer.ts` 有、官方 `index.ts` 无）：
`parseFenceLanguage` / `splitDiffLines` / `diffLineKind` / `fileHeaderLines` / `DiffLineKind`，
供 Markdown 复用。

行号由编号行的 `::before` 从 `data-line` 读取。支持 CSS 替代文本时使用空读屏文本，旧浏览器保留普通行号。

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
- CSS Highlight API：`highlightMode="auto"` 挂载后按能力检测在支持的非 Safari 浏览器换成原生
  Range；`ranges` 显式渲染纯文本，支持 API 时注册颜色；`spans` 与 diff 使用 token span。
  Vue 保留 SSR 的初始路径直至挂载，以便水合匹配。Range 随 token、元素、代码或渲染模式变化清理并重建。
- `syntaxTheme` 是外层 SyntaxTheme 的简写。`tokenizer` 兼容旧调用，优先于语言 grammar，
  且其绝对偏移经同一 `flatTokensToLines` 逻辑切行。

## 历史验收数字（本次改动待统一验收）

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
- diff 行背景（data-diff）与 marker 颜色用内部类/属性选择器实现，与官方 StyleX 原子类的
  声明集合一致（parity:css ✅），选取器形态不同不影响视觉/DOM 契约。
- Realm 槽实现形态：官方经 `utils/sharedRealm.sharedKey`，本仓库内联同一个 `Symbol.for` 键
  （运行时互认一致；见上）。
- 语言值子路径：官方扁平文件 + `package.json` 显式子路径；本仓库靠 `./*` 目录通配符 +
  `languages/<name>/index.ts` shim（同一模块对象，语义一致；见上）。

## 最新源码接线

- Markdown 围栏消费显式 `codeLanguages` 与兼容语言值，共用 CodeBlock 的复制按钮。
- `useScrollableArea` 提供视口测量、动态 Tab 顺序和粗指针边缘淡化。
- 复制按钮接本地化提示、状态图标和成功或失败播报。折叠容器支持 Enter、Space 与
  `aria-expanded`/`aria-controls`，折叠时隐藏内容并设为 inert。
- 已核对源码与公开导出。浏览器上的复制反馈、滚动渐隐和折叠逐帧效果尚待核验。

---

## 本轮补核（core-markdown 代理）

- **Highlight API 复核**：`hasHighlightAPI()` / `isSafari()` 与官方逐字一致；
  `useRanges` 计算等价官方 `!useSpans`（`isDiff`/`'spans'`/`'auto'+无API/`'auto'+Safari`
  全部分支逐一对应）；range 模式下 `applyHighlightRangesChunked` 的 watch 清理
  （`onCleanup`）等价官方 `useEffect` 返回 cleanup；`ensureHighlightStyles` 在
  mount 时注入等价 `useInsertionEffect`。`highlightMode='ranges'` 在无 API 环境仍输出
  range 形态 DOM 但不应用高亮——与官方行为一致。
- **开发诊断补齐**：官方 `typeof code !== 'string'` → `devPropError('CodeBlock','code',…)`
  （CodeBlock.tsx L1066）；本轮在 `codeLines` computed（渲染期求值）补同款 throw。
- **跨范围 blocker（测试内旁路）**：`useComponentTranslator → translatingContext →
  i18n/resolve → composables barrel → useKeyboardHint → useComponentTranslator`
  的循环导入使 `useKeyboardHint` 模块体在半初始化 re-export 绑定上调用
  `registerEnglishFallback`（`TypeError: registerEnglishFallback is not a function`）。
  CodeBlock.test.ts 以先序 `import '../../composables/useKeyboardHint'` 旁路
  （安全求值序）；根治需 Lead 在共享文件断环（见测试文件 TEMP-WORKAROUND 注释）。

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
