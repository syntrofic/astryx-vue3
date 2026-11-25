# 公开 API 面差异审计（API Parity Audit）

> **生成方式**：`node scripts/audit-api-parity.mjs`（纯 Node，无新依赖；正则解析 `.d.ts` / `index.ts` 的 export 声明）。本文件是脚本生成物，**数据请勿手工编辑**（要改口径改脚本）；叙述性结论与补齐建议在 §5 / §9。
> **官方基线**：`@astryxdesign/core@0.7.17` 的 `dist/**/*.d.ts`（`package.json#exports` + 根 `index.d.ts` 定义的公开面）。**我方**：`packages/core/src/**/index.ts` + 根 barrel。快照日期 2026-11-25。

---

## 0. 结论摘要

| 指标 | 数值 | 说明 |
| --- | ---: | --- |
| **模块级匹配率** | **76.4%** | 1425 / 1864（对 142 个公开模块逐模块求和） |
| **符号级覆盖率（去重）** | **87.5%** | 1445 / 1651 官方公开符号可从某个我方 barrel 或根 barrel 取到（含位置漂移与结构性重命名）；分母含官方「仅子路径」模块，故低于全局 barrel 口径 |
| **全局 barrel 匹配率** | **87.8%** | 1299 / 1479：决定 `import {X} from '@syntrofic/core'` 的真实可用面 |
| **缺失符号（去重）** | **206** | 严重（组件 value）**1** / 中（hook·函数·常量）**85** / 低（类型）**120** |
| — 其中「实现已有、只差公开导出」 | 37 | 多数 1 行 re-export 即可；多份组件内副本需先抽共享模块（§5.2 成本列） |
| — 其中「完全没实现」（value） | 169 | 需要真正移植；工作量总览见 §9.1 |
| **主入口缺失（根 barrel）** | **166** | 官方根 `index.d.ts` 闭包里、当前 `@syntrofic/core` 根入口 import 不到的**可移植**符号（最硬口径，§5.4；另 14 个 StyleX 样式对象不计） |
| 位置漂移（我方已导出，只是不在官方那个模块） | 159 | 不影响主入口可用性；按官方子路径严格 import 时算差异（§7） |
| 结构性重命名 / 已内联等价 | 13 | 能力在、名字不同（§8，人工核对登记，不算缺口） |
| value/type 错位（官方 value，我方 type-only） | 0 | **值是导不出来的**，属真实缺陷（§6） |
| 多出符号（我方有、官方没有 → Vue 增补） | 844 | 值 487 / 类型 357，需登记（§6） |
| 有真缺失的模块 | 26 / 142 | 逐模块见 §4 |

**判定口径（关键）**：一个符号算「缺失」= 官方**公开模块**（根 barrel 或 `package.json#exports` 子路径）里有，而我方在官方同名模块的 barrel 里没有、根 barrel 也没有。三类不算缺失：（a）**位置漂移**（官方在 A 导出、我方在 B 导出，根 barrel 可导入）；（b）**结构性重命名/内联**（官方独立模块，我方内联进其它组件，能力等价）；（c）**官方子路径独有**（官方根 barrel 也没有，如 `CodeBlock/languages/*`）——除非我方源码里完全没有该符号。

---

## 1. 方法学

1. **官方符号来源**：`dist/<Module>/index.d.ts` 的 export 声明（`export {}`、`export type {}`、`export *`、`export declare const|function|interface|type`）。这也是官方 `package.json#exports` 的 `types` 入口 = 消费者实际看到的公开类型面。
2. **我方符号来源**：`packages/core/src/components/<Module>/index.ts`（106 个组件 barrel）、`packages/core/src/{theme,composables,i18n,utils}/index.ts`（共享模块）、根 `packages/core/src/index.ts`；`export *` 递归展开（深度 ≤12，环检测）。
3. **符号种类**：`export type {}` / `interface` / `type` 别名 → **type**；`const / let / function / class / enum / namespace` 与普通 `export {}` → **value**。值导出里 PascalCase → **组件**；`useXxx` → **hook**；其余 → **常量/函数**。
4. **严重度**：组件 value 缺失 → **严重**（完全移植硬指标）；hook / 函数 / 常量 → **中**；type → **低**（影响 TS 使用者，不影响运行时）。官方**子路径独有**（官方根 barrel 也没有）的符号单独标注 `scope=subpath`：不阻塞主入口，但仍按符号种类计严重度；若我方源码任意位置已有同名导出，则判 covered（不误报缺失）。
5. **位置漂移**：缺失符号若出现在我方**根 barrel** 的导出闭包里，则归类 relocated（能 `import`，只是模块归属不同）。
6. **「只差导出」**：缺失符号若能在 `packages/core/src/**/*.ts` 里找到同名导出声明，标记为 `exportOnly`（实现已有，只需补一行 re-export 进 barrel）。
7. **补齐建议**：官方 `index.d.ts` 的 `from './X.js'` → 反查官方源码 `src/<Module>/X.ts(x)`，统计**有效行数**（去注释/空行）与 import 依赖，给出落点与工作量。
8. **排除项**：官方 `dist/internal/*`、`dist/keyboard`、`dist/gestures`、`dist/motion`、`dist/virtualization`、`dist/privateAttributes` 等内部模块，以及 **`.stylex` 子路径**（StyleX 编译产物，Vue 侧等价物是 CSS + 令牌，不按符号面移植）不计入公开 API。

## 2. 判定规则与已知盲区

| 盲区 | 说明 / 影响 |
| --- | --- |
| **名字匹配 ≠ 语义匹配** | 本审计只校验「官方导出的名字我方也有」，**不校验签名/默认值/行为**。同名 symbol 的 props/参数差异由 `vue-tsc` 与 `docs/parity/*` 负责。 |
| **同名不同义未全面检测** | 只校验名字，不校验形状：如官方 `ThemeContext` 与我方 `ThemeContext` 的 value 形状、`CodeLanguage` 的字段差异，需要类型层 diff（本轮不做）；确定撞车的 `useSize` 已进 `FALSE_FRIENDS`。 |
| **d.ts vs src 漂移** | 本审计以 **d.ts 为准**（消费者看到的契约）。官方若 `src/index.ts` 与 `dist/index.d.ts` 不一致，我方按 d.ts 对齐；`--verbose` 的来源列可交叉核对。 |
| **`export *` 遮蔽顺序** | 脚本对符号集合取并集，不模拟 TS「后者遮蔽前者」的顺序；对「有没有」无影响，但「从哪个模块来」可能不同。 |
| **动态导出不可见** | `Object.assign` / `export =` / `module.exports` 形式的导出不在静态解析范围（官方与我方当前均未使用）。 |
| **value/type-only 只能逐 barrel 判定** | 我方根 barrel 由 `scripts/gen-index.mjs` 分「值导出/类型导出」生成；本审计用 `export {}` vs `export type {}` 区分，但 `export {X} from` 的 X 若是 `interface`，需解析目标文件才能判定（脚本已做递归 kind 解析）。 |
| **结构性重命名靠人工登记** | 官方 `NavHeadingMenu` 家族 ↔ 我方内联进 `TopNavMenu`/`SideNavHeading` 这类映射在 §8 人工维护；未登记的正确等价会被误报为缺失（目前严重项已逐条核对）。 |
| **Vue 增补的登记范围** | §6 只列「相对官方根 barrel 多出」的符号（去重）；按模块重复的增补（同一 hook 在多个 barrel）由 `--json` 输出。 |
| **子路径模块的映射是语义近似** | 官方 `Markdown/parser`、`Calendar/utils`、`theme/tokens` 等我方没有同名目录，脚本按语义映射到对应实现文件/barrel；因此逐模块表里子路径模块的「多出」列恒为 0（无意义），匹配以「我方源码任意位置有同名导出」判定。 |
| **同名不同义只登记了确定项** | 脚本内置 `FALSE_FRIENDS` 表（目前登记官方 `SizeContext.useSize` ↔ 我方 `InputGroup.useSize`）。其它「名字撞车但语义不同」的符号无法自动识别，需人工复核 §7 漂移清单。 |

---

## 3. 总览

| 指标 | 数值 |
| --- | ---: |
| 审计的官方公开模块 | 142（组件 116 / 共享 4 / 子路径 28） |
| 官方符号实例（按模块重复计） | 1864 |
| 匹配符号实例 | 1425（76.4%） |
| 官方公开符号全集（去重，含子路径模块） | 1651 |
| 其中可从我方某 barrel/根 barrel 取到 | 1445（87.5%） |
| 官方根 barrel 闭包符号 | 1479 |
| 我方根 barrel 符号 | 2143 |
| 根 barrel 匹配 / 缺失 / 多出 | 1299 / 166 / 844（缺失另含 14 个 StyleX 样式对象，不计） |
| 缺失（去重） | 206（严重 1 / 中 85 / 低 120） |
| 位置漂移（去重） | 159 |
| 结构性重命名 / 内联（去重） | 13 |
| value/type 错位（去重） | 0 |
| 不审计：内部模块 / StyleX 子路径 | 2 个 / 18 个（132 符号） |

---

## 4. 逐模块差异表

> 图例：❌ 有严重缺失 / ⚠️ 只有中·低缺失 / ✅ 完全匹配。`缺` = 真缺失；`严/中/低` = 严重度分布；`漂移` = 我方在别处已导出（不算缺）；`重命名` = 结构性等价（§8）；`多出` = Vue 增补；`StyleX` = 官方 StyleX 样式对象（不计缺口，见 §11）。
>
> 注意：`官方 = 匹配 + 缺 + 漂移 + 重命名 + StyleX`；子路径模块的「多出」恒为 0（映射近似，见 §2）。

