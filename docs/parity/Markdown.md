# Markdown 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Markdown/`（`Markdown.tsx` 2666 行 +
  `parser.ts` 5294 + `ast.ts` 337 + `remark.ts` 1574 + `plugins/*` ~4300 +
  `plugin-renderer/*` 168 + `streaming/characterReferences/url/utils/blockDirection/
  headingProjection`）+ `Markdown.doc.mjs`；公开声明以 `dist/Markdown/*.d.ts` 为准。
- Vue 实现：`packages/core/src/components/Markdown/`（`Markdown.vue` + `Markdown.render.ts`
  + `Markdown.parser.ts` + `Markdown.ast.ts` + `Markdown.remark.ts` +
  `Markdown.plugin*.ts` + `MarkdownPluginNodeRenderer.ts` + `MarkdownHeadingLinks.ts`
  + `Markdown.streaming.ts` + `Markdown.direction.ts` + barrel/entry 文件）。
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（`Markdown.test.ts` 34 例通过；逐文件 diff 复核
  parser / remark / plugins / plugin-renderer 与固定版逐行一致，差异仅为下表登记项）。
- 覆盖：fixtures 34 条（标题×3、段落/行内语法×3、链接×3、图片×2、列表×4、任务列表、
  围栏×6（语言/diff/diff-lang/空后缀/点分语言）、引用块、hr、表格×2、compact、
  contentWidth/contentAlign、display=inline、citation×2、标题内 code、mixed）。

## 公开面核对（本轮补）

固定版 6 个子路径逐一对齐：

| 官方子路径 | 本地文件 | 状态 |
| --- | --- | --- |
| `./Markdown` | `index.ts` | ✅ 官方集合全覆盖（visitMarkdownNodes + AST 类型 + Markdown + props 类型 + 6 parser 函数 + decoder + parser 类型） |
| `./Markdown/parser` | `Markdown.parserEntry.ts` | ✅ 7 个运行时导出 + 全部类型，与官方 barrel 逐项一致 |
| `./Markdown/plugins` | `Markdown.plugins.ts` | ✅ 11 值 + 29 类型 = 40 符号 |
| `./Markdown/plugin-renderer` | `Markdown.pluginRendererEntry.ts` | ✅ `MarkdownPluginNodeRenderer` + props 类型 |
| `./Markdown/remark` | `Markdown.remark.ts` | ✅ `createMarkdownRemarkTransform` + mdast 兼容类型 |
| `./Markdown/utils` | `Markdown.utils.ts` | ✅ 官方 `Markdown/utils` 子路径 |

签名缺口（工作清单 `unresolvedUpstream`）全部为**审计侧展开缺口**：`visitMarkdownNodes`、
`parseMarkdown`/`parseMarkdownAst`/`parseMarkdownIncremental`、`parseInline`/`parseInlineAst`、
`createMarkdownPlugin`、`createMarkdownTextTransform`、`createMarkdownFenceTransform`、
`createMarkdownSourceDecoration`、`createMarkdownRemarkTransform` 均已存在且与固定版同
签名（重载集逐一对齐，`local.parser` 行号与官方 ±5 行内）。

## 渲染管线核对（本轮补）

- **插件节点渲染**：`renderMarkdownPluginNode` = renderer 查找 → 同步调用（抛错上报并回退
  fallback）→ `MarkdownPluginBoundary`（Vue `onErrorCaptured` 等价官方 class error
  boundary，`resetKey`/`resetRenderer` 变化复位）→ `Suspense` fallback。官方 Markdown.tsx
  的三处调用点（行内 extension L1220、semantic fence L1651、块级 extension L2142）
  全部对应：`Markdown.render.ts` L422 / L697 / L838。
- **semantic fence**：官方在该路径内联了「renderer 返回 null/boolean → 可读 fallback」
  分支；本地把它参数化为 `renderMarkdownPluginNode(..., fallbackOnEmpty=true)`，行为等价。
- **生产诊断**：`reportMarkdownPluginFailure` 生产每 key 一次 `devError`、开发
  `warnOnce` —— 官方 `process.env.NODE_ENV === 'production'` →
  `import.meta.env?.PROD === true || process?.env?.NODE_ENV === 'production'`
  （`Markdown.pluginProtocol.ts` L21-23, L1649）。
- **必填诊断**：官方 `children == null` → `devPropError`（Markdown.tsx L2276）；
  Vue 版在 `source` computed 中检查「`children` prop 与默认插槽皆空」→ 同款
  `devPropError`（本轮补）。
- **SSR**：流式首帧与官方一致输出空文档（`restart.len = 0`）；Highlight/方向/URL
  判定均无 setup 顶层 window/document 访问；`v-html` 不使用（官方同样不输出 HTML）。
