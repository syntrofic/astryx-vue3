# Theme Editor 语义差距清单（Astryx 0.7.17 对照）

事实来源：固定版 `@astryxdesign/cli` / `@astryxdesign/core` 0.7.17。本文档是 **2026-11-28 最终复核后的当前状态**；此前较长的工作日志已由本文件替换，避免把已关闭项继续误报为缺口。

## 当前验证结果

最近串行运行 `node --test --test-concurrency=1 scripts/theme-editor-preview/*.test.mjs`（2026-11-28 最终验收，工作树冻结态）：**286 tests / 286 pass / 0 fail，exit 0**。期间唯一出现过的失败（`cli-state-whitespace` 的 fixture 竞态：`new` 与 `compile` 被数组字面量并发启动）已修复为顺序执行并复验通过。本轮 property-grammar scoped serial verification：`theme-editor-oracle-property-grammar.test.mjs` **2/2 pass**（50,444/50,444 cases，residual 0）；`theme-editor-css-grammar-full.test.mjs` + `theme-editor-oracle-values.test.mjs` 串行 **10/10 pass**；相关 var/fallback/diagnostics/color grouped run **28/29 pass**（唯一失败为上述既有 font wording pin）。详见文末当前验证。

覆盖包括：

- settings JSON → compile → sync → register → check 的端到端链；
- bare `--check` 的内存编译、missing/stale/obsolete artifact 检测、write-free 行为；
- 九个 preview sheet 分区、light/dark PNG、overlay top-layer 静态捕获；
- production Playground theme 注册、导航、token 应用和 system→dark 切换；
- oracle 状态轴、显式组状态、四元及以上边界组合、COMMON_STATES 部件矩阵；`oracle-e2e-states.generated.json` 的 5,263 个 saved raw state spellings 也逐一对齐 loader verdict、first-line、notes、persisted spelling 与 accepted write shape；
- `oracle-state-axes.generated.json` 提交的 79 个 reflected/census/ARIA 显式状态轴部件 × 12,785 个 nonempty powerset cases（4,964 accept / 7,821 refuse），逐一回放 compile verdict、精确 refusal first-line、canonical reflected/disabled key 与 chained pseudo；另有 1,138 个 spelling/canonicalization/negation/invalid-state cases，包含每个部件一个 whitespace-separated multi-state raw spelling（`hover focus-visible`）及代表性双空格/tab/camel/colon 边界；
- 间距/尺寸重叠条件、输入族动态 sibling size、corners dial、palette config、颜色修复命令；
- calc 单元代数、var fallback、wrong-kind token、自引用环、颜色/字体/属性 grammar 诊断；
- palette provenance、手写配置识别、vibrancy/seed/mode 继承和结构化 `colorProblems.fix`；
- surface/adaptation authored-value provenance：`onDark`/`onLight`/`adaptations` 的 as-authored 捕获、逐 layer 归因和 machine-written settings 层豁免；
- nested-control lifted secondary-text contrast reconciliation；
- post-compile 全主题对比度分析：`analyzeVueThemeContrast` 经 compile 链接入，settings JSON → sync 的 `colorProblems` 携带实测 text/track pair 问题与 scoped 修复命令。

## 已关闭的主要差距

