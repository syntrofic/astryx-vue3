# 进度日志（Lead 维护）

> 每波次结束更新。单组件明细见 `docs/parity/<Name>.md` 与 `docs/04-component-parity-matrix.md`。

## 2026-11-24 · 立项 / 地基

- [x] 侦察官方：`@astryxdesign/core@0.7.17`（174 公开组件 / 124 源码目录 / 33 万行 / 272 份 `doc.mjs`）
- [x] 关键发现：官方 npm 包**附带完整 TS 源码**；主题是纯 CSS 自定义属性；组件产出**稳定类名 + `data-*` 契约**
- [x] 架构决策：CSS 契约照搬 + 逻辑逐行翻译（`docs/01-architecture.md` ADR-1..7）
- [x] 建立工作区（pnpm workspace）、契约文档、验收标准
- [x] Wave 0：参考数据抽取（props 规格 / CSS 声明规格 / 主题 vendor / parity harness）
  - `docs/specs/components/*.json` 174 份；`docs/specs/css/*.json` 125 份（StyleX 声明级规格）
  - 7 套官方主题 + reset.css 逐字节 vendor（281/281 sha256 一致）
  - `parity:css`（L3 声明级）与 `parity:dom`（L2 SSR DOM 级）已可运行
  - 契约审计脚本 `audit:contract` 已上线（docs/AUDIT.md）
- [x] Wave 1：Tier 0 地基（reset、令牌、Theme/defineTheme/useTheme、27 个 composables 94 测试、utils）
- [x] Wave 1：Tier 1 布局与文本（AspectRatio/Stack/HStack/VStack/Center/Divider/VisuallyHidden/Grid/Section/ScrollableArea/Text/Heading/Code/Blockquote/Link/Kbd）
- [ ] Wave 2：Tier 2 基础交互（Button 家族、HoverCard/Popover/Tooltip/Layer、Icon 系统…进行中）
- [ ] Wave 3：Tier 3 表单
- [ ] Wave 4：Tier 4 复杂容器
- [ ] Wave 5：Tier 5 应用骨架与数据

### 里程碑（可复核）

| 时间 | 里程碑 | 复核命令 |
| --- | --- | --- |
| 21:20 | 主题 vendor 完成（sha256 全部一致） | `node scripts/vendor-theme.mjs --check` |
| 21:26 | 校验工具链可用：L3 声明级 + L2 DOM 级 | `node scripts/parity/parity-css.mjs` / `parity-dom.mjs` |
| 21:30 | Theme 引擎 67 用例通过；composables 94 用例通过 | `node_modules/.bin/vitest run theme composables` |

### 已发现并修订的契约细则

1. **动态值形态**：官方 StyleX 动态样式并非总是「类+CSS 变量」，`-webkit-line-clamp` 等属性是直接内联（由 parity:dom 发现）→ ADR-4 已改写为「镜像官方编译形态」，docs/02 §3 加第 11 条。
2. **主题作用域**：官方主题 CSS 用 `@scope ([data-astryx-theme="<slug>"])`，`Theme` 组件必须输出该属性，否则主题规则不生效（已在 Theme 测试中固化为契约用例）。

### 环境风险（已处置）

- DSH 自带 node 的 hardened runtime 无法加载 pnpm 的 rolldown 原生模块 → `scripts/setup-node.sh` 生成 `.tools/node`（ad-hoc 重签 + disable-library-validation），全队 PATH 前缀使用；已写入 AGENTS.md / docs/02 §0。

## 已知阻塞 / 风险

| 风险 | 状态 | 说明 |
| --- | --- | --- |
| StyleX 原子类不可复用 | 已处置 | 以声明级翻译 + 官方主题 CSS 复用规避（ADR-1/2） |
| 174 组件的 hooks 差异（Layer/虚拟化/测量） | 持续 | 逐组件登记 `docs/parity/<Name>.md` |
| 官方文档站为 React 专用示例 | 持续 | 组件 README 补 Vue 用法示例 |

## 首个里程碑快照（本轮结束时，供接续）

**已落地**（`packages/core/src/components/` 58 个目录 / 官方 174 公开名中的约 1/3）：