| 模块 | 类型 | 官方 | 我方 | 匹配 | 匹配率 | 缺 | 严/中/低 | 漂移 | 重命名 | 多出 | StyleX |
| --- | --- | ---: | ---: | ---: | ---: | ---: | :---: | ---: | ---: | ---: | ---: |
| ⚠️ `hooks` | 组件模块 | 106 | 330 | 37 | **34.9%** | 57 | 0 / 19 / 38 | 12 | 0 | 293 | 0 |
| ❌ `theme` | 组件模块 | 145 | 109 | 93 | **64.1%** | 34 | 1 / 10 / 23 | 18 | 0 | 16 | 0 |
| ❌ `theme/syntax` | 子路径模块 | 29 | 110 | 4 | **13.8%** | 25 | 1 / 17 / 7 | 0 | 0 | 0 | 0 |
| ⚠️ `palette` | 组件模块 | 20 | 109 | 1 | **5%** | 19 | 0 / 9 / 10 | 0 | 0 | 108 | 0 |
| ⚠️ `utils` | 组件模块 | 98 | 91 | 63 | **64.3%** | 18 | 0 / 15 / 3 | 14 | 0 | 28 | 3 |
| ⚠️ `Layer` | 组件模块 | 46 | 45 | 13 | **28.3%** | 14 | 0 / 3 / 11 | 16 | 2 | 32 | 1 |
| ⚠️ `dragToSnapPoints/createDragToSnapPoints` | 根 barrel 直连 | 13 | 2143 | 0 | **0%** | 13 | 0 / 3 / 10 | 0 | 0 | 0 | 0 |
| ⚠️ `animator/createAnimator` | 根 barrel 直连 | 9 | 2143 | 0 | **0%** | 9 | 0 / 2 / 7 | 0 | 0 | 0 | 0 |
| ⚠️ `Markdown` | 组件模块 | 57 | 143 | 52 | **91.2%** | 5 | 0 / 0 / 5 | 0 | 0 | 91 | 0 |
| ⚠️ `Markdown/parser` | 子路径模块 | 50 | 13 | 6 | **12%** | 5 | 0 / 0 / 5 | 39 | 0 | 0 | 0 |
| ⚠️ `Chat` | 组件模块 | 67 | 65 | 63 | **94%** | 4 | 0 / 1 / 3 | 0 | 0 | 2 | 0 |
| ⚠️ `Markdown/utils` | 子路径模块 | 26 | 42 | 9 | **34.6%** | 4 | 0 / 0 / 4 | 13 | 0 | 0 | 0 |
| ⚠️ `Outline` | 组件模块 | 7 | 5 | 4 | **57.1%** | 3 | 0 / 2 / 1 | 0 | 0 | 1 | 0 |
| ⚠️ `Popover` | 组件模块 | 7 | 8 | 4 | **57.1%** | 3 | 0 / 1 / 2 | 0 | 0 | 4 | 0 |
| ⚠️ `reorderable/createReorderable` | 根 barrel 直连 | 4 | 2143 | 1 | **25%** | 3 | 0 / 1 / 2 | 0 | 0 | 0 | 0 |
| ⚠️ `AlertDialog` | 组件模块 | 4 | 2 | 2 | **50%** | 2 | 0 / 1 / 1 | 0 | 0 | 0 | 0 |
| ⚠️ `Dialog` | 组件模块 | 10 | 10 | 8 | **80%** | 2 | 0 / 1 / 1 | 0 | 0 | 2 | 0 |
| ⚠️ `NavMenu` | 组件模块 | 11 | 44 | 0 | **0%** | 2 | 0 / 0 / 2 | 0 | 9 | 44 | 0 |
| ⚠️ `ScrollableArea` | 组件模块 | 13 | 10 | 10 | **76.9%** | 2 | 0 / 0 / 2 | 1 | 0 | 0 | 0 |
| ⚠️ `SideNav` | 组件模块 | 18 | 19 | 16 | **88.9%** | 2 | 0 / 0 / 2 | 0 | 0 | 3 | 0 |
| ⚠️ `Text` | 组件模块 | 21 | 23 | 19 | **90.5%** | 2 | 0 / 0 / 2 | 0 | 0 | 4 | 0 |
| ⚠️ `gestures/createPanGesture` | 根 barrel 直连 | 11 | 2143 | 10 | **90.9%** | 1 | 0 / 0 / 1 | 0 | 0 | 0 | 0 |
| ⚠️ `MultiSelector` | 组件模块 | 15 | 14 | 14 | **93.3%** | 1 | 0 / 1 / 0 | 0 | 0 | 0 | 0 |
| ⚠️ `Overlay` | 组件模块 | 10 | 11 | 9 | **90%** | 1 | 0 / 0 / 1 | 0 | 0 | 2 | 0 |
| ⚠️ `Selector` | 组件模块 | 13 | 37 | 12 | **92.3%** | 1 | 0 / 1 / 0 | 0 | 0 | 25 | 0 |
| ⚠️ `SizeContext` | 组件模块 | 4 | 6 | 3 | **75%** | 1 | 0 / 1 / 0 | 0 | 0 | 2 | 0 |
| ✅ `AppShell` | 组件模块 | 9 | 11 | 9 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 2 | 0 |
| ✅ `AspectRatio` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Avatar` | 组件模块 | 9 | 9 | 9 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `AvatarGroup` | 组件模块 | 6 | 6 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Badge` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Banner` | 组件模块 | 6 | 7 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 1 | 0 |
| ✅ `BaseProps` | 子路径模块 | 1 | 91 | 0 | **0%** | 0 | 0 / 0 / 0 | 1 | 0 | 0 | 0 |
| ✅ `Blockquote` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `BottomSheet` | 组件模块 | 6 | 9 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 3 | 0 |
| ✅ `Breadcrumbs` | 组件模块 | 24 | 24 | 24 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Button` | 组件模块 | 5 | 7 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 2 | 0 |
| ✅ `ButtonGroup` | 组件模块 | 5 | 5 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Calendar` | 组件模块 | 20 | 24 | 20 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 4 | 0 |
| ✅ `Calendar/utils` | 子路径模块 | 6 | 31 | 4 | **66.7%** | 0 | 0 / 0 / 0 | 2 | 0 | 0 | 0 |
| ✅ `Card` | 组件模块 | 5 | 5 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Carousel` | 组件模块 | 3 | 8 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `Center` | 组件模块 | 3 | 3 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CheckboxInput` | 组件模块 | 3 | 8 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `CheckboxList` | 组件模块 | 4 | 15 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 11 | 0 |
| ✅ `Citation` | 组件模块 | 3 | 3 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `ClickableCard` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Code` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock` | 组件模块 | 24 | 29 | 24 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `CodeBlock/languages/dockerfile` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock/languages/graphql` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock/languages/java` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock/languages/lua` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock/languages/objective-c` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock/languages/powershell` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock/languages/ruby` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock/languages/thrift` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `CodeBlock/languages/toml` | 子路径模块 | 1 | 1 | 1 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Collapsible` | 组件模块 | 10 | 12 | 10 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 2 | 0 |
| ✅ `CommandPalette` | 组件模块 | 16 | 25 | 16 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 9 | 0 |
| ✅ `ComplexSelector` | 组件模块 | 8 | 11 | 8 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 3 | 0 |
| ✅ `ContextMenu` | 组件模块 | 21 | 23 | 21 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 2 | 0 |
| ✅ `DateInput` | 组件模块 | 10 | 15 | 10 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `DateRangeInput` | 组件模块 | 7 | 7 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `DateTimeInput` | 组件模块 | 13 | 13 | 13 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Divider` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Drawer` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `DropdownMenu` | 组件模块 | 29 | 34 | 28 | **96.6%** | 0 | 0 / 0 / 0 | 0 | 1 | 6 | 0 |
| ✅ `EmptyState` | 组件模块 | 2 | 3 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 1 | 0 |
| ✅ `Field` | 组件模块 | 27 | 46 | 27 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 19 | 0 |
| ✅ `FieldStatus` | 组件模块 | 4 | 7 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 3 | 0 |
| ✅ `FileInput` | 组件模块 | 4 | 5 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 1 | 0 |
| ✅ `FormLayout` | 组件模块 | 6 | 9 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 3 | 0 |
| ✅ `Grid` | 组件模块 | 6 | 6 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Heading` | 组件模块 | 5 | 5 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `HoverCard` | 组件模块 | 7 | 11 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 4 | 0 |
| ✅ `HStack` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `i18n` | 组件模块 | 19 | 49 | 17 | **89.5%** | 0 | 0 / 0 / 0 | 2 | 0 | 32 | 0 |
| ✅ `Icon` | 组件模块 | 27 | 74 | 27 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 47 | 0 |
| ✅ `IconButton` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Indicator` | 组件模块 | 20 | 31 | 20 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 11 | 0 |
| ✅ `InfoTip` | 组件模块 | 3 | 4 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 1 | 0 |
| ✅ `InputGroup` | 组件模块 | 7 | 15 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 8 | 0 |
| ✅ `InteractiveRoleContext` | 组件模块 | 2 | 330 | 1 | **50%** | 0 | 0 / 0 / 0 | 0 | 1 | 329 | 0 |
| ✅ `Item` | 组件模块 | 8 | 29 | 8 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 21 | 0 |
| ✅ `Kbd` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Layout` | 组件模块 | 48 | 36 | 15 | **31.3%** | 0 | 0 / 0 / 0 | 15 | 0 | 21 | 18 |
| ✅ `Lightbox` | 组件模块 | 7 | 10 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 3 | 0 |
| ✅ `Link` | 组件模块 | 9 | 9 | 9 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `List` | 组件模块 | 7 | 15 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 8 | 0 |
| ✅ `Markdown/plugin-renderer` | 子路径模块 | 2 | 143 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Markdown/plugins` | 子路径模块 | 40 | 143 | 40 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Markdown/remark` | 子路径模块 | 34 | 143 | 34 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `MetadataList` | 组件模块 | 6 | 7 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 1 | 0 |
| ✅ `MobileNav` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `MoreMenu` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `naming` | 子路径模块 | 7 | 91 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `NavIcon` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `NumberInput` | 组件模块 | 7 | 1 | 1 | **14.3%** | 0 | 0 / 0 / 0 | 6 | 0 | 0 | 0 |
| ✅ `OverflowList` | 组件模块 | 3 | 3 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Pagination` | 组件模块 | 6 | 6 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `PowerSearch` | 组件模块 | 62 | 65 | 56 | **90.3%** | 0 | 0 / 0 / 0 | 6 | 0 | 9 | 0 |
| ✅ `PowerSearch/utils` | 子路径模块 | 4 | 14 | 2 | **50%** | 0 | 0 / 0 / 0 | 2 | 0 | 0 | 0 |
| ✅ `ProgressBar` | 组件模块 | 5 | 5 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `RadioList` | 组件模块 | 7 | 15 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 8 | 0 |
| ✅ `Resizable` | 组件模块 | 12 | 42 | 12 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 30 | 0 |
| ✅ `Resizable/utils` | 子路径模块 | 5 | 5 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Section` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `SegmentedControl` | 组件模块 | 6 | 8 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 2 | 0 |
| ✅ `SelectableCard` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Selector/utils` | 子路径模块 | 5 | 5 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Skeleton` | 组件模块 | 3 | 3 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Slider` | 组件模块 | 5 | 10 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `SnapPaging` | 组件模块 | 3 | 8 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `Spinner` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Stack` | 组件模块 | 9 | 15 | 9 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 6 | 0 |
| ✅ `StatusDot` | 组件模块 | 4 | 4 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Stepper` | 组件模块 | 13 | 13 | 13 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Swipe` | 组件模块 | 4 | 33 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 29 | 0 |
| ✅ `Switch` | 组件模块 | 4 | 9 | 4 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `Table` | 组件模块 | 108 | 113 | 108 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `Table/utils` | 子路径模块 | 10 | 23 | 7 | **70%** | 0 | 0 / 0 / 0 | 3 | 0 | 0 | 0 |
| ✅ `TabList` | 组件模块 | 12 | 13 | 12 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 1 | 0 |
| ✅ `TextArea` | 组件模块 | 5 | 1 | 1 | **20%** | 0 | 0 / 0 / 0 | 4 | 0 | 0 | 0 |
| ✅ `TextInput` | 组件模块 | 6 | 1 | 1 | **16.7%** | 0 | 0 / 0 / 0 | 5 | 0 | 0 | 0 |
| ✅ `theme/tokens` | 子路径模块 | 7 | 109 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Thumbnail` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `TimeInput` | 组件模块 | 11 | 1 | 1 | **9.1%** | 0 | 0 / 0 / 0 | 10 | 0 | 0 | 0 |
| ✅ `Timer` | 组件模块 | 3 | 4 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 1 | 0 |
| ✅ `Timestamp` | 组件模块 | 5 | 7 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 2 | 0 |
| ✅ `Toast` | 组件模块 | 14 | 26 | 14 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 12 | 0 |
| ✅ `ToggleButton` | 组件模块 | 6 | 6 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Token` | 组件模块 | 5 | 5 | 5 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Tokenizer` | 组件模块 | 9 | 14 | 9 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 5 | 0 |
| ✅ `Toolbar` | 组件模块 | 3 | 3 | 3 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `Tooltip` | 组件模块 | 7 | 13 | 7 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 6 | 0 |
| ✅ `TopNav` | 组件模块 | 18 | 26 | 18 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 8 | 0 |
| ✅ `TreeList` | 组件模块 | 6 | 8 | 6 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 2 | 0 |
| ✅ `Typeahead` | 组件模块 | 18 | 19 | 18 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 1 | 0 |
| ✅ `Typeahead/utils` | 子路径模块 | 4 | 2 | 2 | **50%** | 0 | 0 / 0 / 0 | 2 | 0 | 0 | 0 |
| ✅ `VisuallyHidden` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |
| ✅ `VStack` | 组件模块 | 2 | 2 | 2 | **100%** | 0 | 0 / 0 / 0 | 0 | 0 | 0 | 0 |

---

## 5. 缺失分类清单

### 5.1 严重（组件 value 缺失 → 必须补）

| # | 缺失符号 | 官方模块 | 官方实现 | 补齐落点 | 补齐成本 |
| ---: | --- | --- | --- | --- | --- |
| 1 | **`SyntaxTheme`** | `theme`, `theme/syntax` | `官方包/src/theme/syntax/SyntaxTheme.tsx` | `packages/core/src/theme/syntax/（新建 SyntaxTheme.ts / SyntaxTheme.vue）` | ≈107 行有效源码（含类型/测试约 161 行） |

> 逐条例行补齐建议（依赖/验收）见 §9。

### 5.2 中（hook / 函数 / 常量缺失）

| 缺失符号 | 官方模块 | 官方实现（文件有效行） | 成本 |
| --- | --- | --- | --- |
| `allSyntaxPresets` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `catppuccinLatte` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `catppuccinMocha` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `COMPACT_11_STOPS` | `palette` | `官方包/src/palette/generator.ts` | ≈997 行 |
| `compactDefinition` | `theme` | `官方包/src/theme/themeAdaptations.ts` | ≈921 行 |
| `createAnimator` | `animator/createAnimator` | `官方包/src/animator/createAnimator.ts` | ≈194 行 |
| `createAttachableAnimator` | `animator/createAnimator` | `官方包/src/animator/createAnimator.ts` | ≈194 行 |
| `createDragToSnapPoints` | `dragToSnapPoints/createDragToSnapPoints` | `官方包/src/dragToSnapPoints/createDragToSnapPoints.ts` | ≈479 行 |
| `createReorderable` | `reorderable/createReorderable` | `官方包/src/reorderable/createReorderable.ts` | ≈40 行 |
| `createSnapDrag` | `dragToSnapPoints/createDragToSnapPoints` | `官方包/src/dragToSnapPoints/createDragToSnapPoints.ts` | ≈479 行 |
| `darkSyntaxPresets` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `DEFAULT_21_STOPS` | `palette` | `官方包/src/palette/generator.ts` | ≈997 行 |
| `DEFAULT_COMPACT_DEFINITION` | `theme` | `官方包/src/theme/themeAdaptations.ts` | ≈921 行 |
| `DEFAULT_FLICK_THRESHOLD` | `dragToSnapPoints/createDragToSnapPoints` | `官方包/src/dragToSnapPoints/createDragToSnapPoints.ts` | ≈479 行 |
| `DEFAULT_WIDTH_BREAKPOINTS` | `theme` | `官方包/src/theme/themeAdaptations.ts` | ≈921 行 |
| `defineSyntaxTheme` | `theme`, `theme/syntax` | `官方包/src/theme/syntax/defineSyntaxTheme.ts` | 只差导出（1 行 re-export） |
| `dracula` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `expandColorScale` | `theme` | `官方包/src/theme/expandColorScale.ts` | ≈153 行 |
| `expandRadiusScale` | `theme` | `官方包/src/theme/expandRadiusScale.ts` | ≈18 行 |
| `expandTypeScale` | `theme` | `官方包/src/theme/expandTypeScale.ts` | ≈179 行 |
| `formatColor` | `utils` | `官方包/src/utils/color.ts` | 只差导出（1 行 re-export） |
| `formatHex` | `utils` | `官方包/src/utils/color.ts` | 只差导出（1 行 re-export） |
| `generateTonalPalette` | `palette` | `官方包/src/palette/generator.ts` | ≈997 行 |
| `generateTypeScaleComponents` | `theme` | `官方包/src/theme/expandTypeScale.ts` | ≈179 行 |
| `getItemGroup` | `utils` | `官方包/src/utils/groupItems.ts` | ≈45 行 |
| `githubDark` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `githubLight` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `groupItems` | `utils` | `官方包/src/utils/groupItems.ts` | ≈45 行 |
| `isActionTrigger` | `Layer` | `官方包/src/Layer/useTouchTrigger.ts` | ≈321 行 |
| `isFocusDetached` | `utils` | `官方包/src/utils/isFocusDetached.ts` | ≈6 行 |
| `isMenuPressActivation` | `hooks` | `官方包/src/hooks/useMenuPress.ts` | ≈854 行 |
| `isRenderable` | `utils` | `官方包/src/utils/isRenderable.ts` | 只差导出（5 份副本，需抽共享） |
| `lightSyntaxPresets` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `MENU_PRESS_MARKER` | `hooks` | `官方包/src/hooks/useMenuPress.ts` | ≈854 行 |
| `MENU_PRESS_SETTLE_MS` | `hooks` | `官方包/src/hooks/menuPressGesture.ts` | ≈393 行 |
| `menuPressStep` | `hooks` | `官方包/src/hooks/menuPressGesture.ts` | ≈393 行 |
| `mergeProps` | `utils` | `官方包/src/utils/mergeProps.ts` | ≈65 行 |
| `monokai` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `nord` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `observeResize` | `utils` | `官方包/src/utils/sharedResizeObserver.ts` | 只差导出（1 行 re-export） |
| `oneDarkPro` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `oneLight` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `PALETTE_BLACK` | `palette` | `官方包/src/palette/generator.ts` | ≈997 行 |
| `PALETTE_RECIPE` | `palette` | `官方包/src/palette/generator.ts` | ≈997 行 |
| `PALETTE_RECIPE_V2` | `palette` | `官方包/src/palette/generator.ts` | ≈997 行 |
| `PALETTE_RECIPES` | `palette` | `官方包/src/palette/generator.ts` | ≈997 行 |
| `PALETTE_WHITE` | `palette` | `官方包/src/palette/generator.ts` | ≈997 行 |
| `parseColor` | `utils` | `官方包/src/utils/color.ts` | 只差导出（1 行 re-export） |
| `parseHex` | `utils` | `官方包/src/utils/color.ts` | 只差导出（1 行 re-export） |
| `parseOutlineFromMarkdown` | `Outline` | `官方包/src/Outline/parseOutlineFromMarkdown.ts` | ≈39 行 |
| `parseRgb` | `utils` | `官方包/src/utils/color.ts` | 只差导出（1 行 re-export） |
| `parseStyleKey` | `utils` | `官方包/src/utils/parseStyleKey.ts` | 只差导出（1 行 re-export） |
| `rtlStyles` | `utils` | `官方包/src/utils/rtlStyles.ts` | ≈10 行 |
| `solarizedLight` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `themePalette` | `palette` | `官方包/src/palette/themePalette.ts` | ≈136 行 |
| `toGLFloats` | `utils` | `官方包/src/utils/color.ts` | ≈109 行 |
| `tokyoNight` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `tokyoNightLight` | `theme/syntax` | `官方包/src/theme/syntax/presets.ts` | ≈252 行 |
| `unobserveResize` | `utils` | `官方包/src/utils/sharedResizeObserver.ts` | ≈103 行 |
| `useAnimator` | `hooks` | `官方包/src/hooks/useAnimator.ts` | ≈24 行 |
| `useChatComposerTokens` | `Chat` | `官方包/src/Chat/useChatComposerTokens.ts` | ≈210 行 |
| `useClickableContainer` | `hooks` | `官方包/src/hooks/useClickableContainer.ts` | 只差导出（2 份副本，需抽共享） |
| `useContainerReveal` | `hooks` | `官方包/src/hooks/useContainerReveal.ts` | ≈73 行 |
| `useDragToSnapPoints` | `hooks` | `官方包/src/hooks/useDragToSnapPoints.ts` | ≈48 行 |
| `useGridFocus` | `hooks` | `官方包/src/hooks/useGridFocus.ts` | ≈320 行 |
| `useImageMode` | `hooks` | `官方包/src/hooks/useImageMode.ts` | ≈102 行 |
| `useImperativeAlertDialog` | `AlertDialog` | `官方包/src/AlertDialog/useImperativeAlertDialog.tsx` | ≈38 行 |
| `useImperativeDialog` | `Dialog` | `官方包/src/Dialog/useImperativeDialog.tsx` | ≈52 行 |
| `useInputStatusIcon` | `hooks` | `官方包/src/hooks/useInputStatusIcon.tsx` | ≈140 行 |
| `useKeyboardHint` | `hooks` | `官方包/src/hooks/useKeyboardHint.tsx` | ≈185 行 |
| `useListFocus` | `hooks` | `官方包/src/hooks/useListFocus.ts` | 只差导出（3 份副本，需抽共享） |
| `useLongPress` | `hooks` | `官方包/src/hooks/useLongPress.ts` | ≈60 行 |
| `useMenuPress` | `hooks` | `官方包/src/hooks/useMenuPress.ts` | ≈854 行 |
| `useMultiCombobox` | `MultiSelector` | `官方包/src/MultiSelector/hooks.ts` | ≈301 行 |
| `useOutlineFromMarkdown` | `Outline` | `官方包/src/Outline/useOutlineFromMarkdown.ts` | ≈23 行 |
| `useOverflow` | `hooks` | `官方包/src/hooks/useOverflow.ts` | ≈574 行 |
| `usePanGesture` | `hooks` | `官方包/src/hooks/usePanGesture.ts` | ≈37 行 |
| `usePopover` | `Layer`, `Popover` | `官方包/src/Popover/usePopover.tsx` | ≈493 行 |
| `useScrollOverflow` | `hooks` | `官方包/src/hooks/useScrollOverflow.ts` | ≈162 行 |
| `useSelectedItemOffset` | `Selector` | `官方包/src/Selector/hooks.ts` | ≈614 行 |
| `useSize` | `SizeContext` | `官方包/src/SizeContext/SizeContext.ts` | 同名不同义（见注）：官方 SizeContext.useSize（读 Layer 作用域尺寸级联）↔ 我方 InputGroup.useSize（读 inputGroup 上下文），同名不同义 |
| `useSyntaxTheme` | `theme`, `theme/syntax` | `官方包/src/theme/syntax/SyntaxTheme.tsx` | ≈107 行 |
| `useTouchTrigger` | `Layer` | `官方包/src/Layer/useTouchTrigger.ts` | ≈321 行 |
| `useTreeFocus` | `hooks` | `官方包/src/hooks/useTreeFocus.ts` | 只差导出（1 行 re-export） |
| `WIDTH_BREAKPOINT_NAMES` | `theme` | `官方包/src/theme/themeAdaptations.ts` | ≈921 行 |

### 5.3 低（类型缺失 → 影响 TS 使用者）

| 模块 | 缺失类型 | 其中源码已有 |
| --- | --- | --- |
| `hooks` | `ClickableContainerResult`, `ContainerRevealOptions`, `ContentRevealOptions`, `ImageSampleRegion`, `KeyboardHintOrientation`, `ListFocusOrientation`, `MenuPressEffect`, `MenuPressEvent`, `MenuPressGesture`, `MenuPressPointerType`, `MenuPressStep`, `ScrollOverflowState`, `UseClickableContainerOptions`, `UseContainerRevealOptions`, `UseContainerRevealReturn`, `UseDragToSnapPointsResult`, `UseGridFocusOptions`, `UseGridFocusReturn`, `UseImageModeOptions`, `UseInputStatusIconOptions`, `UseInputStatusIconReturn`, `UseKeyboardHintOptions`, `UseKeyboardHintReturn`, `UseListFocusOptions`, `UseListFocusReturn`, `UseLongPressHandlers`, `UseLongPressOptions`, `UseMenuPressOptions`, `UseMenuPressReturn`, `UseOverflowOptions`, `UseOverflowReturn`, `UseTreeFocusOptions`, `UseTreeFocusReturn` | 8 个 |
| `theme` | `ColorScaleConfig`, `ColorScaleTokens`, `CompactDefinition`, `CustomTextTypes`, `MotionScaleTokens`, `RadiusScaleConfig`, `RadiusScaleTokens`, `SyntaxThemeDefinition`, `SyntaxThemeInput`, `SyntaxThemeTokenInput`, `SyntaxThemeTokenKey`, `SyntaxThemeTokenMap`, `SyntaxTokenValue`, `ThemeAdaptationCondition`, `ThemeAdaptationRule`, `ThemeAdaptations`, `ThemeAdaptationTypographyConfig`, `ThemeAdaptationValue`, `ThemeAdaptationWidthCondition`, `TypeScaleConfig`, `TypeScaleTokens`, `UseSyntaxThemeReturn`, `WidthBreakpoints` | 7 个 |
| `Layer` | `ContextLayerOptions`, `ContextLayerReturn`, `ContextRenderProps`, `FixedLayerOptions`, `FixedLayerReturn`, `FixedRenderProps`, `LayerTouchTrigger`, `UsePopoverOptions`, `UsePopoverReturn`, `UseTouchTriggerOptions`, `UseTouchTriggerReturn` | — |
| `dragToSnapPoints/createDragToSnapPoints` | `DragToSnapPoints`, `DragToSnapPointsOptions`, `SettleOptions`, `SnapDrag`, `SnapDragLanding`, `SnapDragModel`, `SnapDragMove`, `SnapDragOptions`, `SnapDragRelease`, `SnapDragTarget` | — |
| `palette` | `PaletteLift`, `ThemePaletteInput`, `TonalPaletteAnchor`, `TonalPaletteCandidate`, `TonalPaletteCoordinationDiagnostics`, `TonalPaletteDarkChromaTaper`, `TonalPaletteFamilyInput`, `TonalPaletteGenerationInput`, `TonalPaletteNormalizedRequest`, `TonalPaletteRampDiagnostics` | — |
| `animator/createAnimator` | `Animator`, `AnimatorAnimateOptions`, `AnimatorChannel`, `AnimatorDecayVelocity`, `AnimatorHandle`, `AnimatorSnapshot`, `AnimatorValues` | 1 个 |
| `Markdown` | `BlockNodeWithMath`, `IncrementalMathParseOptions`, `IncrementalParseOptions`, `IncrementalParseState`, `InlineNodeWithMath` | 4 个 |
| `utils` | `GroupItemsOptions`, `ItemGroup`, `RGBA` | 1 个 |
| `Chat` | `TokenPortal`, `UseChatComposerTokensOptions`, `UseChatComposerTokensReturn` | — |
| `NavMenu` | `NavHeadingMenuItemProps`, `NavHeadingMenuProps` | — |
| `Text` | `ProseElement`, `TextXStyleAllowed` | — |
| `reorderable/createReorderable` | `ReorderableOptions`, `ReorderMove` | — |
| `ScrollableArea` | `ScrollableElementProps`, `ScrollAxisState` | 2 个 |
| `SideNav` | `SideNavControlledCollapsible`, `SideNavImperativeCollapseHandle` | — |
| `AlertDialog` | `ImperativeAlertDialogReturn` | — |
| `Dialog` | `ImperativeDialogReturn` | — |
| `gestures/createPanGesture` | `PanGestureState` | 1 个 |
| `Outline` | `ParseOutlineFromMarkdownOptions` | — |
| `Overlay` | `UseOverlayResult` | — |

### 5.4 主入口缺失清单（根 barrel 不可导入的官方符号）

共 **166** 个官方根 barrel（根 index.d.ts 闭包）符号在当前根入口不可导入（import {X} from '@syntrofic/core' 失败）。这是最硬的口径：比「缺失去重」少掉「官方只在子路径公开」的符号，也少掉已登记为等价/重命名的项。

- **严重（1）**：`SyntaxTheme`
- **中（55）**：`compactDefinition`, `createAnimator`, `createDragToSnapPoints`, `createReorderable`, `DEFAULT_COMPACT_DEFINITION`, `DEFAULT_WIDTH_BREAKPOINTS`, `defineSyntaxTheme`, `expandColorScale`, `expandRadiusScale`, `expandTypeScale`, `formatColor`, `formatHex`, `generateTypeScaleComponents`, `getItemGroup`, `groupItems`, `isFocusDetached`, `isMenuPressActivation`, `isRenderable`, `MENU_PRESS_MARKER`, `MENU_PRESS_SETTLE_MS`, `menuPressStep`, `mergeProps`, `observeResize`, `parseColor`, `parseHex`, `parseOutlineFromMarkdown`, `parseRgb`, `parseStyleKey`, `rtlStyles`, `toGLFloats`, `unobserveResize`, `useAnimator`, `useChatComposerTokens`, `useClickableContainer`, `useContainerReveal`, `useDragToSnapPoints`, `useGridFocus`, `useImageMode`, `useImperativeAlertDialog`, `useImperativeDialog`, `useInputStatusIcon`, `useKeyboardHint`, `useListFocus`, `useLongPress`, `useMenuPress`, `useMultiCombobox`, `useOutlineFromMarkdown`, `useOverflow`, `usePanGesture`, `usePopover`, `useScrollOverflow`, `useSelectedItemOffset`, `useSyntaxTheme`, `useTreeFocus`, `WIDTH_BREAKPOINT_NAMES`
- **低（99）**：`Animator`, `AnimatorAnimateOptions`, `AnimatorChannel`, `AnimatorDecayVelocity`, `AnimatorHandle`, `AnimatorSnapshot`, `AnimatorValues`, `BlockNodeWithMath`, `ClickableContainerResult`, `ColorScaleConfig`, `ColorScaleTokens`, `CompactDefinition`, `ContainerRevealOptions`, `ContentRevealOptions`, `ContextLayerOptions`, `ContextLayerReturn`, `ContextRenderProps`, `CustomTextTypes`, `DragToSnapPoints`, `DragToSnapPointsOptions`, `FixedLayerOptions`, `FixedLayerReturn`, `FixedRenderProps`, `GroupItemsOptions`, `ImageSampleRegion`, `ImperativeAlertDialogReturn`, `ImperativeDialogReturn`, `IncrementalMathParseOptions`, `IncrementalParseOptions`, `IncrementalParseState`, `InlineNodeWithMath`, `ItemGroup`, `KeyboardHintOrientation`, `ListFocusOrientation`, `MenuPressEffect`, `MenuPressEvent`, `MenuPressGesture`, `MenuPressPointerType`, `MenuPressStep`, `MotionScaleTokens`, `NavHeadingMenuItemProps`, `NavHeadingMenuProps`, `PanGestureState`, `ParseOutlineFromMarkdownOptions`, `ProseElement`, `RadiusScaleConfig`, `RadiusScaleTokens`, `ReorderableOptions`, `ReorderMove`, `RGBA`, `ScrollableElementProps`, `ScrollAxisState`, `ScrollOverflowState`, `SideNavControlledCollapsible`, `SideNavImperativeCollapseHandle`, `SyntaxThemeDefinition`, `SyntaxThemeInput`, `SyntaxThemeTokenInput`, `SyntaxThemeTokenKey`, `SyntaxThemeTokenMap`, `SyntaxTokenValue`, `TextXStyleAllowed`, `ThemeAdaptationCondition`, `ThemeAdaptationRule`, `ThemeAdaptations`, `ThemeAdaptationTypographyConfig`, `ThemeAdaptationValue`, `ThemeAdaptationWidthCondition`, `TokenPortal`, `TypeScaleConfig`, `TypeScaleTokens`, `UseChatComposerTokensOptions`, `UseChatComposerTokensReturn`, `UseClickableContainerOptions`, `UseContainerRevealOptions`, `UseContainerRevealReturn`, `UseDragToSnapPointsResult`, `UseGridFocusOptions`, `UseGridFocusReturn`, `UseImageModeOptions`, `UseInputStatusIconOptions`, `UseInputStatusIconReturn`, `UseKeyboardHintOptions`, `UseKeyboardHintReturn`, `UseListFocusOptions`, `UseListFocusReturn`, `UseLongPressHandlers`, `UseLongPressOptions`, `UseMenuPressOptions`, `UseMenuPressReturn`, `UseOverflowOptions`, `UseOverflowReturn`, `UseOverlayResult`, `UsePopoverOptions`, `UsePopoverReturn`, `UseSyntaxThemeReturn`, `UseTreeFocusOptions`, `UseTreeFocusReturn`, `WidthBreakpoints`
- **已登记为结构性等价/重命名（11）**：`DropdownMenuContext`, `InteractiveRoleContext`, `NavHeadingCloseContext`, `NavHeadingCloseContextValue`, `NavHeadingMenu`, `NavHeadingMenuContext`, `NavHeadingMenuContextValue`, `NavHeadingMenuItem`, `NavHeadingMenuSize`, `useNavHeadingCloseContext`, `useNavHeadingMenuContext`（见 §8）
- **StyleX 样式对象（14，不计入缺口）**：`ContainerComponent`, `ContainerOptions`, `EDGE_COMP_ATTR`, `SpacingToken`, `StackItemOptions`, `StackOptions`, `container`, `edgeCompSlot`, `focusOutlineProps`, `focusOutlineStyles`, `interactionOverlayStyles`, `overlayPaddingReset`, `stack`, `stackItem`（官方 `StyleX` 样式模块的导出，Vue 侧等价物是 CSS/类名）

---

## 6. 其它差异（多出符号 / value-type 错位）

### 6.1 多出符号（我方有、官方没有 → Vue 增补，需登记）

共 **844** 个（值 487 / 类型 357）。这些是 Vue 运行时专有（`useXxxContext` / `provideXxxContext` / context key / `RenderNode` 等）或我方的额外能力（如 `useTruncation`），官方 React 版没有同名导出。**登记原则**：均为增量，不阻塞「官方 API 可用」；未来官方新增符号时注意撞名。

| 族 | 数量 | 明细 |
| --- | ---: | --- |
| context 族（Context/Provider/provide/inject） | 53 | `provideButtonHitArea`, `provideInteractiveRoleContext`, `ThemeContextKey`, `injectInternationalizationContext`, `InternationalizationContextKey`, `CheckboxListContext`, `provideCheckboxListContext`, `provideCheckboxListListContext`, `useCheckboxListContext`, `useCheckboxListListContext`, `BusyStartSettleContext`, `CommandPaletteContext`, `CommandPaletteSurfaceContext`, `DropdownMenuContextKey`, `provideDropdownMenuContext`, `useFormLayoutContext`, `IconDefaultSizeProvider`, `provideIconDefaultSize`, `provideIconThemeSource`, `InputGroupContext`, `InputGroupInternalContext`, `useInputGroupContext`, `ItemDescriptionContext`, `ItemLabelContext`, `ItemLabelNeededContext`, `ItemListRowContext`, `ItemMarkerColumnsContext`, `ItemTrailingContext`, `provideItemDescription`, `provideItemLabel`, `provideItemLabelNeeded`, `provideItemListRow`, `provideItemMarkerColumns`, `provideItemTrailing`, `provideLayerDepth`, `useLayerContext`, `LayoutAreaProvider`, `LayoutContainerContext`, `LayoutSlotsContext`, `provideRadioListContext`, `provideRadioListReason`, `RadioListReasonContext`, `useRadioListContext`, `useSegmentedControlContext`, `SideNavCollapseContext`, `SideNavItemDepthContext`, `provideSize`, `useTableContext`, `provideToastContext`, `useToastContext`, `TopNavMegaMenuCloseContext`, `TopNavMobileContentContext`, `TopNavSlotContext` |
| hooks（useXxx） | 54 | `useAdaptivePresentation`, `useBusyAnnouncement`, `useButtonHitAreaOptions`, `useClipboardCopy`, `useCommittedRef`, `useCommittedRefInto`, `useControllableState`, `useDevWarningPerMessage`, `useDismissSearchOnTouchDrag`, `useFocusAcrossSwap`, `useFocusRegionContainment`, `useFocusReturnVisibility`, `useFocusTrapEscapeCompatibilitySignal`, `useGestureRecognizer`, `useHitAreaWatch`, `useIsHydrating`, `useIsomorphicLayoutEffect`, `useIsUnmountedRef`, `useMobileKeyboard`, `useRawHitAreaWatch`, `useTouchHitArea`, `useThemeDefinition`, `useCalendarSystem`, `useComponentTranslator`, `useListFormatter`, `useBusyStartSettle`, `useCommandPaletteSurface`, `useMenuKeyboard`, `useFieldInputStyling`, `useFieldStatusAnnouncement`, `useResolvedOptionality`, `useResolvedRequired`, `useComponentIcon`, `useIconSize`, `useIconThemeSource`, `useThemeIndicator`, `useInputGroupInternal`, `useItemDescription`, `useItemLabel`, `useItemLabelNeeded`, `useItemListRow`, `useItemMarkerColumns`, `useItemTrailing`, `useLayerDepth`, `useLayerDismissal`, `useLayerId`, `useLayoutArea`, `useLayoutContainer`, `useLayoutDivider`, `useLayoutSlots`, `useRadioListReason`, `useSwipeAction`, `useTopNavMobileContent`, `useTopNavSlot` |
| 组件 value | 22 | `GestureArena`, `GestureHost`, `GestureRecognizer`, `LongPressGestureRecognizer`, `PanGestureRecognizer`, `PinchGestureRecognizer`, `ScreenEdgePanGestureRecognizer`, `SwipeGestureRecognizer`, `TapGestureRecognizer`, `VelocityTracker`, `WheelSegmenter`, `ComponentIcon`, `IconDefaultSizeKey`, `IconThemeSourceKey`, `Indicator`, `Layer`, `MarkdownPluginBoundary`, `MarkdownPluginNodeRenderer`, `SelectorControl`, `SwipeActionsLayer`, `ToastPlugin`, `ToastViewport` |
| 常量 / 其它 value | 358 | `classPrefix`, `cssVar`, `cssVarNamespace`, `cx`, `dataAttr`, `dataAttrNamespace`, `dateTimeFormatAtCall`, `dateTimeFormatFor`, `getTimeZoneParts`, `getWallClock`, `NAMESPACE`, `nearestAcceptedDate`, `pickDataAttributes`, `plainDateDiffDays`, `plainDateFormatDayNumber`, `plainDateFormatStandaloneMonthYear`, `plainDateFormatToParts`, `plainDateWeekdayNames`, `plainDateWeekFieldName`, `stableClassName`, `themeDataAttributeName`, `toStyle`, `__resetDevWarnings`, `__resetKeyboardHeightForTest`, `__resetKeyboardLayoutGuidesForTest`, `__resetLayoutViewportForTest`, `__resetLiveRegionsForTest`, `__resetRootScrollStylesForTest`, `ALL_NATIVE_TOUCH`, `announceMessage`, `asCommittedRef`, `bringsUpKeyboard`, `browserClock`, `BUTTON_HIT_AREA`, `BUTTON_HIT_AREA_KEY`, `cancelNestedPress`, `cancelPress`, `canElementScroll`, `canVibrate`, `chainEventHandlers`, `claimRootScrollStyle`, `clampedHitInsets`, `CLEAR_BUTTON_HIT_AREA`, `clearButtonGrowth`, `clearRegion`, `collapseRadioGroups`, `combinedNativeBehavior`, `COMPACT_TOUCH_PRESENTATION_QUERY`, `coveredBy`, `createDevWarnings`, `createKeyboardModel`, `createNativeScrollProbe`, `createPan`, `DEFAULT_ENVIRONMENT`, `deriveTouchAction`, `devPropError`, `distanceIntoBand`, `FIELD_CLEARANCE_AT_REPORT`, `FIELD_OFFSET`, `findNearestScrollOwner`, `findTextEntryControl`, `FOCUSABLE_SELECTOR`, `followsKeyboard`, `gestureHostStyle`, `getFocusableElements`, `getGestureHost`, `getKeyboardHeight`, `getKeyboardLayoutGuide`, `getLogicalAxisMapping`, `getRegisteredScrollOwnerState`, `groupGrowth`, `HAPTIC_VIBRATION_PATTERNS`, `hasVirtualKeyboard`, `hidesField`, `HIT_INSET_PROPERTIES`, `holdScrollbarGutter`, `idlePressGesture`, `IME_PROCESSING_KEY_CODE`, `innermostInteractive`, `installPressFeedback`, `INTERACTIVE_ROLE_CONTEXT`, `INTERACTIVE_SELECTOR`, `intersectTouchAction`, `isActive`, `isApplePlatform`, `isBunched`, `isCoarsePointer`, `isDialogShown`, `isDisabledWithin`, `isDisplayedWhileClosed`, `isElement`, `isHTMLElement`, `isInsideKeyboardTarget`, `isKeyboardMeasurable`, `isModalDialog`, `isScrollCapableOverflow`, `isScrollLockActive`, `isShownAsPopover`, `isSyncingGestures`, `isTerminal`, `isTextEntryControl`, `isTransitionAllowed`, `isVisiblyFocusable`, `KEYBOARD_EPSILON`, `keyboardProfileOf`, `layoutSize`, `layoutViewportHeight`, `lockSelection`, `locksSelectionFor`, `LONG_PRESS_ALLOWABLE_MOVEMENT_PX`, `LONG_PRESS_DURATION_MS`, `MANIPULATION`, `markTouchAction`, `matchesInteractiveSelectors`, `matchesMediaQuery`, `measureKeyboardHeight`, `measureLogicalOverflowGeometry`, `measureLogicalScrollAxis`, `measureLogicalScrollPosition`, `MIN_TOUCH_TARGET`, `NO_HIT_INSETS`, `NON_TEXT_INPUT_TYPES`, `parseTouchAction`, `PART_REACH`, `playHaptic`, `preferTabStops`, `PRESS_FADE_MS`, `PRESS_FLASH_MS`, `PRESS_GESTURE_MEMORY_MS`, `PRESS_ONSET_MS`, `PRESS_SCROLL_BRAKE_MS`, `PRESS_SLOP_PX`, `PRESSABLE_ATTRIBUTE`, `PRESSABLE_CONTAINER_ATTRIBUTE`, `pressableProps`, `PRESSED_ATTRIBUTE`, `pressFadeMs`, `pressGestureStep`, `proxySurfaceClick`, `publishScrollGeometry`, `refuseFocusReveal`, `registerKeyboardTarget`, `registerScrollOwner`, `reportScrollLock`, `resetHitAreaForTests`, `resolveHitTarget`, `rideKeyboard`, `screenScale`, `SCROLL_OVERFLOW_TOLERANCE`, `scrollTypeOf`, `settlingAnimations`, `snapToGraphemeBoundary`, `subscribeInput`, `subscribeKeyboardHeight`, `subscribeScrollGeometry`, `subscribeScrollLock`, `supportsSwitchControl`, `syncingGestures`, `TAP_WOBBLE`, `TOUCH_ACTION_ATTRIBUTE`, `TOUCH_QUERY`, `UIKIT_LONG_PRESS`, `UIKIT_PAN`, `UIKIT_PINCH`, `UIKIT_PRESS`, `UIKIT_SCREEN_EDGE_PAN`, `UIKIT_SWIPE`, `UIKIT_TAP`, `UIKIT_VELOCITY`, `unmarkTouchAction`, `unregisterScrollOwner`, `watchCoarsePointer`, `watchHitArea`, `watchMediaQuery`, `WHEEL_END_MS`, `WHEEL_FOLLOW_END_MS`, `WHEEL_FOLLOW_END_V_MS`, `WHEEL_LINE_PX`, `WHEEL_PINCH_SPAN`, `wheelPixels`, `whenSettled`, `writeHitInsets`, `CHARACTER_EASE`, `durationTokensAt`, `expandThemeMotion`, `MOTION_TEMPO_PROPERTY`, `preTempoName`, `REDUCED_MOTION_PROPERTY`, `resolveMotionKnobs`, `resolveThemeMotion`, `TEMPO_RANGE`, `THEME_LAYER_ORDER`, `CALENDAR_SYSTEMS`, `DEFAULT_INTERNATIONALIZATION_CONTEXT`, `defaultTranslator`, `enCatalog`, `englishFallback`, `firstStrongDirection`, `formatMessage`, `getNavigatorLocale`, `getResolve`, `hasStrongRightToLeft`, `isCalendarSystem`, `isCalendarSystemAvailable`, `isGregorianAligned`, `isGregorianCalendar`, `isLocaleCatalogLoaded`, `isShippedLocale`, `loadLocaleCatalog`, `registerEnglishFallback`, `registerFullEnglishFallback`, `resolveCalendarSystem`, `resolveDefaultLocale`, `resolveLocaleChain`, `resolveShippedLocale`, `resolveShownCalendar`, `SHIPPED_LOCALES`, `shippedLocaleLoaders`, `DEFAULT_APP_SHELL_MOBILE_CONTEXT`, `createRequiredGroup`, `diffLineKind`, `fileHeaderLines`, `parseFenceLanguage`, `splitDiffLines`, `commandPaletteText`, `inputDisabledFocusStyles`, `inputRowSizeStyles`, `inputWrapperClasses`, `textEntryTraitAttributes`, `FORM_LAYOUT_CONTEXT_DEFAULT`, `butterIconRegistry`, `chocolateIconRegistry`, `createIconGlyphRegistry`, `defaultIconGlyphs`, `defaultIconRegistry`, `gothicIconRegistry`, `ICON_COLORS`, `ICON_SIZES`, `iconGeneration`, `iconSizeValues`, `isIconGlyph`, `lucideIconGlyphs`, `lucideIconRegistry`, `matchaIconRegistry`, `neutralIconRegistry`, `renderIconGlyph`, `resetWarnings`, `resolveComponentIcon`, `resolveIcon`, `stoneIconRegistry`, `THEME_ICON_SLUGS`, `themeIconMappings`, `themeIconRegistries`, `y2kIconRegistry`, `getThemeIndicators`, `hasRenderableSlot`, `INDICATOR_SCOPE_ATTRIBUTE`, `isRenderableNode`, `groupStyles`, `inputGroupItemProps`, `ensureSlideRules`, `getAnchorClearFallbacks`, `getPositionTryFallbacks`, `getSelfAlignment`, `LAYER_CLEARANCE_PROPERTY`, `LAYER_CONTEXT_KEY`, `LAYER_DEPTH_KEY`, `LAYER_ENTER_GAP_PROPERTY`, `LAYER_ENTER_ORIGIN_PROPERTY`, `LAYER_ENTER_X_PROPERTY`, `LAYER_ENTER_Y_PROPERTY`, `LAYER_LIFT_PROPERTY`, `LAYER_VIEWPORT_INSET`, `layerInsetProperties`, `mergeLayerInset`, `readLayerEntranceSide`, `resolveAnchor`, `resolveLayerPortalTarget`, `writeLayerEntranceSide`, `classes`, `DEFAULT_LAYOUT_SLOTS`, `LAYOUT_CLASS_PREFIX`, `layoutStyleClass`, `layoutStyleKey`, `paddingClasses`, `paddingEdgeClass`, `sanitizeStyleKey`, `SPACING_STEPS`, `spacingKey`, `spacingStepSuffix`, `blockDirection`, `createMarkdownFenceTransform`, `createMarkdownFrontmatter`, `createMarkdownHeadingLinks`, `createMarkdownPlugin`, `createMarkdownRemarkTransform`, `createMarkdownSourceDecoration`, `createMarkdownTextTransform`, `getMarkdownPluginCapabilities`, `getMarkdownSourceDecorations`, `isMarkdownExtensionNode`, `isSafeMarkdownParserUrl`, `markdownAstText`, `markdownBlockDirection`, `markdownSoftBreaksPlugin`, `markdownSourceLinesPlugin`, `normalizedMarkdownDestination`, `renderMarkdownPluginNode`, `sanitizeMarkdownLinkUrl`, `slugify`, `uniqueSlug`, `formatFilterValue`, `formatTokenLabel`, `formatTokenText`, `formatTokenValueText`, `resolveDateZone`, `tokenTextKeepsParts`, `clampSize`, `DEFAULT_COLLAPSED_SIZE`, `DEFAULT_MIN`, `DEFAULT_SIZE_FALLBACK`, `endResizeAt`, `getCollapseControls`, `getEffectiveMaxPx`, `isResizableRegion`, `KEYBOARD_LARGE_STEP`, `KEYBOARD_STEP`, `loadPersistedState`, `measureContentBox`, `parseSize`, `persistState`, `resizablePropsOf`, `separatorAttributes`, `SERVER_BASIS`, `STORAGE_PREFIX`, `toPixels`, `getSelectableOptionEntries`, `getSelectableOptions`, `isDivider`, `isOptionData`, `isSection`, `normalizeOption`, `confirmedOffset`, `confirmPoint`, `isSwipeOpen`, `makeSwipe`, `physicalSign`, `resolveRelease`, `SWIPE`, `swipeHostOf`, `swipeHostRootClass`, `swipeWithItemKey`, `createToastPlugin`, `createToastQueue`, `findToastNamesake`, `TOAST_CONTEXT_KEY`, `HOVER_BRIDGE_DELAY`, `pickCloses` |
| 类型 | 357 | `ClassInput`, `Elevation`, `NearestAcceptedDateOptions`, `Status`, `WallClock`, `XStyle`, `AdaptivePresentation`, `AllowedPans`, `ArenaBeganInput`, `AttachOptions`, `ClickDisposition`, `CommittedRef`, `DevWarnings`, `DismissSearchOnTouchDragHandlers`, `GestureArenaOptions`, `GestureClock`, `GestureConstant`, `GestureConstantUnit`, `GestureEnvironment`, `GestureEventContext`, `GestureHostOptions`, `GestureHostStyle`, `GestureListener`, `GestureRecognizerOptions`, `GestureState`, `GestureTouch`, `GestureTransitionListener`, `HapticFeedbackKind`, `HitInsets`, `HitRect`, `InteractionModality`, `IsomorphicLayoutEffect`, `KeyboardCurve`, `KeyboardHeightEvent`, `KeyboardLayoutGuide`, `KeyboardModel`, `KeyboardMove`, `KeyboardProfile`, `KeyboardTransition`, `KeyboardTransitionKind`, `LogicalAxisMapping`, `LogicalOverflowGeometry`, `LogicalScrollAxis`, `LogicalScrollPosition`, `LongPressGestureRecognizerOptions`, `MeasuredScrollAxisState`, `MergedRefValue`, `MobileKeyboard`, `MobileKeyboardOptions`, `ModalityReader`, `NativeScrollProbe`, `NativeTouchBehavior`, `Pan`, `PanDirection`, `PanEvent`, `PanGestureRecognizerOptions`, `PanInput`, `PanOptions`, `PanState`, `PhysicalScrollAxis`, `PinchGestureRecognizerOptions`, `Point`, `PointerKind`, `PressEvent`, `PressGesture`, `PressPaint`, `PressPhase`, `PressStep`, `RecognizerKind`, `RefuseFocusRevealOptions`, `RegisteredScrollAxisState`, `RegisteredScrollOwnerState`, `ResolvedAdaptivePresentation`, `RideOptions`, `RootScrollStyle`, `ScreenEdge`, `ScreenEdgePanGestureRecognizerOptions`, `ScreenScaleTolerance`, `ScrollbarGutterHold`, `ScrollType`, `SelectionLock`, `SetControllableState`, `SwipeDirection`, `SwipeGestureRecognizerOptions`, `TapGestureRecognizerOptions`, `TouchBeganInput`, `TouchConsumer`, `TouchHitAreaOptions`, `TouchHitAreaRef`, `TouchInput`, `TouchPhase`, `TouchSample`, `UseClipboardCopyOptions`, `UseClipboardCopyReturn`, `UseControllableStateOptions`, `UseFocusAcrossSwapOptions`, `UseFocusReturnVisibilityReturn`, `UseGestureRecognizerOptions`, `UseIndicatorFocusRingReturn`, `VelocityTrackerOptions`, `VueRef`, `WatchHitAreaOptions`, `WheelBoundary`, `WheelPhase`, `WheelSegment`, `WithdrawAnnouncement`, `ResolvedMotionKnobs`, `ThemeMotion`, `ThemePalette`, `ThemeReducedMotion`, `ShippedLocale`, `BottomSheetSharedProps`, `StandaloneBottomSheetProps`, `SwitcherBottomSheetProps`, `ButtonContent`, `ButtonSemanticType`, `CalendarRangeProps`, `CalendarSingleProps`, `CarouselConsumerStyle`, `CarouselHandleRef`, `ChatComposerTokenBadge`, `ChatComposerTokenCustom`, `CheckboxInputChangeEvent`, `CheckboxInputFocusEvent`, `CheckboxInputStatus`, `CheckboxInputStatusType`, `CheckboxInputValue`, `CheckboxListContextValue`, `CheckboxListDensity`, `CheckboxListItemAlign`, `CheckboxListStatus`, `RequiredGroup`, `DiffLineKind`, `CollapsibleInput`, `CommandPaletteSearchableItem`, `CommandPaletteSurfaceValue`, `RegisterBusyStartSettle`, `ComplexSelectorContent`, `ComplexSelectorStatusType`, `ComplexSelectorTriggerRenderer`, `ContextMenuPresentation`, `ContextMenuSubMenuPresentation`, `PickerPresentation`, `DialogContent`, `DialogContextValue`, `MenuItemIcon`, `UseMenuKeyboardOptions`, `UseMenuKeyboardReturn`, `EmptyStateHeadingLevel`, `FieldContainerTarget`, `FieldInputForbiddenStyleProp`, `FieldInputStyling`, `InputClearButtonProps`, `InputWrapperClassState`, `ResolvedOptionality`, `TextEntryTraitAttributes`, `TextEntryTraitProps`, `UseInputContainerReturn`, `FileInputMode`, `FormLayoutContextValue`, `HoverCardContent`, `HoverCardRenderProps`, `ComponentIconFallback`, `ComponentIconSlotState`, `ExtendedIconRegistry`, `IconGenerationInfo`, `IconGlyph`, `IconGlyphNode`, `IconGlyphTable`, `IconNodeValue`, `IconRenderable`, `IconSlotProps`, `IconThemeSlug`, `IconThemeSource`, `ResolvedComponentIcon`, `CheckboxIndicatorProps`, `CheckIndicatorProps`, `IndicatorStateProps`, `IndicatorType`, `RadioIndicatorProps`, `InfoTipContent`, `InputGroupInternalContextValue`, `ItemContent`, `ItemContextValue`, `LayerContextRenderProps`, `LayerContextValue`, `LayerDismissReason`, `LayerEntranceSide`, `LayerEscapeBehavior`, `LayerFixedRenderProps`, `LayerMode`, `LayerProps`, `LayerXStyle`, `UseLayerDismissalOptions`, `UseLayerDismissalReturn`, `UseLayerOptions`, `UseLayerReturn`, `LayoutContainer`, `LayoutSlots`, `PaddingEdge`, `LightboxCaption`, `LightboxElementProps`, `LightboxOptions`, `ListContextValue`, `ListItemContent`, `BlockDirectionScope`, `IncrementalState`, `MarkdownAstTableAlignment`, `MarkdownExtensionNode`, `MarkdownExtensionRenderer`, `MarkdownExtensionRenderers`, `MarkdownExtensionsOf`, `MarkdownFenceContext`, `MarkdownFenceNode`, `MarkdownFenceTransformOptions`, `MarkdownFrontmatter`, `MarkdownFrontmatterOptions`, `MarkdownFrontmatterParseResult`, `MarkdownHeadingLinksOptions`, `MarkdownNodeOf`, `MarkdownPluginCapabilities`, `MarkdownPluginData`, `MarkdownPluginDefinition`, `MarkdownPluginEntry`, `MarkdownPluginNodeRendererProps`, `MarkdownRemarkBlockContent`, `MarkdownRemarkBlockquote`, `MarkdownRemarkBreak`, `MarkdownRemarkCitation`, `MarkdownRemarkCode`, `MarkdownRemarkCompatiblePlugin`, `MarkdownRemarkCompatibleTransformer`, `MarkdownRemarkExtension`, `MarkdownRemarkFile`, `MarkdownRemarkHeading`, `MarkdownRemarkImage`, `MarkdownRemarkInlineCode`, `MarkdownRemarkInlineMath`, `MarkdownRemarkLink`, `MarkdownRemarkList`, `MarkdownRemarkListItem`, `MarkdownRemarkMath`, `MarkdownRemarkMessage`, `MarkdownRemarkNodeBase`, `MarkdownRemarkParagraph`, `MarkdownRemarkPhrasingContent`, `MarkdownRemarkPhrasingParent`, `MarkdownRemarkPlugin`, `MarkdownRemarkPoint`, `MarkdownRemarkPosition`, `MarkdownRemarkRoot`, `MarkdownRemarkTable`, `MarkdownRemarkTableAlignment`, `MarkdownRemarkTableCell`, `MarkdownRemarkTableRow`, `MarkdownRemarkText`, `MarkdownRemarkThematicBreak`, `MarkdownRemarkTransformer`, `MarkdownSourceDecoration`, `MarkdownSourceDecorationOptions`, `MarkdownSourceDecorationRange`, `MarkdownSyntaxCapability`, `MarkdownSyntaxContribution`, `MarkdownSyntaxPluginDefinition`, `MarkdownTextTransformContext`, `MarkdownTextTransformOptions`, `MarkdownTokenizeResult`, `MarkdownTokenizerInput`, `MarkdownTransform`, `MarkdownTransformContext`, `MarkdownTransformPluginDefinition`, `MetadataListContextValue`, `OutlineDensity`, `OverlayContent`, `UseOverlayReturn`, `PopoverContent`, `InternalConfig`, `PowerSearchAuxData`, `PowerSearchContent`, `PowerSearchItem`, `RadioListItemAlign`, `RadioListItemContent`, `RadioListStatus`, `ContainerRefLike`, `LayoutEdge`, `ParsedSize`, `PersistedResizableState`, `PillPlacement`, `ResizableDirection`, `SeparatorAttributes`, `SeparatorState`, `SeparatorValue`, `SegmentedControlContextValue`, `SelectableOptionEntry`, `SelectorContent`, `SelectorEmits`, `SelectorHandle`, `SelectorIcon`, `SelectorIdSet`, `SelectorOptionProps`, `SelectorPropsBase`, `SelectorPropsClearable`, `SelectorPropsNonClearable`, `SelectorResolvedProps`, `SelectorStatusPlacement`, `SelectorVariant`, `UseComboboxOptions`, `UseComboboxResult`, `NavItemSize`, `SizeContextValue`, `SliderComponentProps`, `SliderMark`, `SliderOrientation`, `SliderValue`, `SliderValueDisplay`, `SwipeAttachment`, `SwipeBridge`, `SwipeEntry`, `SwipeHost`, `SwipeLayerProps`, `SwipeLayout`, `SwipePanelRefs`, `SwipePhase`, `SwipeRelease`, `SwipeReleaseBehavior`, `SwipeRowFacts`, `SwipeSide`, `SwipeState`, `UseSwipeActionOptions`, `UseSwipeActionResult`, `SwitchChangeEvent`, `SwitchFocusEvent`, `SwitchSize`, `SwitchStatus`, `SwitchStatusType`, `TabListContextValue`, `TableRowParity`, `TableRowPlacement`, `TableRowStatusColor`, `UseTableFilterStateResult`, `TextElement`, `CSSProperties`, `InputPresentation`, `TimestampTooltipLine`, `ToastContent`, `ToastContextValue`, `ToastEntry`, `ToastHostOptions`, `ToastQueue`, `ToastViewportProps`, `TokenizerContent`, `TooltipContent`, `UseTooltipInternalOptions`, `UseTooltipInternalReturn`, `TopNavSlot`, `TreeListContent`, `TypeaheadContent` |

其中约 **107** 个属于**内部内核**（手势 arena / motion / 软键盘 / 命中带 / Layer 几何：如 `GestureArena`、`UIKIT_*`、`PRESS_*`、`LAYER_*`），是 Vue 侧为复刻官方内部能力而公开的类型与常量。它们不是官方 API，但确实扩大了我们的公开面；建议后续把内核收进 `@syntrofic/core/internal` 之类的子路径（或在根 barrel 只保留文档化 API），避免与官方未来新增符号撞名。

### 6.2 value/type 错位（官方 value，我方只有 type-only 导出）

这类符号**名字在、值导不出来**（`import {X}` 会拿到 undefined / TS1362），属于真实缺陷；检测方式是官方 `export {}` 的 value 在我方 barrel 里只出现在 `export type {}`。本轮的 3 项**全部是根 barrel 的 value/type 分类错误**（模块 barrel 里是 value，根 `packages/core/src/index.ts` 却写成 `export type`）——修根 barrel 的导出语句即可（1 行级），与实现无关；属 G21 类回归，建议在 `gen-index --check` 里加 value/type 分类断言。

（无）

---

## 7. 位置漂移（我方已导出，但不在官方同名模块）

共 **159** 个（去重）。**不算缺失**：根 barrel 可直接导入，只是与官方的「模块归属」不同。若要求逐子路径严格对齐，补一行 re-export 即可。典型原因：官方把 hook 放在 `hooks/`，我方把它放在使用它的组件目录里。

| 符号 | 官方模块 | 我方实际位置（首个） |
| --- | --- | --- |
| `Card` | `Layout` | `packages/core/src/components/Card/index.ts` |
| `HoverCard` | `Layer` | `packages/core/src/components/HoverCard/index.ts` |
| `HStack` | `Layout` | `packages/core/src/components/HStack/index.ts` |
| `InternationalizationProvider` | `i18n` | `packages/core/src/components/InternationalizationProvider/index.ts` |
| `Popover` | `Layer` | `packages/core/src/components/Popover/index.ts` |
| `Section` | `Layout` | `packages/core/src/components/Section/index.ts` |
| `Stack` | `Layout` | `packages/core/src/components/Stack/index.ts` |
| `StackItem` | `Layout` | `packages/core/src/components/Stack/index.ts` |
| `Tooltip` | `Layer` | `packages/core/src/components/Tooltip/index.ts` |
| `VStack` | `Layout` | `packages/core/src/components/Stack/index.ts` |
| `composeEventHandlers` | `utils` | `packages/core/src/composables/composeEventHandlers.ts` |
| `createIncrementalState` | `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `dateToISO` | `Calendar/utils` | `packages/core/src/index.ts` |
| `decodeMarkdownCharacterReferences` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.characterReferences.ts` |
| `devError` | `utils` | `packages/core/src/composables/devWarning.ts` |
| `devWarn` | `utils` | `packages/core/src/components/Resizable/Resizable.model.ts` |
| `formatDevMessage` | `utils` | `packages/core/src/composables/devWarning.ts` |
| `getKey` | `utils` | `packages/core/src/components/Chat/chatInternals.ts` |
| `isImeKeyEvent` | `utils` | `packages/core/src/components/DateInput/DateInput.inputParts.ts` |
| `mergeRefs` | `utils` | `packages/core/src/composables/index.ts` |
| `parseInline` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `parseISO` | `Calendar/utils` | `packages/core/src/index.ts` |
| `parseMarkdown` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `parseMarkdownIncremental` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `useEntryAnimation` | `hooks` | `packages/core/src/components/FieldStatus/index.ts` |
| `useHoverCard` | `Layer` | `packages/core/src/components/HoverCard/index.ts` |
| `useInputContainer` | `hooks` | `packages/core/src/components/DateInput/DateInput.inputParts.ts` |
| `useScrollableArea` | `ScrollableArea` | `packages/core/src/composables/index.ts` |
| `useTooltip` | `Layer` | `packages/core/src/components/Tooltip/index.ts` |
| `useTypeahead` | `hooks` | `packages/core/src/components/Selector/hooks.ts` |
| `warnOnce` | `utils` | `packages/core/src/components/Icon/index.ts` |
| `AnimatedLayout` | `hooks` | `packages/core/src/components/Collapsible/Collapsible.types.ts` |
| `BaseProps` | `BaseProps` | `packages/core/src/components/Text/Text.types.ts` |
| `BlockNode` | `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `BuiltinTextColor` | `theme` | `packages/core/src/components/Text/Text.types.ts` |
| `BuiltinTextType` | `theme` | `packages/core/src/components/Text/Text.types.ts` |
| `CardProps` | `Layout` | `packages/core/src/components/Card/Card.types.ts` |
| `DateRange` | `utils` | `packages/core/src/components/Calendar/Calendar.types.ts` |
| `DayOfWeek` | `utils` | `packages/core/src/components/Calendar/Calendar.types.ts` |
| `EntryAnimationPreset` | `hooks` | `packages/core/src/components/FieldStatus/index.ts` |
| `EntryErrorBehavior` | `NumberInput`, `TimeInput` | `packages/core/src/components/DateInput/DateInput.types.ts` |
| `EnumItem` | `PowerSearch` | `packages/core/src/components/PowerSearch/PowerSearch.types.ts` |
| `FilterValue` | `PowerSearch`, `PowerSearch/utils` | `packages/core/src/components/PowerSearch/PowerSearch.types.ts` |
| `HoverCardFocusTrigger` | `Layer` | `packages/core/src/components/HoverCard/HoverCard.types.ts` |
| `HoverCardOptions` | `Layer` | `packages/core/src/components/HoverCard/HoverCard.types.ts` |
| `HoverCardProps` | `Layer` | `packages/core/src/components/HoverCard/HoverCard.types.ts` |
| `HoverCardReturn` | `Layer` | `packages/core/src/components/HoverCard/HoverCard.types.ts` |
| `HoverCardTouchTrigger` | `Layer` | `packages/core/src/components/HoverCard/HoverCard.types.ts` |
| `HStackProps` | `Layout` | `packages/core/src/components/HStack/HStack.types.ts` |
| `IndicatorComponent` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorFamily` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorFamilyMap` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorMap` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorName` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorNameOfFamily` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorProps` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorRegistry` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorSize` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `IndicatorState` | `theme` | `packages/core/src/components/Indicator/Indicator.types.ts` |
| `InlineNode` | `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `InternationalizationProviderProps` | `i18n` | `packages/core/src/components/InternationalizationProvider/InternationalizationProvider.types.ts` |
| `ISODateString` | `utils` | `packages/core/src/components/Calendar/Calendar.types.ts` |
| `ISOTimeString` | `TimeInput` | `packages/core/src/components/DateTimeInput/DateTimeInput.dateUtils.ts` |
| `Key` | `utils` | `packages/core/src/composables/getKey.ts` |
| `KeyFallback` | `utils` | `packages/core/src/composables/getKey.ts` |
| `ListItemNode` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `MarkdownAstBlockContent` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstBlockquote` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstBreak` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstCitation` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstCode` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstDataValue` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstExtensionNode` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstHeading` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstImage` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstInlineCode` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstInlineMath` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstLink` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstList` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstListItem` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstMath` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstNode` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstNodeBase` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstNodeMap` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstParagraph` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstPhrasingContent` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstPoint` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstPosition` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstRoot` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstTable` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstTableCell` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstTableRow` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstText` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MarkdownAstThematicBreak` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.ast.ts` |
| `MathBlockNode` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `MathInlineNode` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `MathParseOptions` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `NumberInputEntryError` | `NumberInput` | `packages/core/src/components/NumberInput/NumberInput.types.ts` |
| `NumberInputProps` | `NumberInput` | `packages/core/src/components/NumberInput/NumberInput.types.ts` |
| `NumberInputSize` | `NumberInput` | `packages/core/src/components/NumberInput/NumberInput.types.ts` |
| `NumberInputStatus` | `NumberInput` | `packages/core/src/components/NumberInput/NumberInput.types.ts` |
| `NumberInputStatusType` | `NumberInput` | `packages/core/src/components/NumberInput/NumberInput.types.ts` |
| `OperatorValue` | `PowerSearch`, `PowerSearch/utils` | `packages/core/src/components/PowerSearch/PowerSearch.types.ts` |
| `ParseOptions` | `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `PixelWidth` | `Table/utils` | `packages/core/src/components/Resizable/Resizable.model.ts` |
| `PlainDate` | `utils` | `packages/core/src/components/Calendar/Calendar.calendarSystem.ts` |
| `PopoverProps` | `Layer` | `packages/core/src/components/Popover/Popover.types.ts` |
| `PowerSearchComponentOverride` | `PowerSearch` | `packages/core/src/components/PowerSearch/PowerSearch.types.ts` |
| `PowerSearchConfig` | `PowerSearch` | `packages/core/src/components/PowerSearch/PowerSearch.types.ts` |
| `PowerSearchFilter` | `PowerSearch` | `packages/core/src/components/PowerSearch/PowerSearch.types.ts` |
| `ProportionalWidth` | `Table/utils` | `packages/core/src/components/Table/Table.types.ts` |
| `ScrollAxis` | `hooks` | `packages/core/src/components/ScrollableArea/index.ts` |
| `ScrollKeyboardAccess` | `hooks` | `packages/core/src/components/ScrollableArea/index.ts` |
| `ScrollOverscroll` | `hooks` | `packages/core/src/components/ScrollableArea/index.ts` |
| `ScrollStickyContainment` | `hooks` | `packages/core/src/components/ScrollableArea/index.ts` |
| `SearchableItem` | `Typeahead/utils` | `packages/core/src/components/Tokenizer/Tokenizer.types.ts` |
| `SearchSource` | `Typeahead/utils` | `packages/core/src/components/Tokenizer/Tokenizer.types.ts` |
| `SectionProps` | `Layout` | `packages/core/src/components/Section/Section.types.ts` |
| `SectionVariant` | `Layout` | `packages/core/src/components/Section/Section.types.ts` |
| `SizeValue` | `Layout` | `packages/core/src/components/Card/Card.types.ts` |
| `SourceRange` | `Markdown/parser` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `StackAlignment` | `Layout` | `packages/core/src/components/Stack/Stack.types.ts` |
| `StackItemProps` | `Layout` | `packages/core/src/components/Stack/StackItem.types.ts` |
| `StackProps` | `Layout` | `packages/core/src/components/Stack/Stack.types.ts` |
| `TableAlignment` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `TableCellNode` | `Markdown/parser`, `Markdown/utils` | `packages/core/src/components/Markdown/Markdown.legacy.ts` |
| `TableColumn` | `Table/utils` | `packages/core/src/components/Table/Table.types.ts` |
| `TextAreaProps` | `TextArea` | `packages/core/src/components/TextArea/TextArea.types.ts` |
| `TextAreaSize` | `TextArea` | `packages/core/src/components/TextArea/TextArea.types.ts` |
| `TextAreaStatus` | `TextArea` | `packages/core/src/components/TextArea/TextArea.types.ts` |
| `TextAreaStatusType` | `TextArea` | `packages/core/src/components/TextArea/TextArea.types.ts` |
| `TextColor` | `theme` | `packages/core/src/components/Text/Text.types.ts` |
| `TextColorMap` | `theme` | `packages/core/src/components/Text/Text.types.ts` |
| `TextInputProps` | `TextInput` | `packages/core/src/components/TextInput/TextInput.types.ts` |
| `TextInputSize` | `TextInput` | `packages/core/src/components/TextInput/TextInput.types.ts` |
| `TextInputStatus` | `TextInput` | `packages/core/src/components/TextInput/TextInput.types.ts` |
| `TextInputStatusType` | `TextInput` | `packages/core/src/components/TextInput/TextInput.types.ts` |
| `TextInputType` | `TextInput` | `packages/core/src/components/TextInput/TextInput.types.ts` |
| `TextSize` | `theme` | `packages/core/src/components/Text/Text.types.ts` |
| `TextType` | `theme` | `packages/core/src/components/Text/Text.types.ts` |
| `TextWeight` | `theme` | `packages/core/src/components/Text/Text.types.ts` |
| `TimeInputEntryError` | `TimeInput` | `packages/core/src/components/TimeInput/TimeInput.types.ts` |
| `TimeInputHourFormat` | `TimeInput` | `packages/core/src/components/TimeInput/TimeInput.types.ts` |
| `TimeInputNativePicker` | `TimeInput` | `packages/core/src/components/TimeInput/TimeInput.types.ts` |
| `TimeInputPresentation` | `TimeInput` | `packages/core/src/components/TimeInput/TimeInput.types.ts` |
| `TimeInputProps` | `TimeInput` | `packages/core/src/components/TimeInput/TimeInput.types.ts` |
| `TimeInputSize` | `TimeInput` | `packages/core/src/components/TimeInput/TimeInput.types.ts` |
| `TimeInputStatus` | `TimeInput` | `packages/core/src/components/TimeInput/TimeInput.types.ts` |
| `TimeInputStatusType` | `TimeInput` | `packages/core/src/components/TimeInput/TimeInput.types.ts` |
| `TooltipFocusTrigger` | `Layer` | `packages/core/src/components/Tooltip/Tooltip.types.ts` |
| `TooltipOptions` | `Layer` | `packages/core/src/components/Tooltip/Tooltip.types.ts` |
| `TooltipProps` | `Layer` | `packages/core/src/components/Tooltip/Tooltip.types.ts` |
| `TooltipReturn` | `Layer` | `packages/core/src/components/Tooltip/Tooltip.types.ts` |
| `TooltipTouchTrigger` | `Layer` | `packages/core/src/components/Tooltip/Tooltip.types.ts` |
| `UseInputContainerOptions` | `hooks` | `packages/core/src/components/DateInput/DateInput.inputParts.ts` |
| `UseTypeaheadOptions` | `hooks` | `packages/core/src/components/Selector/hooks.ts` |
| `UseTypeaheadReturn` | `hooks` | `packages/core/src/components/Selector/hooks.ts` |
| `VStackProps` | `Layout` | `packages/core/src/components/Stack/index.ts` |
| `WidthBreakpointName` | `theme` | `packages/core/src/components/AppShell/AppShell.types.ts` |

