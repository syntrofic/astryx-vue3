# Astryx Vue 3 — 社区移植（原 Syntrofic UI）

Meta 开源设计系统 [Astryx](https://astryx.atmeta.com/)（React 19 + StyleX，174 个公开组件）的 **社区 Vue 3 迁移实现**。与 Meta 无附属关系。仓库：[syntrofic/astryx-vue3](https://github.com/syntrofic/astryx-vue3)。
目标：在 **API、DOM 结构、`data-*` 契约、视觉（设计令牌/主题）** 上与官方一致，同时符合 Vue 惯用写法。

**2026-11-26 接手状态。** 五个包及官网已通过构建，五包的 **1,221 个公开调用签名**已通过严格审计。固定版来源、组件验证结果和复跑方法见[状态交接](docs/12-status-handover.md#接手入口)。

## 安装

```sh
pnpm add @syntrofic/core
pnpm add -D @syntrofic/cli
```

组件库是 `@syntrofic/core`（全部 174 个组件、样式与 `styles.css`/`tokens.css` 入口）。`lab`、`charts`、`richtext`、`vega` 与 7 个主题包同版本维护，按需单独安装。发布流程见 [npm 发布](docs/15-npm-publish.md)。按需样式（`@syntrofic/core/css/base.css` + `@syntrofic/core/css/<Component>.css`）见 [On-demand CSS](docs/16-on-demand-css.md)；完整的 `styles.css` 仍然可用。

运行 `pnpm exec syntrofic init` 把 Vue 组件、模板和令牌的查询方式写入项目的 `AGENTS.md`。也可以用
`init --to skills` 安装成项目 Skill。用 `doctor` 检查接入状态，升级后用 `upgrade --apply` 刷新指导。[安装与查询命令](packages/cli/README.md)

## 当前支持范围

可以通过包入口导入组件，开发中文和英文 Vue 网站。以下能力暂不支持。

| 能力 | 状态 | 使用影响 |
| --- | --- | --- |
| 全库无障碍合规保证 | 暂不支持 | 全量 Storybook 扫描覆盖 3,029 个故事，发现 18 项基线外问题。键盘操作和读屏能力按网站实际使用的页面验收。 |
| 全库从右往左（RTL）布局与交互 | 暂不支持 | 阿拉伯语、希伯来语等界面需要单独验证布局、控件顺序和交互方向。 |
| 通过 CLI 复制 `CodeBlock` 源码 | 暂不支持 | 这一路径的 SSR 消费验证尚未通过。可直接从 `@syntrofic/core/CodeBlock` 导入组件。其他 181 个源码复制目标已通过独立消费验证。 |

```bash
# Node.js 22+ 与 pnpm 11
pnpm install --frozen-lockfile
pnpm setup:reference # 重建 .reference/（官方 @astryxdesign/core@0.7.17 参考包，已 gitignore）
pnpm gen:tokens      # 从官方 astryx.css 抽取基础令牌 + @property
pnpm gen:specs       # 生成 174 份组件规格 + docs/04 一致性矩阵
pnpm vendor:theme    # 主题 CSS 逐字节 vendor（--check 只校验 sha256，不写入）
pnpm gen:index       # 生成 packages/core/src/index.ts（--check 只校验）
pnpm gen:docs        # 由组件 README + parity 文档生成 docs/components/
pnpm dev             # playground（Vite + Vue，含 5 个官方页面模板）
pnpm test            # 组件单测（vitest + jsdom）
pnpm typecheck       # vue-tsc strict
pnpm parity:css      # L3：CSS 声明级一致性（官方 StyleX 源码 vs 我们的 SFC）
pnpm parity:dom      # L2：SSR DOM 级一致性（官方 React vs Vue，同一 fixtures）
pnpm parity          # L2 + L3 全量（scripts/parity/run-all.mjs）
pnpm audit:contract  # 组件 6 件套 / 稳定类名 / parity 文档审计（写 docs/AUDIT.md）
pnpm check           # typecheck + test + parity:css + parity:dom
```

> **历史验收快照（2026-11-25，Wave 14）**：官方 **174/174 公开组件名**已实现（**103/103** 含公开导出的官方目录
> 全覆盖；`packages/core/src/components/` 下 **106 个组件目录** = 103 个公开名目录 + `InternationalizationProvider`
> + 内部子系统 `Swipe`/`Resizable`）。五道自动门禁全绿：typecheck 0 error · vitest **224 文件 / 3221 用例** ·
> L2 **2422 / 2422 fixtures，0 ❌** · L3 **104 / 104 组件零 ❌** · L5 首帧 **2371 ✅ / 0 ❌ / 51 ➖（173/176 组件）**；
> 契约审计 **0 阻塞项**。一页纸交付快照见 [docs/11-final-report.md](docs/11-final-report.md)。当时的缺口编号和验收记录见
> [docs/09-known-gaps.md](docs/09-known-gaps.md) 和 [docs/10-todo.md](docs/10-todo.md)。
>
> ✅ **入口/构建已修复**（原 docs/09 G21/G22）：`packages/core/src/index.ts` 的组件已恢复**值导出**
> （`node scripts/gen-index.mjs --check` 通过，106 个组件一致），`pnpm build` 产出 `dist/index.js`（2.05 MB）+
> `dist/core.css`（621 KB）；根入口 `import {Button} from '@syntrofic/core'` 与子路径 `@syntrofic/core/<Name>` 均可用。

若 macOS 的 Node 因代码签名无法加载 Rolldown，可运行 `DSH_NODE=/path/to/node bash scripts/setup-node.sh`，再将 `$PWD/.tools/node/bin` 加入 `PATH`。

## 移植方法

官方 npm 包 `@astryxdesign/core` **附带完整 TypeScript 源码**（124 个目录、33 万行）、272 份机器可读 `doc.mjs`、
以及预构建 CSS；主题是纯 CSS 自定义属性（`theme.css`），组件对外暴露**稳定类名 + `data-*` 反射**。
因此本项目的移植方式是「**源码逐行翻译 + CSS 契约照搬 + 自动化一致性校验**」，而不是凭截图复刻。

| 层 | 做法 |
| --- | --- |
| 令牌/主题 | 官方 `theme-*/theme.css`、`reset.css` **逐字节 vendor**；基础令牌从官方 `astryx.css` 的 `:root`/`@property` 抽取 |
| 组件样式 | 官方 `stylex.create` 的声明逐条翻译为 `@layer astryx-base` 下的普通 CSS，选择器用稳定类名 + `data-*` |
| 组件逻辑 | React 组件逐行翻译为 Vue SFC（`<script setup lang="ts">`），hooks → composables |
| 一致性 | L2 SSR DOM 比对 + L3 声明级比对 + 契约审计，全部脚本化（见 `docs/06-verification.md`） |

## 目录

```
packages/core/           @syntrofic/core：组件、主题引擎、i18n、composables、utils、styles
packages/theme-*/        7 套官方主题（neutral / butter / chocolate / gothic / matcha / stone / y2k，逐字节 vendor）
apps/playground/         Vite + Vue 演示应用（含 5 个官方页面模板，见 docs/templates.md）
scripts/                 规格抽取、令牌抽取、代码/文档生成、parity 校验、契约审计
docs/                    架构 ADR、移植契约、令牌地图、一致性矩阵、校验方法、进度日志、缺口清单、parity 报告
.reference/              官方包参考安装（gitignored，由 scripts/setup-reference.mjs 重建）
```

## 文档

- [总览与目标](docs/00-overview.md)
- [架构决策 ADR](docs/01-architecture.md)
- [移植契约（施工规范）](docs/02-porting-conventions.md)
- [令牌地图](docs/03-token-map.md)
- [组件一致性矩阵（生成物）](docs/04-component-parity-matrix.md)
- [进度日志](docs/05-progress-log.md)
- [一致性校验](docs/06-verification.md)
- [子代理施工简报](docs/08-subagent-brief.md)
- [已知缺口与收口顺序](docs/09-known-gaps.md)
- [待办清单](docs/10-todo.md)
- [最终交付报告](docs/11-final-report.md)
- [官方页面模板移植](docs/templates.md)
- [契约审计报告](docs/AUDIT.md)
- 单组件：`packages/core/src/components/<Name>/README.md` + `docs/parity/<Name>.md` +
  [生成版组件文档](docs/components/INDEX.md) / [组件规格](docs/specs/INDEX.md)

## 当前状态（五道自动门禁全绿 + 契约审计 0 阻塞，2026-11-25 实测）

| 门禁 | 命令 | 结果 |
| --- | --- | --- |
| 类型 | `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json` | **0 error** |
| 单测 | `node_modules/.bin/vitest run` | **224 文件 / 3221 用例全绿** |
| L2 DOM 一致性 | `node scripts/parity/parity-dom.mjs` | **2422 / 2422 fixtures，0 ❌**（173/176 组件；Chat/Indicator/Layer 官方无对应导出 → n/a） |
| L3 CSS 声明一致性 | `node scripts/parity/parity-css.mjs` | **104 / 104 组件零 ❌**（1 共享样式覆盖不足 ⚠️ / 11 声明面占位 ⚠️ / 14 个 n/a 登记） |
| L5 首帧视觉一致性 | `node scripts/parity/parity-visual.mjs` | **2371 ✅ / 0 ❌ / 51 ➖，173/176 组件**（3 个 n/a） |
| L5 交互态视觉（默认 10 组件） | `node scripts/parity/parity-visual-states.mjs` | **✅ 623 / ❌ 0 / ➖ 352，10/10 组件通过**（截图状态，非全组件、非视频级） |
| 契约审计 | `node scripts/audit-contract.mjs` | **106 目录、0 阻塞项 / 18 条提醒** |
| 构建/入口 | `node $PNPM --filter @syntrofic/core build` + `node scripts/gen-index.mjs --check` | **dist/index.js 2.05 MB + dist/core.css 621 KB；106 组件一致** |

覆盖：**103/103 官方源码目录 · 174/174 公开组件名**（`components/` 下 106 目录）。
**验收边界（用户确认）**：数学一致 —— 官方公式/常量/算法/纯函数逐值一致 + 五道自动门禁全绿；真机手感与平台特性差异不在范围内（见 `docs/09` 范围决策）。
**明确的能力边界**：L5 只证明「SSR 首帧 + 10 个代表组件的截图交互态」；**真实浏览器交互态的视频级一致无法自动证明**，动画过程帧/长按滑动连续轨迹与真机手感均属范围外（见 `docs/00` §7、`docs/06` §3.3）。
剩余边缘能力（手势 arena 余量、软键盘接线、SizeContext、Layer 作用域等）见 [`docs/09-known-gaps.md`](docs/09-known-gaps.md) 与 [`docs/10-todo.md`](docs/10-todo.md)。

## 许可

移植代码采用 [MIT 许可证](LICENSE)，保留 [Astryx 许可](LICENSES/Astryx-MIT.txt)及[第三方署名](ACKNOWLEDGEMENTS.md)。各主题的 CSS 和字体来源见主题包 README 与 `VENDORED.json`。