- Tier 0 地基：主题引擎（Theme/MediaTheme/defineTheme/useTheme/generateThemeRules）、27 个 composables、utils、reset/tokens CSS
- Tier 1：AspectRatio、Stack(+StackItem)、HStack、VStack、Center、Divider、VisuallyHidden、Grid(+GridSpan)、Section、ScrollableArea、Text、Heading、Code、Blockquote、Link、Kbd
- Tier 2：Button、IconButton、ButtonGroup、ToggleButton(+Group)、Icon（含 59 个图形 100% 生成）、Badge、Banner、StatusDot、Spinner、ProgressBar、Skeleton、Thumbnail、Card、ClickableCard、SelectableCard、EmptyState、Avatar 家族
- Tier 3（进行中）：Field、FieldLabel、FieldStatus、InputGroup、FormLayout、TextInput、TextArea、NumberInput、TimeInput、Timer、Timestamp、Checkbox/Radio/Switch、Selector 族
- Tier 4（进行中）：Layer、Overlay、Tooltip、InfoTip、Popover、HoverCard、Dialog 族、DropdownMenu 族、List、SegmentedControl、Tab、Toolbar、CodeBlock、Token、Citation

**自动化核验（脚本化、可复跑）**

| 项 | 命令 | 最近结果 |
| --- | --- | --- |
| 单测 | `vitest run` | 1091 用例、74/76 文件通过（失败项为在途代理未收口文件） |
| L2 DOM 一致性 | `node scripts/parity/parity-dom.mjs` | fixtures ✅ 1093 / ❌ 8 · 组件 59/61（❌ 为在途组件） |
| L3 声明一致性 | `node scripts/parity/parity-css.mjs` | 54/55 组件无 ❌（1 个在途） |
| 契约审计 | `node scripts/audit-contract.mjs` | 58 目录、5 个在途目录缺件 |
| 规格覆盖 | `node scripts/extract-specs.mjs` | 174 公开名 → 103 目录、0 映射失败；ported 54 / wip 2 / todo 68 |

**剩余 backlog（已在任务板/矩阵登记）**：Calendar/DateInput/DateRangeInput/DateTimeInput、Table + TableHeader/Cell/Row 全家桶、TreeList、CommandPalette、Carousel、Lightbox、Markdown、Chat 全家桶、Tokenizer、PowerSearch、Toast、Resizable、AppShell/SideNav/TopNav/MobileNav 收口、Templates。

**接续方式**：按 `docs/02` 契约，从 `docs/04` 矩阵挑 todo 组件 → 建 task（写明写入范围）→ 派子代理 → 用 `parity:css/dom + audit` 验收。所有已知偏差已逐组件登记在 `docs/parity/<Name>.md`。

## L1 构建门禁通过（本轮）

- `vue-tsc --noEmit -p packages/core/tsconfig.json` → **0 error**（此前 24 个 TS2308 同名导出歧义已修：`scripts/gen-index.mjs` 改为用 TypeScript 编译器解析每个模块的导出名，按「首个来源优先」消歧，并区分 `export` / `export type` 以适配 `verbatimModuleSyntax`）。
- 全量：vitest **124 文件 / 1509 用例全绿**；parity:dom **1632/1632 fixtures，0 ❌**（112/113 组件）；parity:css **79/79 组件零 ❌**；audit **0 阻塞项**。
- 规格状态：ported **79** / wip 0 / todo 45（公开名 174）。

## Wave 6 完成（本轮）：官方 174 个公开名全部有实现

- 组件目录 **103 个**（官方有公开名的目录全覆盖），`.vue` **225+**
- 单测 **181 文件 / 2352 用例全绿**（含本轮新增：Calendar/Stepper/Lightbox/Breadcrumbs/Tokenizer/Slider/Markdown/i18n/Item/Carousel+Collapsible/Outline/CommandPalette/DateRange+DateTime/Toast/FileInput+MetadataList/TopNav+MobileNav/TreeList/PowerSearch/Chat 全家桶）
- **L2 DOM 一致性：2306 fixtures，0 ❌，组件 169/171**（2 个 n/a：Layer、Chat —— 官方无对应 React 组件导出）
- **L3 声明一致性：102/103 组件零 ❌**（唯一 ❌ 为 DateInput：其未移植的 Native/Touch/Wheel 表面的官方声明无处安放，正在由 `parity-css` 的 n/a 机制解决）
- 契约审计 0 阻塞项
- 新落地的公共基础设施：**i18n 体系**（31 份 locale + 122 份 english 逐字节 vendor + 自研 ICU 子集 + Provider/composables）、**Item**（行布局原语）、**Toast 命令式 API**、**Layer 关闭栈被 Dialog/Drawer/BottomSheet/菜单/Lightbox/CommandPalette/TopNav 全部复用**