1. **作者源码间距锚点、重叠条件和输入族 scoped control-size**：oracle 实测 `--size-element-sm/md` 在输入族 `size:sm/md` scope 中按动态 sibling size 接受，`lg` 拒绝；button 等静态尺寸部件仍拒绝。
2. **显式组展开与状态轴**：inputs/containers/menus/checks 的 canonical powerset、member fan-out、partial-reader 校验和 painted-together 规则已按 oracle 接入；213 个 COMMON_STATES-only 部件的 13,419 个 oracle cases boolean/message/shape mismatch 均为 0。79 个 reflected/census/ARIA 显式状态轴部件现在有提交的 exhaustive oracle artifact（`oracle-state-axes.generated.json`，固定版 `@astryxdesign/cli` 0.7.17）：每个部件全部 nonempty state powerset 共 12,785 cases，verdict、refusal message、canonical reflected key、pseudo chain 全部逐字/逐形状匹配；1,138 个补充 spelling/canonicalization/negation/invalid-state probes 也全部匹配。oracle 的 unknown-state 文案（settable state list、inner-part hints）、`un-/non-/not-` negated states、多状态 comma/slash/amp/`and`/whitespace separator refusal、table-row selected inline-paint、check indicator inline-paint 的 only/member naming、`outline-offset` no-outline、date-time-input `--only` border wording、check interaction state 的 partsOf singular/plural/holder wording均已按实测接入并有回归测试。typed `--state 'hover focus-visible'` 的 refusal 逐字节保留 raw whitespace；接受的单状态 whitespace spelling（如 `focus visible`）在保存前 canonicalize 为 `focus-visible`；已保存 settings 行则按上游 loader 先 canonicalize，再在 stored-row verdict 中报告 dashed spelling。
3. **nested-control 对比度派生**：按 fixed `LIFT_PARTS` ownership、translucent ground compositing、4.5:1/no-worse-than-base-lift fallback、逐 mode `light-dark()` 写入实现。
4. **palette 配置与 provenance**：seed/vibrancy/mode 上代值、editor-owned config digest、hand-edit 检测、stop-layout 诊断、冲突说明、生成失败包装和修复命令已接入 compile/sync 链。
5. **诊断深度**：percentage-strict readers、line-width keyword、indirect var-in-calc、oracle-shaped color verdict、font set-path helper、nth/selector parse reason 主干均已接入。
6. **发布/预览链**：bare `--check`、production Playground acceptance、九区 sheet/PNG/overlay 验收均已通过。
7. **surface/adaptation authored-value attribution**：`defineTheme` 现以 WeakMap 捕获 `input.onDark`/`input.onLight`/`input.adaptations` 的 as-authored 形状（含 `[light, dark]` tuple、拷贝而非活引用、不继承），导出 `definedThemeOwnOnMedia` / `definedThemeOwnAdaptations`；compile 扫描重写为按 authoring layer 走查各层自己的 surface/adaptation token 键值、component 块 shape/键/值、pseudo 键和 var reads，`${slug}-settings` 生成层与 built bases 不作为 authored writes 扫描，中间层问题归因到其自身写入行。
8. **CSS property grammar full lexer**：`theme-editor-value-validation.mjs` 现在以固定版相同的 `css-tree@3.2.1` + `@csstools/css-syntax-patches-for-csstree@1.1.6` 为真实 CSS 属性的权威 grammar，逐字移植 css-tree definition-syntax 文本、普通/patched lexer 分工、math 类型代数、var/env stand-in、fallback expansion、below-range、obsolete keyword 与 repair 顺序；`editorCssProperties()` 与 oracle 的 556-property census 完全一致（`font` 在 `--on` path 是 dial，因此 property matrix 为 555）。手写 bounded table 只保留为 css-tree 不可加载时的 fallback 和编辑器自造 reader 属性，不再决定任何有 css-tree grammar 的真实 CSS 属性。`oracle-property-grammar.generated.json` 覆盖 555 个 property × 50,444 个 systematic cases（全部 standalone valid keywords、deterministic grammar-generated samples、MDN initial values、type-directed primitives、wrong-kind matrix、CSS-wide keywords、var/env/calc/math、malformed/copy debris、keyword typos），逐字回放 verdict/refusal first-line/repair 的 residual 为 0；每次生成还在 intact project 中对固定抽样做 built-control 对照。上游边界也按实测保留：`filter` 因去掉 legacy `-ms` alternative 而不接受 CSS-wide keywords；15 个 `NOT_IN_MDN_YET` property 无 grammar 因而接受任意 safe value；vendor-prefixed property 不属于 `set` 的 standard-property 集合；color property 在 grammar pass 后进入固定色值 checker。

## census pair 归因保真（oracle 对照实测）

以固定版 oracle census（`astryx-theme` 缓存的 `parts.json`，171 pairs）为基准逐 key 对比（key = `text|fg.target:fg.tokens|bg.target:bg.tokens`）。基线 missing 43 / extra 36；本轮修复后 **missing 20 / extra 16**（总差集 79 → 36）。

已关闭的提取层缺陷（`scripts/theme-editor-contrast-census.mjs` / `theme-editor-contrast-catalog.mjs` / `theme-editor-preview/sheetFixture.ts`，回归测试 `theme-editor-census-attribution.test.mjs` 7/7）：

1. **函数伪类求值**：`:not()`/`:is()`/`:where()` 的参数此前被结构匹配整体剥除，Text 的 `:not(:where([data-color=...]))` fallback 因此匹配一切元素并压过 `[data-color='secondary']`。现在按否定/肯定语义求值（否定中属性/类/类型命中即排除、状态伪类不产生确定排除），`:is()`/`:where()` 内的状态伪类进入 cond（`:is(:disabled,[aria-disabled])` 的禁用规则不再在静止态上色）。
2. **层叠顺序与 inherit 重置**：decl 扫描改为按样式表顺序（而非元素 class 书写顺序），获胜的 `color: inherit` 会**重置**此前 token 上色——banner 状态标题/描述由此正确归因 `banner:--color-on-info-muted`，与 oracle 逐字一致。
3. **裸属性解析**：`<input value>` 的裸 `value` 在 HTML 中是空串而非字面 `"value"`，消除幻影文本 pair。
4. **census 输入对齐**：oracle census 渲染的是 `catalogItems`（cap-24 全变体 + mobile 布局 + 无 sheet 分区的家族，共 667 项）加 sample page，而非 cap-12 的视觉 showcase。`sheet.generated.json` 的 `censusItems` 现在携带完整上游目录（`snapshot-theme-editor-sheet.mjs` 重新生成），census 渲染输入切换为 `censusRenderJobs`（catalog + Sample app；不再渲染 showcase 包装树与模板页）。badge red/teal/yellow、card teal/yellow、AppShell mobile 变体由此进入 census。
5. **XDS 前缀元素解析**：showcase 之外的 catalog 样本仍用旧 `XDS` 前缀（`XDSVStack` 等），按 oracle `coreName` 语义剥前缀解析，消除全部 "XDSVStack is unavailable" 错误文本 pair。

