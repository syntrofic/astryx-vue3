# 一致性校验（Verification）

最新验收结果和固定版审计的复跑方法见[状态交接](12-status-handover.md#接手入口)。

## AI 接入校验

在仓库根目录运行 `pnpm test:cli`。测试覆盖重复初始化、保留已有规则、切换 Skill、检测和刷新过期指导，以及已安装包版本不匹配时的提示。

按 [CLI 安装指南](../packages/cli/README.md) 重新打包，并在独立的 Vue 3 项目里安装 Core 和 CLI 的同版本 tarball。运行 `syntrofic init`、`syntrofic doctor`，并查询一个组件和一个模板。然后用 `init --to skills` 切换位置，确认 `upgrade --apply` 使用同一位置且 `doctor` 仍通过。

## 发布校验

在 GitHub Actions 手动运行 **Vue release check**。检查默认分支的发布切点时，选择该分支并填写 `release_branch` 和完整的 `expected_head`。校验期间默认分支可以继续前进，指定提交须仍在其历史上。

在 `release/vX.Y.Z` 上从已选的切点生成发布计划。将切点完整 SHA 赋给 `SYN_RELEASE_CUT_SHA`，把 `X.Y.Z` 替换为该切点声明的版本。公开发布包从 Changesets 固定组读取统一版本。当前 Vue 工作区的包均为私有包，验证使用切点根包版本。

```bash
node scripts/release/active-release.mjs create \
  --branch release/vX.Y.Z --version X.Y.Z --cut-sha "$SYN_RELEASE_CUT_SHA"
```

将生成的 `.release/active.json` 和 `.release/plan.json` 纳入发布分支。切点版本必须接续当前工作区最新稳定标签，补丁发布中的条目须保持兼容。发布分支与 `origin` 上的标记头提交一致后，在干净检出上运行 `pnpm version-packages`。命令以固定版 Changesets 2.31.0 在临时目录生成包清单和分类 changelog，再应用补丁并消费冻结的 Changesets。公开固定组版本沿用切点。当前私有工作区的根版本保留，单独的私有包由 Changesets 计算版本。`pnpm version-packages --patch` 输出可审阅的补丁，只读取检出的提交。合并版本更新前刷新锁文件。命令源码已接入，待首轮发布演练。

**Vue release bump** 会从发布基线读取规则，核对生成的版本更新及被冻结的 Changeset 删除。合并版本更新后，测试修复须匹配默认分支上仍然存在的单提交补丁，并保留断言、跳过条件、超时和重试设置。工作流读取候选 Git 对象，提交证据中记录基线、候选提交及计划摘要。

发布分支消耗完计划内的 Changesets 后，再用该分支当前提交作为 `expected_head`，并填入 `release_version` 和生成的 `plan_digest`。工作流从切点重新生成计划并核对摘要，要求唯一活跃发布分支在校验期间保持同一提交。

工作流汇总构建、类型、单测、CSS 与 DOM 对齐、现有首帧和代表组件交互态视觉报告、全量 Storybook axe 及五个包的 RTL 报告。axe 合并时会比较固定版完整故事清单以及实际完成的故事，登记的基线用于识别新增无障碍问题。RTL 发现作为警告，扫描失败或证据不全会阻止通过。成功后下载 `vue-release-check` 查看此次提交和各任务结果。

Storybook 的 axe 基线取自固定版 Astryx 提交 `0b48882df9c0bf8e49c8f7306737b6972c8dcd15` 的文件对象 `fff136102e1fe30d9791c6da44f568762cea8e68`。禁用 ClickableCard、SelectableCard、ChatComposer 和 ChatComposerInput 的四项已定向通过并从基线移除。全量仍扫描每个故事，报告保留既有项、新增项和已修复项。

稳定版本标签建立后，可从 `vX.Y.Z` 手动触发 **Vue stable release receipt**，填写已验证的分支、版本、头提交和计划摘要。它检查标签与发布分支指向同一提交，并搜索默认分支切点和发布分支头提交的两条通过记录。需要重新选切点时，输出默认分支历史中最近通过的切点。回执产物 `vue-stable-release-receipt-<SHA>` 记录两个 Actions 运行链接与计划摘要。此步骤使用读权限。

合并回默认分支前，可以用本地 Git 对象核对候选提交和冻结的 Changesets：

```bash
node scripts/release/active-release.mjs validate-merge-back-inputs \
  --default-branch main --release-tag vX.Y.Z \
  --base "$MERGE_BACK_BASE" --expected-head "$MERGE_BACK_HEAD"
```

基线和候选需提供完整 SHA，基线是候选的第一父提交。命令读取已有标签和本地 `origin/*` 引用，检查发布计划来自切点、标签匹配唯一活跃发布分支，并确认候选只删除基线上未改动的冻结 Changesets。历史回放可加 `--historical`，此时检查已进入默认分支的单父提交，无需已清理的活跃分支。默认输出的 `merge-back-inputs` 回执覆盖 Git 祖先关系和 Changeset 投影。

可加 `--projection` 同时核对提交内容。私有工作区保留默认分支声明的根版本。公开包工作区从基线的 Changesets 配置读取稳定包所在的固定组，沿用默认分支已声明的组版本，并用该版本校验组内包和指向它们的精确版本依赖。两种模式均保留切点之后的其他 manifest 字段，只投影标签中的包版本和内部依赖变更。标签中变更的 changelog、锁文件及发布用 codemod 须与已有标签内容一致，候选中其他路径不得变动。回执结构保持相同。注册表来源及实际打包字节仍需独立证据。

要为当前本地默认分支生成合并回流补丁，可显式运行：

```bash
node scripts/release/active-release.mjs generate-merge-back-patch \
  --default-branch main --release-tag vX.Y.Z --base "$MERGE_BACK_BASE" > merge-back.patch
```

生成器复用只读校验的标签、发布计划与 manifest 投影。它保留切点后的 Changesets 和 manifest 字段，并在标签输出与后续默认分支修改冲突时停止。补丁通过临时文件生成，仓库工作树、索引和引用保持原样。补丁有两级路径前缀，可在相同基线上用 `git apply --check -p2 merge-back.patch` 预检。候选提交仍使用 `validate-merge-back-inputs --projection` 校验。

在与当前默认分支基线一致的干净 `chore/merge-vX.Y.Z-to-main` 分支上，可以用同一组参数运行 `apply-merge-back`。命令重新核对活跃发布分支及不可变标签，把补丁写入工作树，并返回冻结计划与补丁的 SHA-256。GitHub Actions 的 **Vue release merge-back** 从 PR 合成提交绑定两个父提交，使用默认分支的校验程序核对完整投影，再保留 `vue-release-merge-back` 回执。两个入口待首次运行。

已有本地构建包和独立留存的注册表包解包目录时，可以离线比较包内容：

```bash
node scripts/release/verify-published.mjs \
  --local "$LOCAL_PACKAGE" --published "$PUBLISHED_PACKAGE" \
  --name "$RELEASE_PACKAGE_NAME" --version X.Y.Z
```

两个目录的 manifest 必须分别声明指定包名和版本。检查忽略根 `package.json` 的键排序，保留数组顺序，逐字节比较其余文件，并报告缺失和额外的文件。该命令证实两份本地输入的内容一致。用独立留存的原始注册表证据核对 tarball 时，可运行：

```bash
node scripts/release/verify-registry-evidence.mjs \
  --packument "$REGISTRY_PACKUMENT" --keys "$REGISTRY_KEYS" --tarball "$PUBLISHED_TARBALL" \
  --name "$RELEASE_PACKAGE_NAME" --version X.Y.Z --tag latest --key-id "$TRUSTED_NPM_KEY_ID"
```

`--key-id` 需来自受信记录，独立于本次输入。命令校验公钥指纹和 npm ECDSA 签名，再以签名覆盖的 integrity 核对原始 tarball。它也核对留存元数据中的 dist-tag 和 npm tarball URL。签名覆盖包名、版本和摘要，留存的 dist-tag 反映采集时的记录，构建来源仍需独立证明。 [npm 注册表签名协议](https://docs.npmjs.com/about-registry-signatures/)

**Vue release merge-back** 同时根据冻结的标签提交枚举公开稳定包。若有公开包，CI 从该提交重建，用 `pnpm pack` 生成本地包，从 npm 读取精确版本和 dist-tag，校验注册表签名后比较包内容。`NPM_REGISTRY_SIGNING_KEY_ID` 保存独立确认的 npm 公钥指纹。回执 `vue-published-package-parity` 记录标签、提交、包、签名指纹和摘要。全私有工作区的回执状态为 `private-workspace`，表示此版本没有需要从公开 npm 核验的包。

可对已构建的同一标签检出本地执行。附 `--list` 时只读取 Git 中的包清单。

```bash
node scripts/release/verify-published-packages.mjs --root "$TAG_CHECKOUT" \
  --version X.Y.Z --expected-head "$RELEASE_HEAD" --key-id "$TRUSTED_NPM_KEY_ID"
```

固定版 Swizzle 发布校验的八组 Chromium 任务会输出 `SWIZZLE_PROOF` 摘要。已有受信流程留存的原始 Actions run JSON、同一 attempt 的 jobs JSON 和各任务日志时，可离线核对：

```bash
node scripts/release/verify-swizzle-evidence.mjs \
  --run "$SWIZZLE_RUN_JSON" --jobs "$SWIZZLE_JOBS_JSON" --jobs-url "$SWIZZLE_JOBS_URL" \
  --logs "$SWIZZLE_LOG_DIR" \
  --repository "$SWIZZLE_REPOSITORY" --sha "$SWIZZLE_COMMIT"
```

`--jobs-url` 填采集 jobs JSON 时使用的 attempt 专属端点。日志目录按真实任务 ID 保存为 `<job-id>.log`。结果记录每组覆盖数及日志 SHA-256，并检查所有组来自同一提交和运行尝试、通过 Chromium 及证明步骤、覆盖全部候选。命令核对留存证据之间的一致性。Vue 版本使用下方的执行入口。

已有固定版 CLI 的完整 `swizzle.list` 与 `component.list` JSON 时，可用 `node scripts/release/plan-swizzle-proof.mjs --swizzle-list "$SWIZZLE_LIST_JSON" --component-list "$COMPONENT_LIST_JSON" --sha "$SWIZZLE_COMMIT"` 生成全量证明计划。它按上游顺序合并 Core 与集成包的候选，循环分到八组，并记录两份列表的摘要。

Vue 源码注册表将固定版 Core 家族、四个集成包的组件及其文档成员映射到本仓库公开入口，共 182 个目标。使用 `--package` 选择所属包：

```bash
pnpm swizzle --list
pnpm swizzle --list --package @syntrofic/lab
pnpm swizzle Button --plan
pnpm swizzle Button --output ./components/syntrofic
pnpm swizzle Button --output ./components/syntrofic --overwrite
node scripts/release/plan-swizzle-proof.mjs --vue --sha "$SWIZZLE_COMMIT" > swizzle-plan.json
node scripts/release/plan-swizzle-proof.mjs --vue --sha "$SWIZZLE_COMMIT" --changed "$CHANGED_PATHS_JSON"
node scripts/swizzle/run-proof.mjs --plan swizzle-plan.json --slice 1/8 --chromium
```

`--plan` 只读取源码、依赖和目标目录，并列出会冲突的现有文件。复制命令将 Vue 文件、私有依赖、局部资源和导入说明一并写出，在 `index.ts` 提供本地入口。公开的跨家族依赖改写为包导入。`--overwrite` 允许替换计划内已有文件，保留目录内其他内容，切换目录失败时恢复原目录。

Vue 证明计划根据当前工作区的注册表产生八组，`--sha` 由调用方提供。`--changed` 接收工作区相对文件名的 JSON 数组，沿复制文件和公开导入的定义追踪受影响目标。构建工具链或源码删除触发全量计划，无法展开的依赖会保守纳入对应目标。

执行入口为每个目标创建临时消费者项目，调用真实复制命令，核对文件内容，再记录 Vue 类型检查、Vite 构建及服务端渲染。`--chromium` 使用已安装的 Chromium 验证浏览器水合。固定版的 102 个专用样例均提供 Vue 输入，只提供上下文或样式的目标验证导入并记录跳过渲染的理由。独立执行读取当前工作区，报告中的计划 SHA 来自输入。CI 校验计划、检出提交和回执摘要，默认分支及带 `ci:run-swizzle` 标签的 PR 按改动选取目标，发布校验在 Chromium 执行全部八组。工作流和执行入口待首次运行。

使用已有稳定标签核对下一版本计划。命令核对标签中的冻结发布计划，并确认 npm 的版本文档或 `latest` 记录了至少一个该版本的稳定包，然后输出下一补丁版本。明确选择次版本时可以附 `--owner-version 0.2.0`。

```bash
node scripts/release/active-release.mjs next-plan-version --released-version 0.1.0 --release-ref v0.1.0
```

`canary-eligibility` 从默认分支提交和稳定标签计算 Canary 版本及候选包。默认分支声明等于稳定版本时跳过，低于稳定版本时停止。`canary-pending` 再读取每个候选包的精确版本。已存在的版本与确定尚未在 npm 注册的私有 Canary 包会分别出现在结果中。两个命令只读取 Git 和注册表。

```bash
node scripts/release/active-release.mjs canary-eligibility --default-branch main --expected-head "$CANARY_COMMIT"
node scripts/release/active-release.mjs canary-pending --default-branch main --expected-head "$CANARY_COMMIT"
```

生产版 Storybook、包含方向样式的包和 Swizzle 证明保留 CSS 的 `:dir()`。Vite 8 的
Lightning CSS 用 `Features.DirSelector` 掩码 `4` 排除这项转换，使 `dir="rtl"` 在英文内容中
和更深层的方向覆盖都能按原样生效。使用同一压缩器构建复制的 Vue 源码时可设置
`css: {lightningcss: {exclude: 4}}`。

## 校验工具（L2 / L3 / 契约审计）

### 1. `parity:css`（声明级，最快、覆盖最广）

输入：官方 `.reference/node_modules/@astryxdesign/core/src/<Name>/*.tsx|*.stylex.ts` 中的 `stylex.create({...})`
输出：`docs/specs/css/<Name>.json`（每个 style key → 声明集合，值已归一化：StyleX 驼峰 → kebab、数值 → px 等）

校验：把我们组件 SFC `<style>` 中同类选择器的声明集合与 spec 比对。

```bash
pnpm parity:css                  # 全量
pnpm parity:css Button Grid      # 指定组件（pnpm 直接透传；直接跑脚本时参数也不要加 --）
node scripts/parity/parity-css.mjs Button Grid
```

判定：**属性集合完全一致**为 ✅；值文本允许等价归一化（`8` ≡ `8px`、`'100%'` ≡ `100%`）；
新增/缺失属性记为 ❌，值不同记为 ⚠️（需在 parity 文档给出理由）。

L3 的三种**非失败**状态：

- `n/a 无自有样式`：组件本身无 StyleX 声明（如 HStack/VStack 委托 Stack）。
- `⚠️ 覆盖不足`：组件复用其它目录的 `.stylex.ts`（如 Heading 复用 Text），声明不在本组件 spec 内。
- `⚠️ 声明面占位（无实现）`：声明确实抄了，但只出现在**不会被任何 `.vue` 模板渲染**的选择器里
  （未移植子系统的样式面）。这是显式告警，不是实现；需在 parity 文档解释。

正式 n/a 登记机制：组件目录下 `parity-css.config.json`（或 `docs/specs/css/<Name>.json` 顶层同名字段）
可登记 `"n/a": true`（整组件）或 `"n/aKeys": {styleKey: 原因}`（单 key），登记后不计失败但会打印。
其余 ⚠️ 不要靠加假 CSS 消除。
spec 由 `docs/specs/css/<Name>.json` 提供（`syntrofic/css-spec@1`，顶层 `styleKeys`）；缺失时工具会即时解析官方 TSX 兜底。

### 2. `parity:dom`（结构级）

同一份 `<Name>.fixtures.ts`：

- React 侧：`react-dom/server.renderToStaticMarkup(createElement(Official, props))`
- Vue 侧：`@vue/server-renderer.renderToString(createApp(VueComponent))`

归一化后比较：

- 标签层级与顺序、文本内容（去空白差异）
- `data-*` 属性全集（这些是主题契约，必须一致）
- `role` / `aria-*` / `type` / `disabled` / `tabindex` 等语义属性
- 稳定类名 `.astryx-*`（必须一致）
- **忽略**：官方 StyleX 哈希类（`x....`）、我们的内部类（`astryx-<name>__*`）、`style` 属性内的哈希变量名
- **生成 id**：只识别已知生成形态——React 19 `useId()` 的 `_R_[0-9A-Za-z]+`（`_R_0_`/`_R_0H1_`/
  `_R_2ddH1_`）与 Vue `useId()` 的 `v-[0-9]+`——按文档顺序映射为 `id-0`、`id-1`…；语义前缀内的
  生成段同样替换（`astryx-hint-_R_0_` ≡ `astryx-hint-v-0`）。非生成形态的 id（调用方 `id="email"`）
  **保持字面值严格比较**；「有 id / 几个 id / 引用是否指向存在元素」仍参与比较。
- **悬空引用**：`aria-labelledby/describedby/controls/owns/activedescendant/details/errormessage/flowto`、
  `for/form/list/headers`、`popovertarget`、`href="#…"` 的 token 若指向文档内不存在的 id
  （典型是关闭态 Layer/Popover 的层 id），按**文档出现顺序**映射为 `#ref-0`、`#ref-1`…
  （同一 token 复用编号；React/Vue 两侧独立计数）。引用所在节点/属性、token 数量，以及
  「已存在 id 与悬空 token 的相对顺序」仍参与比较（顺序不同会报差异）。
- **残留盲区**：两侧悬空目标处于完全相同位置且数量一致时，其字面值差异不会被发现
  （目标本身不存在，无法可靠配对语义）；生成形态之外的字面 id 不做任何放宽。

> id 归一化增强（2026-11）后，此前因「悬空 id 无法比较」排除的分支已加回 fixtures：
> DropdownMenu header/footer（3 条）、BreadcrumbItem menu（2 条）、Slider labelTooltip（2 条，
> thumb 值 tooltip 原本已在默认 fixtures 中）、Field labelTooltip（2 条）、AppShell 移动
> sideNav-only 自动顶栏（1 条）、Avatar 自定义 tooltip（1 条）。**Banner 的
> `isDismissable`/可折叠开关**仍不能进 fixtures：悬空 id 归一化后暴露的是**真实实现差异**
> （当时官方 Button 的 tooltip 在 SSR 输出 `aria-describedby` + `<template>` 哨兵，Vue Button 的
> tooltip 注入尚未接线）；Button tooltip 已于 2026-11-25 接线，这些 fixtures 已加回并通过。
> 新增 fixtures 均 0 ❌；全量 parity:dom 仍为 0 ❌（vitest 自测见 `scripts/parity/normalize.test.mjs`
> 的「悬空 id 引用归一化 / 顺序敏感性 / 未知形态 id 严格比较」用例）。

```bash
pnpm parity:dom
pnpm parity:dom Button      # 或 node scripts/parity/parity-dom.mjs Button
node scripts/parity/parity-dom.mjs Button --verbose
```

### 3. L5 视觉回归（`parity:visual` 首帧 + `parity:visual:states` 交互态）

L5 是唯一「逐像素」的校验层：L2 管结构、L3 管声明，只有真实渲染才能发现选择器写错、
CSS 变量没接上、层叠/继承/`@layer` 求值差异。L5 分两个维度：

**3.1 首帧（`parity:visual`，`scripts/parity/parity-visual.mjs`）**

两侧**当场 SSR 渲染**（官方 React `renderToStaticMarkup` / Vue `renderToString`，与 parity:dom
同一份 fixtures），各自注入自己的样式表 + 同一份 `theme-neutral/theme.css` + 同源字体，在同一个
Chromium 里按元素外接盒截图，逐像素 diff（canvas 解码，零新增依赖）。判定：同尺寸 +
差异像素占比 ≤ 0.1%（单像素通道差 > 8 记差异像素；> 32 记强差异/真差异）。

```bash
pnpm parity:visual                     # 全量（176 个带 fixtures 的组件、2422 条 fixtures）
node scripts/parity/parity-visual.mjs Text Button Card
node scripts/parity/parity-visual.mjs Text --update        # 接受当前 Vue 截图作基线
```

**当前状态（2026-11-25）**：全量 **2371 ✅ / 0 ❌ / 51 ➖**、组件 173/176 通过（3 个 n/a：
Chat / Indicator / Layer），所有非 ➖ fixture 差异率 `0.000%`。产物 `docs/visual/report.md`
+ `report.json`；证据图 `docs/visual/artifacts/`；基线 `docs/visual/baselines/`。

**3.2 交互态（`parity:visual:states`，`scripts/parity/parity-visual-states.mjs`）**

补首帧覆盖不到的唯一视觉维度：`hover` / `focus-visible` / `active`（按下）/ `disabled` /
`open`（打开态浮层，Tooltip / DropdownMenu / Dialog 等）。两侧**同一份 fixtures、同一套交互脚本**：

- 所有状态在两侧**客户端挂载页面**上执行（交互发生在 mount 之后；部分组件把状态接线在
  onMounted，SSR 静态 DOM 上比较会产生实现无关的假差异）；
- 交互计划（目标元素坐标 / Tab 次数）只在 React 侧算一次，两侧用**同一坐标、同一延迟、
  同一动画禁用策略**（`animations:'disabled'` + 等两侧 transition 时长）；
- 每一步都有可比性断言：`elementFromPoint` 命中目标子树、Tab 后 `activeElement` 身份
  两侧一致且 `:focus-visible` 为真、打开态要求两侧同一超时内都出现浮层；
- 截图 clip 取两侧外接盒**并集**（打开态并上浮层；Dialog 取整视口含 `::backdrop`），
  位置差异也会被逐像素抓到；判定阈值与首帧完全一致（**不放宽**）。

```bash
# 默认 10 个代表组件（Button/TextInput/CheckboxInput/Switch/Card/Table/Tooltip/
# DropdownMenu/Dialog/Badge）；根 package.json 的 `parity:visual:states` 由 Lead 添加
node scripts/parity/parity-visual-states.mjs
node scripts/parity/parity-visual-states.mjs Button Dialog
node scripts/parity/parity-visual-states.mjs --states=hover,focus-visible --verbose
```

**当前状态（2026-11-25 全量复跑）**：默认 10 个代表组件共 **975 条「fixture × 状态」记录 → ✅ 623 / ❌ 0 / ➖ 352，10/10 组件通过**；
逐组件明细与证据见 `docs/visual/report-states.md`（+ `report-states.json`）。
首帧 L5 与交互态都不替代对方：前者证明「首帧画对」，后者证明「交互后画对」；交互态只覆盖 10 个代表组件，
**不是全组件覆盖**，更不是「真实浏览器交互视频级一致」的证明（见 §3.3 限制）。

**3.3 限制（L5 不能证明什么，交付时必须如实说明）**

- L5 首帧只比较 **SSR 静态首帧**：hydration、滚动、加载后异步内容、动画中间态不在覆盖内。
- L5 交互态只覆盖**默认 10 个代表组件**的 hover / focus-visible / active / disabled / open 截图状态：
  **不是全组件覆盖**，也不比较动画过程帧、长按/滑动等连续手势轨迹。
- **真实浏览器交互态「视频级一致」无法自动证明**：逐帧动画曲线、滚动惯性、触摸延迟、事件合并频率、
  合成器帧对齐需要在真实设备上录屏逐帧比对，本项目没有该能力，也不在验收范围内。
- 因此交付口径是「**数学一致 + 五道自动门禁全绿**」，而不是「像素级全交互等价」；见 `docs/00` §7。

> 阈值调参（`--threshold` / `--channel` / `--strong-delta`）只用于定位，**不要**为了让报告变绿而放宽；
> 确认的偏差写进 `docs/parity/<Name>.md` / [09-known-gaps.md](09-known-gaps.md)，保留差异图。

### 4. `audit:contract`（契约审计）

```bash
node scripts/audit-contract.mjs          # 6 件套 / 稳定类名 / data-* / parity 文档 / TEMP-PENDING
node scripts/audit-contract.mjs --strict # 有提醒也失败（CI 可选）
```

输出写入 `docs/AUDIT.md`（自动生成，勿手改）；❌ 为阻塞项，⚠️ 为需人工确认的提醒。

## 全量回归

在 Syntrofic 根目录使用 Node.js 22 或更新版本和工作区固定的 pnpm。当前 `typecheck` 与 `build` 涵盖 Core、Lab、Charts、Rich Text 和 Vega。Core 参考包缺失时先执行 `pnpm setup:reference`。

```bash
pnpm typecheck
pnpm build
pnpm test
pnpm parity
pnpm parity:visual
pnpm parity:visual:states
pnpm audit:contract
node scripts/gen-index.mjs --check
```

macOS 若遇 Node 签名导致 Rolldown 加载失败，按 `AGENTS.md` 运行 `scripts/setup-node.sh`，并把当前仓库的 `$PWD/.tools/node/bin` 加入 `PATH`。根构建脚本会再次调用 `pnpm`，运行前确认该命令也在 `PATH` 上。

`pnpm parity` 执行 CSS 声明和 SSR DOM 对比。视觉脚本分别覆盖首帧和代表组件交互态。全量 Storybook axe、RTL、发布证明以及真机检查还有单独流程，见上方[发布校验](#发布校验)和[当前仍待核验](12-status-handover.md#当前仍待核验)。2026-11-25 的构建、用例和视觉数量保存在[历史快照](11-final-report.md)，新工作树的结果需要重跑留证。

### 完整范围的通过条件

当前用于网站接入的能力和暂不支持项见[当前支持范围](../README.md#当前支持范围)。以下条件用于核对完整范围的交付证据。

- 五个包的公开入口、类型检查和构建通过。每个公开组件都可从消费者工程导入，其适用的默认、受控、禁用、键盘与指针路径按固定版验收。Vue 的插槽、响应式引用和事件映射在 parity 文档登记。
- 公开调用签名使用 `audit-api-parity.mjs --entries <固定版目录> --signatures --strict-signatures` 验收。导出缺口、签名差异或未解析的签名会返回非零退出码，同时保留 JSON 供定位。
- 适用的 DOM、CSS、首帧视觉与交互态用例通过。Storybook 故事可运行与重放，并完成其无障碍及 RTL 检查。标为不适用的检查须能追溯到对应组件的实际职责。
- 七个主题都可切换，官网工具和 58 个模板的预览及关键操作可用。CLI 的 182 个源码复制目标按计划验证复制、消费端类型检查、构建、SSR 及适用的 Chromium 水合。
- 以同一工作树的证据汇总验收。测试失败、审计阻塞及尚未核验的适用行为均保留在交接清单中。

## 单组件验收命令

```bash
SYN_COMPONENT=Button
pnpm typecheck
pnpm exec vitest run "packages/core/src/components/$SYN_COMPONENT"
node scripts/parity/parity-css.mjs "$SYN_COMPONENT"
node scripts/parity/parity-dom.mjs "$SYN_COMPONENT"
node scripts/parity/parity-visual.mjs "$SYN_COMPONENT"
node scripts/parity/parity-visual-states.mjs "$SYN_COMPONENT"
pnpm audit:contract
```

交互态视觉脚本选用已有状态场景的组件。单组件结果用于定位问题，全库结论使用全量回归证据。

## 文档生成与 --check 校验（维护者）

```bash
node scripts/gen-docs.mjs                 # 由 README + parity 文档生成 docs/components/（写入）
node scripts/gen-index.mjs                # 生成 packages/core/src/index.ts（写入；--check 只校验）
node scripts/gen-index.mjs --check
node scripts/extract-base-styles.mjs --check          # tokens.css 与官方 astryx.css 一致（不写入）
node scripts/extract-base-styles.mjs --check --audit  # 再审计组件引用的 var(--x) 是否有定义
node scripts/vendor-theme.mjs --check                 # 主题 CSS 281 个文件 sha256 一致（不写入）
node scripts/extract-specs.mjs            # 重新生成 docs/specs/components + docs/04（写入）
```

> 注意：`extract-base-styles.mjs --audit` 单独运行会先重写 `tokens.css`（幂等）；只校验时加 `--check`。
> `docs/04`、`docs/AUDIT.md`、`docs/components/`、`docs/specs/` 均为生成物，勿手改。

## 状态定义（用于 docs/04 矩阵）

| 状态 | 含义 |
| --- | --- |
| `todo` | 未开始（**注意**：docs/04 对 Tier 0 地基目录一律显示 todo，因为它们在 `packages/core/src/` 而非 `components/`，属生成口径，不代表未实现——见 docs/09） |
| `wip` | 目录已建，未过验收 |
| `ported` | 实现完成，typecheck + 测试通过 |
| `verified` | parity:css + parity:dom 通过（parity 文档登记，人工核验） |
| `blocked` | 存在外部阻塞（记录原因） |
| `deviation` | 已批准偏差（parity 文档登记） |
| `n/a` | 不移植（记录原因） |

docs/04 只做文件系统级推导（`todo`/`wip`/`ported`）；其余状态由 Lead 在 parity 文档与 [05-progress-log.md](05-progress-log.md) 人工登记。

## 核验责任

- 子代理：负责 `ported`（自测通过）+ 自己组件的 parity 文档。
- Lead：负责 `verified` 的最终判定、全量回归（typecheck + vitest + parity + audit）、矩阵与进度更新、跨组件回归。