### Wave 7（进行中）：技术债清理 + 工具加固

- Item 复用：List/ListItem、CheckboxList/RadioList、MenuRow/SelectorOption（消除 5 处内联行布局）
- i18n 接线：导航类 + 其余 13 个组件的硬编码英文
- Indicator 组件落地（复选框/单选/菜单/树的共同上游）
- `parity:css` 加固：① 声明必须可渲染（防止"声明面占位"混过 L3）② 正式 n/a 登记机制
- Lightbox 的 14 个 strict 类型错误修复（唯一挡全量 typecheck 的点）

## Wave 8 完成（深度补齐）：全部门禁转绿

| 门禁 | 结果 |
| --- | --- |
| `vue-tsc --noEmit` | **0 error** |
| `vitest run` | **189 文件 / 2544 用例全绿** |
| `parity:dom`（L2） | **2365 / 2365 fixtures，0 ❌**，172/175 组件（3 个官方无对应组件 → n/a） |
| `parity:css`（L3） | **104 / 104 组件零 ❌**；11 个「声明面占位」全部登记；14 个 n/a(登记) style key |
| `audit:contract` | **0 阻塞项** |
| 组件覆盖 | **103/103 目录 · 174/174 公开名** |

Wave 8 落地的子系统：
- **手势内核**：SnapPaging 真手势（UIKit VelocityTracker/WheelSegmenter/held-row/settle，新增 1663 行）、Switch `useSwitchTouch`（抬升/跟手/flip/spring/颜色淡化）、Lightbox `useZoom*`（pinch/ctrl+wheel/双击/惯性/拖拽关闭分层淡出）
- **自适应呈现**：`useAdaptivePresentation` + PowerSearch/Tokenizer 底部弹层与焦点 handoff
- **虚拟化**：Table 行/列窗口化（gap 渲染、aria-rowindex/colindex、固定列恒挂载、jsdom 无布局全量 fallback）+ `useScrollableArea`/`scrollGeometry` 提升为共享 composable
- **语法高亮**：CodeBlock 22 grammar / 41 标识符，token→CSS 与官方逐条镜像；Markdown fence/diff 复用同一解析（修正 ` ```diff- ` 误判）
- **原生/触摸 picker**：DateInput 57 ❌ → 0 ❌；DateTimeInput 63/63 ✅
- **导航接线**：AppShell 移动形态（mobile-bar + 正式 MobileNavToggle + `<dialog>` 抽屉）
- **Indicator 接入**：删除 ≈215 行重复指示器 CSS
- **模板层**：5 个官方页面模板（复用 42 个组件，0 自造组件），并修复 3 个真实构建缺陷（vite alias / 非法 CSS 注释 / SFC 注释提前闭合）

已知剩余（真实边缘能力，全部有登记）：软键盘子系统、手势 arena/合成器播放、Table 首帧窗口化、`CodeLanguage` 值 API、非 Gregorian 日历、完整 i18n 运行时行为、Templates 之外的 docsite/storybook、L5 视觉截图回归。

## Wave 9 完成（L5 视觉层建立 + 三个 P0 修复）

**新增第 3 层校验：L5 视觉回归**
- `scripts/parity/parity-visual.mjs`（Playwright + Chromium，自研逐像素 diff，零新增依赖）
- 10 个代表组件 **334 fixtures 全部 0.000% 差异**（两侧同一 theme.css + 同一字体，噪声地板为 0）
- **全量实测：2403 fixtures → 2148 ✅ / 204 ❌ / 51 ➖，147/176 组件通过**（L2/L3 完全没发现的真实视觉差异，例如 TextArea 外框高度、Toolbar、CodeBlock、ComplexSelector）

**P0 修复（由 w9-docs 审查发现）**
1. `gen-index` 把 104 个组件全输出为 `export type` → 主入口 `import {Button}` 报 TS1362，`vite build` 只产出 2.9KB 空壳。
   根因：`.vue` 不在 TS program 内，Symbol flags 判不出值导出。修法：源码级解析导出名（区分 `export type` / `*.types` / 内联 `type` / 本地 `export`），并与 TS 解析取并集；同时清理块内注释（曾导致重复导出）。
   现状：入口 import 冒烟 0 error；`vite build` 产出 **index.js 1.79MB / core.css 573KB**。
2. `packages/core/package.json` 的 `./styles.css` 指向不存在的 `src/styles/component-styles.css` → 改为构建产物 `./dist/core.css`。
3. 顺带修复 3 个真实构建缺陷（vite alias 顺序、3 个 CSS 文件用 `//` 注释导致 minify 失败、Layer.vue 注释内含 `*/` 提前闭合）。