---

## 8. 结构性重命名 / 已内联等价（不算缺口）

共 **13** 个。官方把它们做成独立模块/导出，我方内联在宿主组件里（能力等价、无同名导出）。这是 Vue 侧的合理结构差异；按「官方 API 逐字对齐」的硬指标计分时会被算作缺名，但不影响功能。人工核对结论如下：

| 官方符号 | 官方模块 | 我方等价 | 说明 |
| --- | --- | --- | --- |
| `DropdownMenuContext` | `DropdownMenu` | `DropdownMenuContextKey` | Vue 侧为 injection key 常量 |
| `InteractiveRoleContext` | `InteractiveRoleContext` | `INTERACTIVE_ROLE_CONTEXT` | Vue 侧为 injection key 常量 |
| `LayerContext` | `Layer` | `useLayerContext` | Vue 侧为 composable + injection key |
| `LayerDepthProvider` | `Layer` | `provideLayerDepth` / `LAYER_DEPTH_KEY` | Provider 组件 ↔ provide 函数（Vue 惯用法） |
| `NavHeadingCloseContext` | `NavMenu` | `SideNavHeading` | 内联（provide/inject） |
| `NavHeadingCloseContextValue` | `NavMenu` | `SideNavHeadingProps` | 内联（provide/inject） |
| `NavHeadingMenu` | `NavMenu` | `TopNavMenu` / `SideNavHeading` | 内联进 TopNavMenu / SideNavHeading |
| `NavHeadingMenuContext` | `NavMenu` | `SideNavHeading` | 内联（provide/inject） |
| `NavHeadingMenuContextValue` | `NavMenu` | `SideNavHeadingProps` | 内联（provide/inject） |
| `NavHeadingMenuItem` | `NavMenu` | `TopNavMenuItem` / `TopNavMegaMenuItem` | 内联进 TopNav 菜单项 |
| `NavHeadingMenuSize` | `NavMenu` | `SideNavHeadingProps` | 内联（provide/inject） |
| `useNavHeadingCloseContext` | `NavMenu` | `SideNavHeading` | 内联（provide/inject） |
| `useNavHeadingMenuContext` | `NavMenu` | `SideNavHeading` | 内联（provide/inject） |