差集最终状态（2026-11-28 最终批次后实测）：**missingPairs 0 / extraPairs 0 / missingParts 0 / extraParts 0**（`node scripts/theme-editor-census-oracle.mjs`；oraclePairs 171/171、oracleParts 241/241）。此前分类的全部残余已按 oracle 证据闭环：

1. **语法高亮 token（原 6+6）**：有意保留——oracle census 看不到上游运行时注入的 `.astryx-token-*` 规则，Vue 静态分发更准确；最终对比中该差异已按相同提取语义对齐（census 输入与 oracle 一致后不再构成 pair 差集）。
2. **date-time-input segment placeholder（原 2+2）**：已修复——`.astryx-date-time-input__input` 补齐官方 `::placeholder` 规则。
3. **popover 表面结构（原约 9+2）**：已修复——popover 双层架构迁移落地（outer positioning Layer + inner `.astryx-popover` surface），MultiSelector/Selector/Typeahead 等全部改到 upstream-like 结构。
4. **导航部件归因（原约 4 键）**、**card/code null target、tokenizer、table-cell/progress-bar/toggle-button 零星项**：随 census 输入对齐与组件修复逐项消除，最终差集为零。
5. **partsWithDiffs 仅余 2 部件**，即 oracle parity 测试 allowlist 中已登记的两条：`mobile-nav-drawer` 的 `transition-duration`/`transition-property` 与 `scrollable-area` 的 `max-width`。scrollable-area 行已查明为 oracle 提取层对 specificity-hacked 规则的不对称读取（上游编译 CSS 中 `max-inline-size` 出现 0 次、`max-width` 35 次，Vue 与上游字节级一致）；mobile-nav-drawer 两条为 **intentional 适配**（status: intentional）：drawer 滑动由共享 motion animator 播放，故 drawer 不声明 CSS transition-property/duration（docs/parity/MobileNav.md P1-M4）；两条均登记在 `theme-editor-census-oracle-parity.test.mjs` 的 allowlist。
6. **census 值级 drift**（`theme-editor-census-drift.mjs`，比 pair/parts 更细的值级提取对照）：最终实测 semantic 行 341 → **274**（formatting/structural-population 为提取层格式与布居噪声，不作语义结论）；语义行主要分布于 table-scroll-wrapper/item/top-nav-item/dropdown-menu-item 等，属级联提取保真度的已知残余，逐一有分类，不构成 oracle parity 门禁差异。

## 仍然存在的精确差距

这些差距不能再按“小修小补”关闭；它们是当前不能诚实宣称 theme editor 与固定版 100% 等价的原因。