**其余落地**：软键盘子系统（Layer/BottomSheet/ChatLayout 真实生效）、CodeLanguage 值 API + 9 语言、i18n 运行时（realm 共享/懒加载/RTL 双向规则/formatter 审计）、悬空 id 归一化（+11 fixtures）、TEMP-PENDING 清扫（+22 测试、PowerSearch 三 sheet 堆叠、Tokenizer 渐进列表、Lightbox usePager、BottomSheet 堆叠）、Indicator 接入、模板层。

**当前门禁（Wave 9 收口）**
| 门禁 | 结果 |
| --- | --- |
| typecheck | **0 error** |
| vitest | **199 文件 / 2826 用例全绿** |
| parity:dom | **2422 / 2422 fixtures，0 ❌** |
| parity:css | **104 / 104 组件零 ❌** |
| parity:visual | 147/176 组件通过（204 条待修，**下一波主任务**） |
| audit:contract | **0 阻塞项** |

**下一波（Wave 10）**：以 L5 的 204 条真实视觉差异为工作清单，按组件聚合成 5-6 个任务收口；同时补 `docs/09-known-gaps.md` 中 P0 级的 Tooltip/i18n 未接线项。

## Wave 10 完成（L5 视觉差异收口）

**核心成果：L5 从 204 条真实视觉差异 → 全部 0（按组件簇逐组归零）**

| 组 | 组件 | 修前 | 修后 |
| --- | --- | --- | --- |
| big | ComplexSelector / Typeahead / TypeaheadItem | 56.82% / 18.88% / 1.61% | **全部 0.000%** |
| layout | ProgressBar / TopNavItem / AppShell / Pagination / Section / LayoutContent / Overlay / Calendar | 3.4%–9.98% | **全部 0.000%** |
| content | Markdown / PowerSearch / Toast | 2.90% / 1.40% / 2.11% | **全部 0.000%** |
| size | CodeBlock / TextArea / Toolbar / TableSelectionToolbar / DropdownMenu 行 / SelectorOption / InputClearButton / Chat 气泡 / Citation / Switch / FieldLabel / FieldStatus / AlertDialog | 133 ❌ | **199 ✅ / 0 ❌** |

### 挖出的系统性根因（已写入 docs/02 §15）

1. **StyleX「后者胜出」被样式表拼接顺序反转**（约 60% 的差异）：官方 `stylex.props(共享base, 组件styles)` 编译期决定覆盖方向；Vue 同层单类规则按构建产物顺序拼接 → 共享 base 反压消费者。
   修法：复合选择器显式表达覆盖方向（`.astryx-item.astryx-dropdown-menu-item[data-size]` 等），不靠文件顺序。
2. **漏组合共享类**：官方 `stylex.props(...)` 每个实参都要有等价组合（base/textField/状态/disabled/nestedRing），漏一个丢一层样式。
3. **Vue 模板空白 × `white-space: pre`**：SFC 缩进在 `<pre>` 下变成真实文本行（CodeBlock 行高 20→100px）→ 改函数式 `h()` 构造。
4. **共享盒定高类误套消费者**：TextArea 误用单行盒定高类 → 多行被钉死 32px。
5. **重复 CSS / 条件样式写死**：TableSelectionToolbar 复制 Toolbar 规则反压；`:has()` 条件 flex 被无条件应用。
6. **harness 装配不对称**（假差异）：漏装 `src/theme/*.vue` 的 `<style>`、漏官方客户端注入的高亮样式 → 已修，Toast/Lightbox/CodeBlock 的假差异随之消失。

### 新增工程资产

- `parity:visual` 成为第 4 道门禁（`docs/visual/` + `scripts/parity/parity-visual.mjs`，Playwright + 自研逐像素 diff）
- L5 根因模式文档：`scripts/parity/README.md` §9「尺寸不同但差异率 0.000%」六类机制排查表
- 契约新增 §3 第 15 条（覆盖方向必须用复合选择器复刻）

## 项目收尾（2026-11-25，用户确认结束）