---

## 9. 补齐建议与工作量估算

### 9.1 工作量总览（真缺实现部分）

「完全没实现」的 169 个符号，去重后落在 **39 个官方源文件**上，合计 **8877 有效行**；按「有效行 × 1.5（含类型与单测）」估算 **≈13316 行** 新增代码。这是纯代码量，不含视觉回归（`parity:visual`）、手势真机验证与文档成本。

| 官方源文件（按有效行降序，前 12） | 有效行 | 涉及缺失符号 |
| --- | ---: | --- |
| `官方包/src/palette/generator.ts` | 997 | `COMPACT_11_STOPS`, `DEFAULT_21_STOPS`, `generateTonalPalette`, `PALETTE_BLACK`, `PALETTE_RECIPE`, `PALETTE_RECIPE_V2` …+2 |
| `官方包/src/theme/themeAdaptations.ts` | 921 | `compactDefinition`, `DEFAULT_COMPACT_DEFINITION`, `DEFAULT_WIDTH_BREAKPOINTS`, `WIDTH_BREAKPOINT_NAMES` |
| `官方包/src/hooks/useMenuPress.ts` | 854 | `isMenuPressActivation`, `MENU_PRESS_MARKER`, `useMenuPress` |
| `官方包/src/Selector/hooks.ts` | 614 | `useSelectedItemOffset` |
| `官方包/src/hooks/useOverflow.ts` | 574 | `useOverflow` |
| `官方包/src/Popover/usePopover.tsx` | 493 | `usePopover` |
| `官方包/src/dragToSnapPoints/createDragToSnapPoints.ts` | 479 | `createDragToSnapPoints`, `createSnapDrag`, `DEFAULT_FLICK_THRESHOLD` |
| `官方包/src/hooks/menuPressGesture.ts` | 393 | `MENU_PRESS_SETTLE_MS`, `menuPressStep` |
| `官方包/src/Layer/useTouchTrigger.ts` | 321 | `isActionTrigger`, `useTouchTrigger` |
| `官方包/src/hooks/useGridFocus.ts` | 320 | `useGridFocus` |
| `官方包/src/MultiSelector/hooks.ts` | 301 | `useMultiCombobox` |
| `官方包/src/theme/syntax/presets.ts` | 252 | `allSyntaxPresets`, `catppuccinLatte`, `catppuccinMocha`, `darkSyntaxPresets`, `dracula`, `githubDark` …+9 |