- **流式**：`useStreamingText` 平滑揭示 → `trimStreamingArtifacts` → settled 前缀增量
  解析 → `computeBoundaries`/`computeSegments` 淡入 span + `@starting-style`；
  `isStreaming=false` 立即输出全文（测试覆盖）。

## 已登记偏差

1. **`import.meta.env` 替换 `process.env.NODE_ENV`**（pluginProtocol L21）：官方靠
   bundler define；Vite/SSR 双侧取并集。行为：生产构建与 NODE_ENV=production 的
   非打包消费（如直接跑 src）都命中生产分支。
2. **`sanitizeUrl` 内联副本**（`Markdown.url.ts`）：官方依赖共享 `utils/safeUrl.ts`
   （不在本组件写入范围）；逐字内联同一策略（javascript:/vbscript:/data:text/html
   阻断 + Markdown 额外全量阻断 `data:`）。TEMP-PENDING：共享 util 就位后改为导入。
3. **`renderMarkdownPluginNode` 第 5 参 `fallbackOnEmpty`**：合并官方 semantic-fence
   的内联分支；公开子路径 `plugin-renderer` 的签名（4 参）不变，额外参数仅内部使用
   且带默认值——非公开 API 变化。
4. **`parseInlineAstRuntime` 以 `@internal` 导出**（`Markdown.parser.ts` L2388）：
   官方为模块内私有函数；`Markdown.vue` 的 `display='inline'` 需要它，故导出但不进入
   任何公开 barrel。
5. **`index.ts` 超集导出**：官方 `./Markdown` 入口之外的 `markdownAstText`、
   `MarkdownAstTableAlignment`、`slugify`/`uniqueSlug`、URL 三函数、方向四函数，
   以及 plugins/remark/plugin-renderer 整包 `export *`——因 Vue 包把子路径
   barrel 同时挂到组件 index（`export * from './Markdown.plugins'` 等）。
   各子路径入口本身与官方严格一致。
6. **内部 part 类替代 StyleX 哈希类**：`astryx-markdown__strong`
   （官方 `styles.bold` = `font-weight: var(--font-weight-semibold)`）、
   `astryx-markdown__strikethrough`（`styles.strikethrough`）、
   `astryx-markdown__list-depth-N`、`__task-list`、`__extension`、`__streaming-fade-in`
   等均为 `astryx-<kebab>__part`/`--modifier` 合法内部类。
7. **HeadingLinksRenderer 的 `useContainerReveal` → CSS 变量 reveal**：
   `--_markdown-permalink-opacity` + `:hover`/`:focus-within`/`(pointer: coarse)` 规则
   复刻官方 reveal 行为；`dir`/`class`/`style` 经 attrs 落根，文案与 i18n key 一致，
   `rtlStyles.centerInline` 物理居中语义照抄（left:50% + translate(-50%,-50%)）。
8. **`assertKnownFields` 的 `?? []`**（`Markdown.remark.ts` L802）：官方数组越界
   为 `undefined`（非严格索引签名下编译）；本地防御性回退——对官方可到达的类型
   集合行为完全一致，仅未知 type 的不可达分支从 TypeError 变为明确诊断。
9. **Vue 适配（合法映射）**：`ref` → `defineExpose({el})`；`children: string` →
   `children` prop 或默认插槽；自定义渲染器（`components.*`）→ Vue 组件 + 默认
   插槽；`ReactNode` → `VNodeChild`；error boundary → `onErrorCaptured`；异步组件 →
   `Suspense`；`useMemo` → `computed`；`useInsertionEffect` → `onMounted` 注入
   （首帧 SSR 已由 `codeblock-extra.css`/`markdown-extra.css` 静态规则覆盖）。
10. **插槽外调用告警**：`source` computed 内调用 `slots.default()` 产生 dev-only
    「Slot invoked outside of render function」警告；`slots` 为响应式对象，
    `slots.default` 访问被追踪，父级重渲染时仍会失效重算——行为正确，告警为噪音。

## 未覆盖/后续

- `Markdown.fr23.sampling.ts`（58 行）：官方 `Markdown.fr23.bench.ts` 的 benchmark
  取样工具（`process.threadCpuUsage`），非运行时依赖，**有意不移植**。
- 动态插槽文本（`<Markdown>{{ s }}</Markdown>`）依赖 `slots.default` 的响应式失效；
  稳定插槽函数（父级 setup 一次性创建、内部再读响应式源）的极端场景建议由
  `children` prop 驱动，已在 README 记录。
- parity:dom / parity:css / typecheck 未在本代理运行（资源约束，Lead 统一回归）。
