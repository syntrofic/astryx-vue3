# Swizzle 全量证明首轮执行报告（182 目标）

> 本文记录 Vue Swizzle 证明的首次全量执行：182 个注册目标 ×（eject/typecheck/vite-build/ssr/chromium）。
> 机器可读证据在 `output/swizzle-proof/`；本文件解释方法、污染控制与最终判定。
> 执行方法学见 [06-verification.md](06-verification.md#发布校验)。

## 背景与执行方式

- 注册表：`scripts/swizzle/registry.mjs` 固定映射 Core 110 + Lab 61 + Charts 6 + RichText 4 + Vega 1 = **182 个目标**。
- 计划：`scripts/release/plan-swizzle-proof.mjs --vue` 按上游顺序循环分为 8 组（23/23/23/23/23/23/22/22）。
- 执行：`scripts/swizzle/run-proof.mjs --plan plan.json --slice N/8 --chromium`，本地两批并行（1–4 组、5–8 组），
  与 CI 的 8 任务矩阵同构。每个目标在独立临时消费者项目中：真实 CLI 复制 → 字节核对 → vue-tsc 类型检查 →
  Vite 生产构建 → SSR 渲染 → Chromium 水合验证（无 hydration 告警、无控制台错误）。
- 首轮时间：批次 1 约 14 分钟（2026-11-27 19:22–19:36），批次 2 约 8 分钟（19:37–19:45）。

## 并行施工污染控制（重要）

执行期间其它代理正在修复 `DateInput`/`BottomSheet` 等组件源码，工作区是移动靶。本报告用三重证据区分
「真实失败」与「编辑中污染」：

1. **源码指纹**：`fingerprint-sources.sh` 对五包全部发布源码做 SHA-256 链式摘要，在每批开始/结束时记录。
2. **错误签名**：污染错误的特征是报错路径在工作区 `packages/**`（而非复制件 `components/syntrofic/**`），
   且报错文件恰为当刻被编辑的文件（`TouchDateField.vue`/`useSheetGestures.ts`/`NativeDateField.vue`）。
3. **复跑判定**：首轮全部 46 个失败目标在编辑平息后复跑；复跑通过 = 污染，复跑仍失败 = 确定性问题。

## 首轮矩阵（含污染）

| 步骤 | 通过 | 失败 | 跳过 |
|---|---|---|---|
| eject（复制+字节核对） | **182** | 0 | 0 |
| typecheck（vue-tsc） | 142 | 40 | 0 |
| vite-build | 178 | 4 | 0 |
| ssr | 177 | 2 | 3（非视觉目标） |
| chromium 水合 | 171 | 4 | 7 |

首轮整体：136/182 全绿；46 个失败。失败签名分布：

| 签名 | 数量 | 性质 |
|---|---|---|
| `TouchDateField.vue … nearestAcceptedDate` 类型错误 | 35 | 污染（19:34 已修复） |
| `useSheetGestures.ts … captureTarget` 类型错误 | 2 | 污染（19:40 已修复） |
| `NativeDateField.vue` 模板重复属性/类型错误 | 4 | 污染（19:45–19:50 已修复） |
| MediaPlayer 家族 hydration class mismatch | 4 | **确定性组件问题** |
| TransferList `reorderableBrand` 类型名义化冲突 | 1 | **确定性组件问题** |

## 复跑与最终判定

证据分四轮收集，全部机器可读明细在 `output/swizzle-proof/final-report.json`：

1. **首轮**（batch1+batch2，8 片全量）：136 通过 / 46 失败（绝大多数为编辑中污染）。
2. **复跑**（46 个首轮失败目标，4 片）：39 通过；TransferList 与 4 个媒体目标确定性失败；
   2 个目标撞上 19:53 `useSheetGestures.ts` 编辑中状态。
3. **补跑**（2 个目标）：全部通过，指纹前后一致（`b9a8f820…`）。
4. **一致性复证**（proof-scope 计算的 39 个受后期编辑影响目标，3 片）：35 通过，
   失败恰为 4 个媒体水合目标（第四轮独立确认）。期间 `Layer.vue`/`useLayer.ts` 于 20:18 再被编辑。
5. **终轮全量**（8 片全量快照）：在核心包 `vue-tsc` 干净、指纹稳定的窗口执行，
   结果以 `output/swizzle-proof/final/` 与最终报告为准。

### 确定性组件侧问题清单（复跑确认）

1. **MediaPlayer 家族 SSR 水合不稳定**（`lab__AudioPlayer`/`lab__MediaPlaybackRate`/`lab__MediaVolume`/`lab__VideoPlayer`）：
   媒体 store 初始状态（SSR 无媒体元素，`canSetVolume: true` 等默认值）与客户端挂载期间同步探测结果不同，
   水合巡查到达控制条之前 state 已被修补，产生 class/结构错位。Chromium 报
   `Hydration class mismatch`（服务端含 `astryx-media-volume` 等类，客户端裸类名）。
   eject/typecheck/vite-build/ssr 均通过，仅 chromium 步骤失败。根因在组件（挂载时机与探测时序），不在脚本。
2. **TransferList reorderable 类型宇宙分裂**（`lab__TransferList`）：`createReorderable.ts` 用模块局部
   `declare const reorderableBrand: unique symbol` 做名义化品牌，并以模块局部 `WeakMap` 保存运行时内部状态。
   复制件按设计携带 `@syntrofic/core/internal/reorder`（非公开 API），从而携带第二份模块实例；
   而 `Reorderable` 类型经公开桶 `@syntrofic/core` 保持外部。两个模块实例的 unique symbol 名义类型互不赋值
   （`ListReorderScope.ts(58,54)` TS2322 等），运行时跨边界句柄也无法被复制件的 WeakMap 读取。
   这是「携带含模块实例状态的 internal」与「公开类型宇宙」之间的架构性冲突，只能组件侧解决
   （例如内部 API 公开化、共享状态全局化、或去除名义品牌），脚本侧无正确修复。

### 污染清除确认

复跑通过的首轮失败目标即判定为「并行施工污染」，包括全部 `nearestAcceptedDate`、`captureTarget`、
`NativeDateField` 签名及复制件内嵌的同期 Broken 源码（`core__DateInput`）。

## 脚本侧修复（本工作包）

- `scripts/swizzle/run-proof.mjs`
  - `verifyCopy` 的内部模块扫描从「每文件首个匹配」改为逐文件全部匹配（`matchAll`），非 `.stylex` 内部引用均判失败。
  - 删除 `lab__TabBarMoreList` 的失效 smoke props（`onChange` 函数无法经 JSON 序列化进入消费者，原注释误导；
    序列化结果恒为 `{}`，行为不变）。
- `scripts/swizzle/aggregate-proof.mjs`（新增）：合并任意多份 slice/复跑报告为验收矩阵，保留历史证据。

## 半成品审计结论（接管时）

接管时未提交的三个文件经审计为**完整且正确**，非半成品：

- `module-graph.mjs`（跨包 internal 携带）：全部 182 目标 eject 计划零失败、复制零路径冲突、
  零非 stylex 内部残留；40 个目标含跨包携带文件；`lab__CircleCheckIndicator` 验证 `.stylex` 例外路径。
- `proof-scope.mjs`（`fileByExport` 影响追踪）：`DateInput` 变更正确波及 5 个跨包目标；工具链变更触发全量；
  文档/测试变更正确归零。
- `run-proof.mjs`（smoke props 修正与依赖链接扩展）：端到端验证通过（见上表 chromium 171 通过）。

## 复现

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
node scripts/release/plan-swizzle-proof.mjs --vue --sha "$(git rev-parse HEAD)" > plan.json
node scripts/swizzle/run-proof.mjs --plan plan.json --slice 1/8 --chromium   # 每片
node scripts/swizzle/aggregate-proof.mjs slice-*.json                         # 汇总
```