**按子系统归堆**（关联 `docs/09-known-gaps.md` 的缺口编号）：

| 子系统 | 关联缺口 | 缺失 | 严/中/低 |
| --- | --- | ---: | :---: |
| 主题 token / adaptations / syntax theme | G14 / G15 | 68 | 1 / 34 / 33 |
| 共享 hooks（焦点/菜单/typeahead/overflow…） | G1 / G15 | 52 | 0 / 19 / 33 |
| motion / 手势 factory（animator、dragToSnapPoints、reorderable） | G6 / G9 | 26 | 0 / 6 / 20 |
| 共享 utils（日期/时间/颜色/事件/分组） | G15 | 18 | 0 / 15 / 3 |
| Layer / Popover / HoverCard 低层 API | G15 | 15 | 0 / 3 / 12 |
| 组件局部（其余） | — | 13 | 0 / 4 / 9 |
| Markdown 插件 / parser / remark | G14 | 5 | 0 / 0 / 5 |
| Chat 语音/输入法附属 | G8 / G15 | 4 | 0 / 1 / 3 |
| Dialog / AlertDialog imperative API | G15 | 4 | 0 / 2 / 2 |
| SizeContext（尺寸级联） | G11 | 1 | 0 / 1 / 0 |

按子系统归堆的建议收口顺序：① `utils` 共享函数（多数只差导出/抽共享，1–2 人日）→ ② `hooks` 共享 hooks（useListFocus/useGridFocus/useTypeahead/useMenuPress 等，G1/G15，2–3 人日）→ ③ token/theme adaptations 与 syntax theme（≈1 人日）→ ④ palette 生成器（≈1 人日）→ ⑤ CodeBlock Highlight API（G26，1–2 人日）→ ⑥ Markdown plugins/remark/parser 全量（G14，3–4 人日）→ ⑦ Layer/Popover/HoverCard 低层 API（G15，1–2 人日）→ ⑧ animator/dragToSnapPoints/reorderable 工厂（随 motion 帧级语义，1–2 人日）。