**验收标准（用户最终确认）**：数学一致 —— 官方公式/常量/算法/纯函数在 Vue 版逐值一致 + 五道自动门禁全绿（typecheck / vitest / L2 / L3 / L5 首帧）；真机手感与平台特性差异不在范围内（见 `docs/00` §7、`docs/09` 范围决策）。

### 最终交付状态

| 项 | 结果 |
| --- | --- |
| 组件覆盖 | **103/103 官方源码目录 · 174/174 公开组件名** |
| 类型 | `vue-tsc` **0 error** |
| 单测 | **213 文件 / 3080 用例全绿** |
| L2 DOM 一致性 | **2422 / 2422 fixtures，0 ❌** |
| L3 CSS 声明一致性 | **104 / 104 组件零 ❌** |
| L5 视觉一致性（首帧） | **0 ❌**（2371 通过 / 51 n/a） |
| 构建 | `index.js 1.79MB` + `core.css 573KB` |
| 契约审计 | 0 阻塞项 |
| 文档 | README + docs/00–09 + 174 份组件文档 + 155 份 parity 报告 + `docs/09` G1–G26 缺口编号 |

### Wave 11 落地（数学层收口）

- **手势内核**：官方 `src/gestures` 11,802 行 → 移植 6,798 行 + 1,250 行测试（GestureArena/7 类识别器/VelocityTracker/WheelSegmenter/touchAction/nativeScroll/命中路径，常量带 `@source` 逐条照抄）；Carousel 自建 1663 行 → 1257 行（净删 406 行重复实现）
- **触摸命中带**：1,684 行内核（44px 最小目标、邻居竞争、4ms 预算分帧、按下竞争），接入 16 个组件
- **TEMP-PENDING 治理**：152 条 → 86 条，全部编号（`G#` / `W10-A##`），18 条真实实现
- 另有 motion / Resizable / Swipe / 交互态 L5 在最终收尾中落地（详见各 parity 文档）

**项目状态：主路径交付完成，四层自动验证零差异；剩余项全部登记在 `docs/09-known-gaps.md` 并按范围决策标注。**

## 项目收尾（最终，2026-11-25 · Wave 14）

**范围决策（用户确认）**：数学一致 —— 官方公式/常量/算法/纯函数逐值一致 + **五道自动门禁**（typecheck / vitest / L2 / L3 / L5 首帧）全绿 + 契约审计 0 阻塞。真机手感、真实浏览器交互态视频级一致不在范围内（见 `docs/00` §7、`docs/09` 范围决策）。

### Wave 12（交互态 L5 功能性 bug 收口）

- **G27** DropdownMenu 指针按压打开模型：`popovertarget` invoker + 本次按压 click `preventDefault`；受控语义改官方 `isControlled ? controlledIsOpen : internalIsOpen`。
- **G28** 锚点解析：新增 `components/Layer/resolveAnchor.ts`（元素 → `$el` → `defineExpose({el})`），DropdownMenu / Layer / Popover / Tooltip 全部接线。
- **G31** Field 组合根稳定类：`fieldParts` 只输出有值键 + Field 显式合并 `className`（修复客户端 `el.className = undefined` 清空 `.astryx-field`）。
- 连带修复 MoreMenu 受控误判、菜单打开态触发器叠层与行 `:focus-visible` 焦点环。
- L5 交互态：DropdownMenu ❌47 → 0、TextInput ❌104 → 0、TextArea ❌0、Selector ❌11 → 0、DateInput ❌5 → 0（后两者 w13 完成）。

### Wave 13（motion 消费方迁移 + 共享层 bug）

- **M1–M8 全部完成**：SegmentedControl（`useSegmentedSelectionMotion` 首次移植）、AppShell（`useRailMotion`）、TopNav/MegaMenu（`animatorFor` + `menuOpen`）、MobileNav（共享 animator，净删 21 行私有 CSS 动画）、Outline（`reducedMotionFade`）、Carousel（projection/paging/rubberBand/bezier/themeTempo/UIKit 常量 re-export，`gestures.ts` 1247 → 814 行）、Lightbox（共享 animator 适配层）。
- 共享层 bug：`motion/animatedLayout.ts` 的 `pxClip` 内联轴映射与官方 `edgeClip` 相反 → 修正 + 4 条回归测试；MobileNav 迁移补回 `transition-timing-function` 声明面，L3 恢复 104/104。
- Selector / DateInput 交互态归零（focus 环方向、`:active` 叠层、Popover surface、Teleport 尺寸类、禁用焦点环）；TopNav/SideNavHeading 共 4 处 `setAnchorEl` 改 `resolveAnchor`。