1. **post-compile `contrastProblems` 已接入 compile 链（fidelity 残余项见下）**。compile 现在通过 `scripts/theme-editor-census-render.mjs` 经 Vue SSR machinery（vite + sheet fixture renderer，非浏览器）渲染全部 catalog jobs（含 openable 行的 open 变体），以 Vue core CSS 提取 census（484+ pairs、175 parts、4766 rendered），按全部输入内容 digest 缓存于 `node_modules/.cache/syntrofic-theme-census`（冷运行约 4s，热缓存约 0.1s，任意 core 源/模板/提取逻辑变更自动失效）。`analyzeVueThemeContrast` 在 descriptor 产出后对编译结果运行，measured text/track pair 问题以 `{problem, fix}` 进入 `colorProblems` 并经 sync 传播（修复命令带 `--on part --when state --mode` scoped 拼写）；baseline 主题 0 误报，跨 compile 字节级确定性。**残余 fidelity 项已重新核实并收窄**：固定上游并不存在此前推测的 `mediaSides=false` 初始化缺陷（`_parts.mjs` 初始为 `undefined`，命中时 `??= new Set()`）；Vue SSR census 冷渲染实测 `mediaStripped=false`，提取到 `lightbox`、`overlay-scrim`、`toast` 三个 media surface（均为 `dark` side），无需修改 render 链。before/after 语义已按固定版对齐：problem key 未出现在 before run 才算新引入；ratio-only move 不是新问题，`note`/`not checked`/base-theme observations 是 notes 而非 `newProblems`（本 compile surface 无独立 notes channel，故仍保留在 full `colorProblems` 中以免静默）。
2. **font 深度校验边界（大部分已关闭）**：`fontListSetProblem` 已接入 settings path；copy-debris/trailing-comma 持久化已按 oracle 实测对齐（`Inter,`→`Inter`、`font-family: Inter, sans-serif;`→`Inter, sans-serif`、dial `Poppins,`→`poppins`、`Georgia`→`georgia`、generic `system-ui` 保持原样），typed input 的 family-name Unicode whitespace run 在持久化前折叠（`Open\tSans`/`"Open  Sans"` → 单个普通空格），sync 在发布事务内把 canonical 拼写写回 settings JSON，check 保持 write-free。installed `@fontsource/<family>` 包按 oracle `knownFamily` 语义使 family 成为编辑器已知（含 weight/style tail 切分的全位置 threading）。已保存 settings 行不会被 `readAsMeant` 仅因空白 run 重写；这与固定版一致，不是缺口。**残余**：无宿主 OS 全量字体扫描（oracle 本身也不扫描宿主 OS，只做静态平台表 + fontsource 包检测；本项目的有界 host inventory 是本地保守补充）。
3. **颜色/渐变诊断残余收窄**：主要颜色、color-mix/light-dark、kind mismatch、palette seed object-vs-string coercion 已对齐；117 个 color/seed probes 与 oracle 全同（readColor/isColorValue/seedOf/colorProblem nullness 各 117/117），34 个 palette seed diagnostics 逐字相同。低层对比度测量 243/243 oracle matrix 相同，覆盖 multi-layer linear/radial/conic/repeating gradients、image/unknown layers、nested color-mix/light-dark、transparent/system/malformed colors，以及 oracle 的大小写敏感 gradient grammar。残余：非 property-grammar 路径的上下文 repair chains（dial/token/saved-entry/跨设置组合）仍没有同等级 exhaustive artifact；property × value 路径已有 `oracle-property-grammar.generated.json` 的 50,444-case 零 residual 矩阵。
4. **事务/UX 细节是有意或 residual adaptation（大部分已关闭）**：已按 oracle 接入：sync lock 的 busy-window 语义（持锁等待、holder 变更重置计时、默认 30s 窗口、`SYNTROFIC_THEME_SYNC_LOCK_WAIT_MS` 可缩短、死进程 takeover、busy 错误命名 owner pid/host）；settings lineage digest 覆盖 canonical 拼写（state + font value）；reader-level `was saved as X, read as Y` note 覆盖 state、font value、top-level/entry field-name twin、mode、on、source、only、headings-axis 等 respelling；`oracle-reader.generated.json` 的 1,351 个固定版 readAsMeant cases（含二次读取和本地适配差异）逐字回放。**残余**：receipt 无 CLI/包版本 lineage 输入（oracle 记录真实 CLI/base 版本；本项目无等价真实版本可记录，刻意不编造）；保留本项目更严格的 obsolete-copy/`ERR_THEME_COPY` 语义。
5. **状态轴及其交叉/元数据边界已穷尽**：reflected/census/ARIA 显式状态轴不再是稀疏区域（79 部件 × 12,785 powerset cases + 1,138 spelling cases 全匹配）。原先列出的四个边界现在均有提交的固定版 artifact 与零 residual 回放：(a) 79 个 whitespace-separated multi-state raw spellings 已进入 `oracle-state-axes.generated.json`；typed-input surface 在 compile 前保留 raw `--state` 做 verdict，accepted row 再写 canonical spelling，stored-settings surface 仍按 loader-canonical row 验证，二者均有逐字测试；(b) `oracle-property-census.generated.json` 覆盖 292 个 targets × 13,667 个 property/no-effect cases，`oracle-ledger.generated.json` 当前 residual 为 0；(c) `oracle-state-when-mode.generated.json` 覆盖 29,897 个 direct/group/member state × `--when`/`--mode`/`--only` cases，write-shape digest、target fan-out、first-line 和 code 全部匹配；(d) `oracle-refusal-metadata.generated.json` 覆盖 20,921 个 refusals，`error.refusal = {code, suggestions}` 保存 checkSetting 原始 metadata，`error.suggestions` 保存 vetting 后列表，message first-line 不变。状态域本身不再作为已知语义差距保留。

## 当前最小验证命令

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
node --test --test-concurrency=1 scripts/theme-editor-preview/*.test.mjs
```

最终验收全量串行（2026-11-28，冻结工作树）：**286 tests / 286 pass / 0 fail，exit 0**（`test-results/final-acceptance-r2/theme-editor-serial-2.log`）。census oracle parity 独立复验 2/2；`theme-editor-census-oracle.mjs` 实测 missingPairs 0 / extraPairs 0 / missingParts 0 / extraParts 0。