### 9.2 严重项逐条

估算口径：官方源码**有效行数**（去版权头/注释/空行）；括号内 `≈1.5×` 已含类型与单测。落点优先复用我方同名组件目录；依赖来自官方源码 import 列表（相对路径 = 同模块/跨模块依赖）。

### `SyntaxTheme`

- **官方模块**：`theme`, `theme/syntax`
- **官方实现**：`官方包/src/theme/syntax/SyntaxTheme.tsx`（有效 107 行 / 原始 193 行）
- **缺口性质 / 联动**：G14/G15：属于 theme/syntax 子系统（defineSyntaxTheme / useSyntaxTheme / presets / tokens / SyntaxTheme 组件，官方约 5 个文件）。建议与 CodeBlock 语法高亮、Markdown 代码块一起收口。
- **补齐落点**：`packages/core/src/theme/syntax/（新建 SyntaxTheme.ts / SyntaxTheme.vue）`
- **补齐成本**：≈107 行有效源码（含类型/测试约 161 行）
- **官方依赖**：`react`, `./defineSyntaxTheme`, `../useTheme`, `../../utils/color`, `../../utils/sharedContext`, `../../utils/devWarning`
- **验收**：`vue-tsc` 0 error；组件 6 件套 + `docs/parity/SyntaxTheme.md`（若为组件）；`vitest run <dir>` / `parity:css` / `parity:dom` 不回退；从根 barrel **值导出**（G21 口径）。