### Wave 14（最后一批功能修复 + 文档对齐）

- **G29** CheckboxInput fine-pointer 按压漆：组件内最小实现写官方同一 `data-astryx-press` 属性 + 补官方三层漆；L5 交互态 `active` ❌14 → 0（单跑 77 条 ✅57 / ❌0 / ➖20）。
- **W10-A10** SideNav 移动形态接线（`topbar` / `drawer` / `drawer-content`，SideNav 自渲染 MobileNav 抽屉）；**W10-A12** SideNav `resizable` 接线（Resizable + ResizeHandle，测试 2 例通过）。
- 文档最终对齐：README、docs/00、docs/06、docs/09、docs/10、docs/11 与实测数字一致；`docs/04` / `docs/components` 由脚本重生成。

### 最终门禁（2026-11-25 实测，可复跑）

| 门禁 | 结果 |
| --- | --- |
| `vue-tsc --noEmit -p packages/core/tsconfig.json` | **0 error** |
| `vitest run` | **224 文件 / 3221 用例全绿** |
| `parity:dom`（L2） | **2422 / 2422 fixtures，0 ❌**（173/176 组件；3 个 n/a） |
| `parity:css`（L3） | **104 / 104 组件零 ❌**（1 ⚠️ 覆盖不足 / 11 ⚠️ 声明面占位 / 14 n/a 登记） |
| `parity:visual`（L5 首帧全量） | **2371 ✅ / 0 ❌ / 51 ➖**，组件 173/176（3 个 n/a：Chat/Indicator/Layer） |
| `parity:visual:states`（L5 交互态，默认 10 组件） | **✅ 623 / ❌ 0 / ➖ 352**，组件 **10/10 通过** |
| `audit:contract` | **106 目录、0 阻塞项 / 18 条提醒** |
| `gen-index --check` + `pnpm build` | **106 组件一致**；`dist/index.js` 2.05 MB + `dist/core.css` 621 KB |

**交付状态：主路径交付完成，五道自动门禁零差异；剩余项全部登记在 `docs/09-known-gaps.md` / `docs/10-todo.md` 并按范围决策标注。一页纸报告见 `docs/11-final-report.md`。**

## Wave 15–18 收尾（2026-11-25，用户要求停止并归档）

**已完成的功能补齐**：Markdown `isStreaming`（useStreamingText + fadeIn + 增量解析缓存）、Timestamp hover card（含 HoverCard 低层 `useHoverCard` API）、PowerSearch i18n（84 key/8 模块）、5 个输入组件的 `statusVariant='tooltip'` 与 `disabledMessage` 浮层、Slider 值 tooltip 状态机（8 个状态迁移）、Markdown/Link/MoreMenu 的 tooltip workaround 清理、SideNav 三种移动形态 + Resizable 接线 + Pagination `input` 变体 + TableHeaderCell tooltip（Wave 14 收尾）。

**系统性审计（本轮最重要的产出）**
- `docs/api-parity.md`：官方 `.d.ts` 逐符号比对（脚本 `scripts/audit-api-parity.mjs` 可复跑）。Wave 18 前后：模块级 **67.9% → 76.4%**、根入口 **82.4% → 87.8%**、缺失 **365 → 206**（严重 3 → 1）。
- `docs/silent-props.md`：全库 props 消费审计（106 目录 / 245 .vue / 2854 个运行时 prop）：**197 个完全未被消费**（其中 37 个属真·静默未登记缺口），97 个「接受但降级」；额外发现 **BaseProps 的 `style` 被 `defineProps` 截获丢失**（19 处）。

**Wave 18 落地**：utils 模块 +56 符号（plainDate/timeParser/dateParser/characters/inputAria 提升为共享）、SizeContext 模块（10 测试，未接线）、theme/syntax `defineSyntaxTheme`+tokens、CodeBlock Highlight API 6 符号、Markdown 插件族全套（协议/7 插件/remark/legacy parser/节点渲染器，已导出未接线）、`gen-index` 别名与类型分类两个真 bug 修复、`package.json` 补 4 个子路径导出。

**停止时状态**：typecheck **0 error** / 3273 测试全绿 / L2 2422 fixtures 0 ❌ / L3 104 组件 0 ❌ / 审计 0 阻塞 / 构建 2.19MB。剩余工作全部登记在 `docs/12-status-handover.md` 与 `docs/10-todo.md` P5。
