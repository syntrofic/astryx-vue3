# Syntrofic UI — Astryx 的 Vue 3 迁移版

本项目是 [Astryx Design System](https://astryx.atmeta.com/)（Meta 开源，React 19 + StyleX，174 个组件）的 **Vue 3 迁移版**。
目标是：**与官方在 API、DOM 结构、数据属性、视觉表现（设计令牌/主题）上完全一致**，同时符合 Vue 的惯用写法。

> 当前实现以 [Astryx v0.7.23](https://github.com/meta/astryx/tree/v0.7.23) 为准。见[兼容性复核](17-compatibility.md)与[GitHub 接入](15-github-release.md)。下方带日期的统计及[旧交接记录](12-status-handover.md)是此前的开发快照。

---

## 1. 成功标准（逐级验收）

| 级别 | 标准 | 验收方式 |
| --- | --- | --- |
| L1 构建 | `pnpm build`、`pnpm typecheck` 通过 | 构建脚本 + `vue-tsc`（2026-11-25 实测：构建产出 `dist/index.js` 2.05 MB + `dist/core.css` 621 KB，typecheck 0 error） |
| L2 SSR DOM 一致 | 同一份 fixtures，React 版与 Vue 版 SSR 产出的 DOM 树（标签层级 / 文本 / `data-*` / 稳定类名 / ARIA）归一化后完全相同 | `pnpm parity:dom`（实测 2422/2422 fixtures，0 ❌） |
| L3 样式声明一致 | 每个组件的 CSS 声明集合与官方 StyleX 源解析出的声明集合一致（属性 + 值 + 令牌变量名） | `pnpm parity:css`（实测 104/104 组件 0 ❌） |
| L4 主题可换肤 | 使用官方 `theme.css` 后，`data-variant`/`data-size` 等反射属性驱动的主题覆盖生效 | 主题快照用例 + L5 视觉回归（7 套 theme.css 逐字节 vendor） |
| L5 视觉一致 | 同一 fixtures 的官方 React SSR 与 Vue SSR 当场渲染、逐像素比对（首帧）；交互态由独立 harness 覆盖 10 个代表组件 | `pnpm parity:visual`（实测 2371 ✅ / 0 ❌ / 51 ➖）+ `parity:visual:states`（623 ✅ / 0 ❌，10/10）；方法与限制见 [06-verification.md](06-verification.md) §3 |

> 一致性以**官方 npm 包 `@astryxdesign/core@0.7.23` 的源码与预构建 CSS** 为唯一事实来源，不靠截图猜测。

## 2. 事实来源（Reference）

`.reference/` 下安装了官方包（已 gitignore，可重建）：

```bash
pnpm run setup:reference   # 在 .reference/ 中安装 @astryxdesign/core@0.7.23 等
```

| 路径 | 内容 |
| --- | --- |
| `.reference/node_modules/@astryxdesign/core/src/<Name>/*.tsx` | **官方组件源码**（TS + StyleX），逐行翻译的依据 |
| `.reference/node_modules/@astryxdesign/core/src/<Name>/*.doc.mjs` | 机器可读文档：props 表、用法、可访问性、示例、主题面 |
| `.reference/node_modules/@astryxdesign/core/dist/astryx.css` | 官方全部组件预构建 CSS（314KB，StyleX 原子类） |
| `.reference/node_modules/@astryxdesign/core/src/reset.css` | 官方 reset（410 行，分 @layer） |
| `.reference/node_modules/@astryxdesign/theme-neutral/dist/theme.css` | 官方 neutral 主题：令牌变量 + `.astryx-*` 覆盖（30KB） |
| `.reference/node_modules/@astryxdesign/cli` | 官方 CLI，可 `component <Name>` / `docs <topic>` 查规范 |

## 3. 范围与分层（Tier）

174 个公开组件名、124 个官方源码目录。按依赖顺序分 6 层；**精确的目录归属以
[04-component-parity-matrix.md](04-component-parity-matrix.md) 的 Tier 表为准**（该表由
`scripts/extract-specs.mjs` 生成，每个官方目录只属于一个 Tier）：

- **Tier 0 地基（16 目录 / 3 公开名）**：`theme`（`Theme` / `MediaTheme` / `defineTheme` / `useTheme` / `generateThemeRules`）、
  `utils`、`hooks`、`i18n`（`InternationalizationProvider` + 31 份 locale catalog）、`palette`、`motion`、`keyboard`、
  `gestures`、`animator`、`dragToSnapPoints`、`virtualization`、`internal`、`privateAttributes`、`reorderable`、
  `SizeContext`、`InteractiveRoleContext`。Vue 侧落在 `packages/core/src/{theme,utils,composables,i18n}/`
  （官方 `hooks` → 本仓库 `composables`）；`animator`/`gestures`/`motion`/`virtualization` 等工具模块
  已作为独立模块移植（`packages/core/src/gestures/`、`motion/` 等；缺口与余量见 [09-known-gaps.md](09-known-gaps.md)）。
- **Tier 1 布局与文本（20 目录 / 26 公开名）**：Layout、Stack、HStack、VStack、Center、Grid、Section、Divider、
  AspectRatio、VisuallyHidden、ScrollableArea、OverflowList、Toolbar、Text、Heading、Code、CodeBlock、Blockquote、Kbd、Link。
- **Tier 2 基础交互（29 目录 / 31 公开名）**：Avatar、AvatarGroup、Badge、Banner、Breadcrumbs、Button、ButtonGroup、
  Card、ClickableCard、EmptyState、Icon、IconButton、Indicator、InfoTip、Item、Layer、Overlay、Popover、ProgressBar、
  SelectableCard、Skeleton、Spinner、StatusDot、Thumbnail、Timer、Timestamp、ToggleButton、Token、Tooltip。
- **Tier 3 表单（22 目录 / 30 公开名）**：CheckboxInput、CheckboxList、ComplexSelector、DateInput、DateRangeInput、
  DateTimeInput、Field、FieldStatus、FileInput、FormLayout、InputGroup、MultiSelector、NumberInput、RadioList、
  SegmentedControl、Selector、Slider、Switch、TextArea、TextInput、TimeInput、Typeahead。
- **Tier 4 复杂容器（30 目录 / 69 公开名）**：AlertDialog、BottomSheet、Calendar、Carousel、Chat 全家桶、Citation、
  Collapsible、CommandPalette、ContextMenu、Dialog、Drawer、DropdownMenu、HoverCard、Lightbox、List、Markdown、
  MetadataList、MoreMenu、Outline、Pagination、PowerSearch、Stepper、TabList、Table、Toast、Tokenizer、TreeList；
  以及无公开导出的内部目录 `Resizable` / `SnapPaging` / `Swipe`（**均已移植**，见 `components/{Resizable,Swipe}` 与 `components/Carousel`；余量见 docs/09）。
- **Tier 5 应用骨架与数据（7 目录 / 15 公开名）**：AppShell、MobileNav、NavIcon、SideNav、TopNav；
  内部目录 `NavItem` / `NavMenu`（无公开导出）。页面模板（Templates）不属于 core 公共 API，
  见 [templates.md](templates.md)。

业务项目可通过 `@syntrofic/cli` 安装或升级 AI 指导，离线查询同版本的 Vue 组件、组合函数、设计令牌和模板，并用 `doctor` 检查接入状态。当前从源码打包安装。[CLI 安装指南](../packages/cli/README.md)

Astryx CLI 的其他工作流、StyleX 构建插件和 Vibe 测试属于独立范围。

## 4. 包结构

```
packages/
  core/            @syntrofic/core — Vue 组件 + 主题引擎 + i18n + composables + utils + styles
  cli/             @syntrofic/cli — 业务项目 AI 指导与离线 Vue 文档查询
  theme-<slug>/    @syntrofic/theme-<slug> — 7 套官方主题逐字节 vendor
                   （neutral / butter / chocolate / gothic / matcha / stone / y2k，每套一个包）
apps/
  playground/      Vite + Vue 演示/对比应用（含 5 个官方页面模板，见 templates.md）
scripts/           规格抽取、令牌抽取、index/文档生成、主题 vendor、一致性校验、契约审计
docs/              架构、契约、令牌、矩阵、校验、进度、缺口（09）
```

## 5. 分工与协作

- **Lead（root agent）**：架构决策、契约文档、共享文件（`packages/core/src/index.ts`、`package.json`、`docs/04`、`docs/05`）、批次划分、核验、风险处置。
- **实现子代理**：每个代理拥有**互不重叠的写入范围**（一个或多个组件目录），按 [02-porting-conventions.md](02-porting-conventions.md) 施工，返回一致性说明与偏差。
- **共享任务板**：`team_task_*`。任务写明写入范围与验收命令；子代理完成前必须自测。

## 6. 当前阶段（2026-11-25 · 收尾完成 / Wave 14）

- **覆盖**：官方 174 个公开组件名 / 103 个含公开导出的源码目录**已全部有 Vue 实现**
  （`packages/core/src/components/` 下 **106 个组件目录** = 103 个公开名目录 + `InternationalizationProvider`
  + 内部子系统 `Swipe` / `Resizable`；Tier 0 地基在 `packages/core/src/{theme,utils,composables,i18n}/`）。
- **门禁基线（2026-11-25 收尾实测，可复跑）**：`vue-tsc --noEmit` **0 error**；vitest **224 文件 / 3221 用例全绿**；
  `parity:dom` **2422 / 2422 fixtures，0 ❌**（173/176 组件，Chat/Indicator/Layer 官方无对应导出 → n/a）；
  `parity:css` **104 / 104 组件零 ❌**；`parity:visual`（L5 首帧全量）**2371 ✅ / 0 ❌ / 51 ➖，173/176 组件**；
  `audit:contract` **106 目录、0 阻塞项**。数字与命令见 [06-verification.md](06-verification.md)。
- **Wave 12–14（收尾三波）**：① w12 交互态 L5 功能性 bug 收口（G27 指针按压、G28 锚点解析、G31 Field 根类、
  MoreMenu 受控语义；DropdownMenu/TextInput/TextArea/Selector/DateInput 交互态归零）→ ② w13 motion 消费方迁移
  （M1–M8：SegmentedControl/AppShell/TopNav/MobileNav/Outline/Carousel，共享层 `pxClip` 方向 bug 修复，Carousel
  `gestures.ts` 1247 → 814 行）→ ③ w14 功能收尾（G29 CheckboxInput 按压漆、SideNav 移动形态/resizable、Pagination
  `input`/`pageSizeOptions`、TableHeaderCell 截断 tooltip、Slider `labelTooltip`、5 个组件 i18n shim 替换）+ 文档/状态
  最终对齐（本文件、README、docs/06、docs/09、docs/10、docs/11）。详见 [05-progress-log.md](05-progress-log.md) 的
  「项目收尾（最终）」与 [09-known-gaps.md](09-known-gaps.md) §3。
- **维护入口**：`node scripts/gen-docs.mjs` 重新生成 `docs/components/`；`node scripts/extract-specs.mjs`
  重新生成 `docs/04`；`node scripts/gen-index.mjs --check` 校验公共入口；命令全集见 [06-verification.md](06-verification.md)。
- **入口/构建已修复**：原 P0 的根入口 type-only（G21）与构建产物不完整（G22）已收口——`gen-index --check` 通过、
  `pnpm build` 产出 `dist/index.js`（2.05 MB）+ `dist/core.css`（621 KB）；`sideEffects` 缺 `.ts`（G30）亦已修复。
  消费可用根入口 `@syntrofic/core` 或子路径 `@syntrofic/core/<Name>`。
- **仍未收口**：见 [09-known-gaps.md](09-known-gaps.md)（**G20 待修 bug**；G1/G5/G7/G11/G12/G14/G16/G23/G26 子系统与
  W10-A 接线清单）与 [10-todo.md](10-todo.md)（P0–P4 排序）。

## 7. 验收标准（最终决策，2026-11-25）

项目的验收边界由用户明确定为 **「数学一致」**：官方源码中的公式、常量、算法、纯函数行为在 Vue 版中逐值一致，并通过**五道自动门禁**（typecheck / vitest / L2 / L3 / L5 首帧）+ 契约审计。

| 层 | 验收方式（2026-11-25 实测） | 是否阻塞交付 |
| --- | --- | --- |
| 类型 | `vue-tsc --noEmit` **0 error** | ✅ 阻塞 |
| 单元测试（含纯函数/算法逐值断言） | `vitest` **224 文件 / 3221 用例全绿** | ✅ 阻塞 |
| L2 DOM 结构 | `parity:dom` **2422 / 2422 fixtures，0 ❌**（173/176 组件；3 个官方无对应导出 → n/a） | ✅ 阻塞 |
| L3 CSS 声明 | `parity:css` **104 / 104 组件 0 ❌**（⚠️ 已在 parity 文档逐条解释） | ✅ 阻塞 |
| L5 首帧视觉 | `parity:visual` 全量 **2371 ✅ / 0 ❌ / 51 ➖，173/176 组件** | ✅ 阻塞 |
| 契约审计 | `audit:contract` **106 目录、0 阻塞项**（18 条提醒） | ✅ 阻塞（CI 可 `--strict`） |
| L5 交互态（hover/按下/打开） | 默认 10 代表组件 **✅ 623 / ❌ 0 / ➖ 352，10/10**；只覆盖截图状态，非全组件、非视频级 | ❌ 不阻塞（尽力覆盖） |
| 真机手感（惯性/键盘/触控延迟/iOS 特性） | 人工真机测试 | ❌ **不在范围内**（docs/09 范围决策） |
| 真实浏览器交互态「视频级一致」 | 需真机录屏逐帧比对；**无法自动证明** | ❌ **不在范围内** |
| 动画过程帧 / 长按滑动连续轨迹 | 目前只有 jsdom 单测 + L5 首帧/状态截图 | ❌ 不阻塞（docs/10 P2 F1–F7） |

**数学一致的判定依据**：官方纯函数被逐函数移植并有逐值测试（例：Carousel 手势内核 26 例、历法转换 81 例含 1461 天逐日 Intl 交叉验证、spring/bezier 常量逐条照抄）。凡属"平台行为差异"（iOS 视口、浏览器事件合并频率、真机触感）导致的差异，不属于本项目缺陷，也不在本项目可自动证明的范围内。