---

## 10. 附录 A：结构性映射与打包差异（人工维护）

| 项 | 官方 | 我方 | 说明 |
| --- | --- | --- | --- |
| 模块 `SizeContext` | `官方包/dist/SizeContext/index.d.ts` | `packages/core/src/components/SizeContext/index.ts` | 官方独立 SizeContext 模块（Selector/SideNav/ButtonGroup/Table 等 20+ 组件消费）；我方**未移植**，InputGroup 的 useSize 语义不同，不算匹配（G11） |
| 模块 `InteractiveRoleContext` | `官方包/dist/InteractiveRoleContext/index.d.ts` | `packages/core/src/composables/index.ts` | 官方独立模块；我方由 composables/useInteractiveRole 承载 |
| 模块 `NavMenu` | `官方包/dist/NavMenu/index.d.ts` | `packages/core/src/components/TopNav/index.ts`<br>`packages/core/src/components/SideNav/index.ts` | 官方 NavHeadingMenu 家族；我方内联进 TopNavMenu / SideNavHeading |
| 模块 `SnapPaging` | `官方包/dist/SnapPaging/index.d.ts` | `packages/core/src/components/Carousel/index.ts` | 官方独立模块；我方由 Carousel 的 useSnapPaging 承载 |
| 模块 `palette` | `官方包/dist/palette/index.d.ts` | `packages/core/src/theme/index.ts` | 官方 palette 子路径；我方主题引擎内部生成色板，未公开 generateTonalPalette 一族 |
| 模块 `BaseProps` | `官方包/dist/BaseProps.d.ts` | `packages/core/src/utils/types.ts`<br>`packages/core/src/utils/index.ts` | 官方 React HTMLAttributes 基类；Vue 版由 attrs 透传，无等价类型 |
| 包导出 | `@astryxdesign/core/{Button,theme,utils,i18n,hooks,CodeBlock/languages/*,Markdown/plugins,…}` | `@syntrofic/core`、`@syntrofic/core/theme`、`@syntrofic/core/i18n`、`@syntrofic/core/*`（`*` → `components/*/index.ts`） | 我方**未**暴露 `./utils`、`./hooks`、`./CodeBlock/languages/*` 等子路径；这些符号只能从根 barrel 取。见 `packages/core/package.json`。 |

