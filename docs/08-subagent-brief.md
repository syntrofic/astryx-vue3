# 子代理施工简报（维护 / 缺口收口阶段，2026-11-24）

> **历史文档**：这是 Wave 9 阶段的施工简报，保留给后续维护/接线子代理参考；项目已于 **2026-11-25 收尾**
> （最终门禁与交付状态见 [11-final-report.md](11-final-report.md)）。当前剩余工作以 [09-known-gaps.md](09-known-gaps.md)
> 与 [10-todo.md](10-todo.md) 为准。
>
> 你是 Syntrofic UI（Astryx 的 Vue 3 迁移版）的实现子代理。**动手前按顺序读完本文与列出的文档。**
>
> 阶段背景（原件写于 Wave 9）：官方 174 个公开组件名、103 个含公开导出的
> 官方目录**已全部有 Vue 实现**。你的任务通常来自 [09-known-gaps.md](09-known-gaps.md) 或 Lead 指定的
> parity 清除项。

## 0. 环境（第一步，否则 vite/vitest 起不来）

```bash
cd /Users/fengyuchen/Desktop/syntrofic-ui
bash scripts/setup-node.sh            # .tools/node 缺失时才需要
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
export PNPM=/Users/fengyuchen/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/pnpm/bin/pnpm.mjs
```

不要运行 `pnpm install` / `pnpm add`（Lead 统一管理）。禁止新增第三方依赖。

## 1. 必读

1. `AGENTS.md`（硬约束、三大高频坑、汇报格式）
2. `docs/02-porting-conventions.md`（**施工契约全文**：文件布局、API 映射、样式契约 §3 第 1-14 条、fixtures §7、parity 文档模板 §8）
3. `docs/01-architecture.md`（ADR-1/4/5：为什么这样移植）
4. `docs/06-verification.md`（验收命令、L2/L3 状态语义、`--check` 类命令）
5. `docs/09-known-gaps.md`（剩余缺口总表与建议收口顺序——本阶段任务的来源）
6. 参考样板：`packages/core/src/components/Text/README.md`（偏差/TEMP-PENDING 登记范例）、`components/Layer/README.md`（大型浮层子系统）、`components/Table/README.md`（虚拟化/插件/声明面）

## 2. 交付（每个改动单元）

组件目录 `packages/core/src/components/<Name>/`：
`<Name>.vue`（`<template>` + `<script setup lang="ts">` + `<style>` 非 scoped、包在 `@layer astryx-base`）、
`<Name>.types.ts`、`<Name>.fixtures.ts`（≥2 条、可 JSON 序列化、禁 `xstyle`）、`<Name>.test.ts`、`index.ts`、`README.md`；
外加 `docs/parity/<Name>.md`（DOM/样式/行为结论 + 偏差 + 未覆盖，模板见契约 §8）。

⚠️ 本阶段不新增"6 件套"缺件——先跑 `node scripts/audit-contract.mjs` 确认现状；缺件说明基线被破坏，先汇报。

## 3. 硬性要求（逐条）

- 逐行翻译官方 TSX：DOM 层级/顺序、条件渲染、aria、事件、键盘行为；样式声明逐条抄官方 `stylex.create`。
- 根元素：稳定类名 `astryx-<kebab>` + **与官方 `themeProps` 完全一致**的 `data-*` 反射（逐字符）。内部类只能是 `astryx-<kebab>__part` / `--modifier`。
- 令牌一律 `var(--token)`；已有 `styles/tokens.css` 提供 spacing/size/shadow 等，主题 CSS 提供颜色/字阶。
- **动态值形态镜像官方编译产物**：官方内联 `style` → 内联；官方「类 + CSS 变量」→ 内联变量 + 类规则（`parity:dom` 的 `@style` 差异是判据）。
- 时间/规模不可控的子系统（手势、i18n 接线、测量、复杂动画）可做最小等价实现，但必须在 `docs/parity/<Name>.md` 与 README 显式登记 `TEMP-PENDING`。
- **不得把已移植子系统写成"未移植"**：以下基础设施均已落地，只有"本组件未接线"才是事实——
  `src/theme`（Theme/MediaTheme/defineTheme/useTheme）、`src/i18n`（InternationalizationProvider + 31 locale）、
  `components/` 下的 Tooltip、Layer、List、Item、Indicator、InputGroup、Icon、Layout、ContextMenu 等。
  正确措辞示例：「Tooltip 子系统已移植（`components/Tooltip`），本组件尚未接线（TEMP-PENDING 接线）」。
- **i18n 接线优先用共享基础设施**：`import {registerEnglishFallback, useComponentTranslator} from '../../i18n'`
  + `i18n/generated-english/<Name>/...`；不要再写组件内 `*.i18n.ts` 英文 shim（已登记的旧 shim 在清扫时替换）。
- 只写任务指定目录；不动根 `package.json`、`packages/core/src/index.ts`、`docs/04`、`docs/05`、`.reference/`、其它组件目录。

## 4. 验收（全部跑，parity 参数直接跟组件名，不要加 `--`）

```bash
node_modules/.bin/vitest run <你的组件目录...>
node scripts/parity/parity-css.mjs <组件名...>
node scripts/parity/parity-dom.mjs <组件名...>
node scripts/audit-contract.mjs
```

`parity:css` 的 ⚠️ 需在 parity 文档解释；「声明面占位（无实现）」与共享样式模块的「覆盖不足」属预期，不是缺陷。
并行期间全量 `vue-tsc` 可能因他人文件报错：**只对你的文件负责**，汇报时注明「非本人范围」。
改动文档后如需检查生成物：`node scripts/gen-docs.mjs`（写 `docs/components/`）、`node scripts/gen-index.mjs --check`。

## 5. 汇报（返回给 Lead，简洁）

```
组件：<Name...>（官方 <LOC> 行）
文件：<新增/修改清单>
验收：test ✅(n) / parity:css <摘要> / parity:dom <摘要> / audit <摘要>
偏差 / TEMP-PENDING：<逐条或「无」>
已清项：<本条任务关掉的已知缺口条目，便于 Lead 更新 docs/09>
```