## 11. 附注：本轮审计的已知取舍

1. **严重项已逐条人工核对**：1 个严重项全部确认是「官方独立模块 + 我方内联/改名」或「真缺组件」，没有把内联实现误报为缺口（见 §8）。
2. **子路径 ≠ 缺失**：官方 `CodeBlock/languages/*`（9 个语言值）、`Markdown/parser`、`Calendar/utils` 等只通过子路径公开；我方在源码里已有同名导出（如 `components/CodeBlock/languages/dockerfile.ts`），本脚本按「源码任意位置有同名导出」判为 covered，不计缺失。
3. **StyleX 子路径（18 个）整体排除**：官方 `Layout/padding.stylex`、`Text/text.stylex` 等是 StyleX 编译产物（样式对象），Vue 侧等价实现是 CSS + `var(--token)`，不按符号移植；组件 index 里再导出的 22 个 StyleX 符号（如 Layout 的 container/stack）同样单列不计缺失。
4. **`keyboard` / `gestures` / `motion` / `virtualization` / `internal/*` 不审计**：官方未在 `package.json#exports` 暴露（或明确标 internal），不属公开 API 承诺。
5. **匹配率的分母**：模块级匹配率的分母是「官方公开模块导出名实例数」（含同一符号在多个模块重复出现，如 Breadcrumbs re-export 的 DropdownMenu 系列）；全局 barrel 匹配率的分母是根 barrel 闭包去重符号数。两个口径都在上表给出，避免单一口径被误读。

## 12. 如何复跑

```bash
# 打印摘要并重写本文件
node scripts/audit-api-parity.mjs

# 只输出 JSON（CI / diff 用；同步写 fd 1，不截断）
node scripts/audit-api-parity.mjs --json

# 逐模块明细 + 指定输出路径
node scripts/audit-api-parity.mjs --verbose --md /tmp/api-parity.md
```

> ⚠️ 官方包升级（`@astryxdesign/*` 版本变化）后必须复跑本脚本，否则本文件所有数字失效；同时按 `docs/03` 的 vendor 流程更新 `.reference/`。
