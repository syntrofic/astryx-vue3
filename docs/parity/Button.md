# Button 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Button/Button.tsx`（1247 行）
  + `buttonHitArea.ts` + `index.ts` + `Button.doc.mjs`
- Vue 实现：`packages/core/src/components/Button/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（偏差见下）
- 覆盖：fixtures 37 条：
  - variant：primary / secondary / ghost / destructive（4/4）
  - size：sm / md / lg（3/3）
  - elevation：none / low / med / high（4/4）
  - isIconOnly、isLoading、loading+icon-only、loading+interruptible、isDisabled
  - href（普通/primary/禁用回退 button）、type=submit（普通/禁用）
  - width（`100%` / `240` 数字）、icon/endContent（字符串 prop 形态）
  - children（与 label 不同 / 与 label 相同）
  - **tooltip（12 条）**：与名称不同 / 相同、icon-only 两态、icon 字符串、endContent、
    调用方 `aria-describedby` 组合、调用方 `aria-label`、link、disabled、loading、
    空字符串（官方 quirk）
- 自动化结果：
  - `parity:dom -- Button`：**fixtures 37/37 ✅**
  - `parity:css -- Button`：**keys 43 · ✅ 42 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - `vitest run packages/core/src/components/Button/Button.test.ts`：**28/28 ✅**
- 已登记偏差：
  1. **`width` 动态样式**：官方 `dynamicStyles.width` 编译为「动态类 + 内联 CSS 变量」
     （SSR：`style="--x-<hash>:240px"` + 原子类 `width:var(--x-<hash>)`）。Vue 版按 ADR-4
     复刻为 `.astryx-button--sized { width: var(--astryx-button-width) }` + 内联
     `--astryx-button-width`。parity:dom 归一化忽略变量名、只比较数量/值 → ✅；
     parity:css 对该动态 key 记 ⚠️「ADR-4 已批准模式」。
  2. **截断标签提示**使用共享测量。键盘焦点到达且标签确实截断时显示全文，已有提示优先。
     视觉提示保持按钮元素和焦点，浏览器行为待核验。
  3. **插槽形态 icon/endContent 的名称判定**：官方 `addsNoName` 可静态识别
     `<Icon label=…>`；Vue 插槽内容不可静态判定，按「会加名字」保守处理。仅影响
     「tooltip 与可访问名完全相等 → 是否输出 `aria-describedby`」这一分支，且只在
     非 icon-only + 插槽传装饰性 Icon 的组合下多输出一次 describedby。
     prop 形态的 Icon VNode（如 Banner 内置控件）已能正确识别（`AstryxIcon`）。
  4. **`clickAction` 的 React transition**：Vue 以 `isPending` ref + `await` 展开；
     pending 的视觉/去重语义等价（ref guard、`isInterruptible` 去重豁免逐条保留）。
- 已接入的共享行为：
  - Button 向图标内容提供默认尺寸，读取 InputGroup 的禁用状态和连接样式，并用组件翻译器播报加载。
  - 组按压通过层内上下文传给按钮。ToggleButtonGroup 自己绘制成员命中带，菜单触发器保留独立手势。
  - `useTouchHitArea` 的 JS 测量（W11-hitArea，2026-11-25）：命中
     测量内核已移植为 `composables/hitArea.ts` + `composables/useTouchHitArea.ts`；
     Button 经 `useButtonHitAreaOptions()`（官方 `ButtonHitAreaContext`）+ 根元素
     `useHitAreaWatch` 接线，insets 写到根、由内容包装层的 `::after` 带读取。
     测试与 parity 数字见 `docs/parity/composables.md` §5。
- 未覆盖/后续：
  - 截断标签提示的键盘、指针和现有提示覆盖分支待浏览器核验；
  - 组按压、InputGroup 边缘及加载播报待浏览器核验；
  - tooltip 的触摸/按住细节沿用 Tooltip 子系统的裁剪版（见 `docs/parity/Tooltip.md`）；
  - `href` 的 SafeLink 目的地校验沿用 `../Link` 的 `useLinkComponent`（与官方同源）。
- 样式范围说明：Button.vue 的 `@layer astryx-base` 同时内联了官方组合的共享样式模块
  声明（`focusOutlineStyles.focusVisible`、`interactionOverlayStyles.backgroundImage`、
  `rowPressLayerStyles.cell/cellOnImage`、`controlPressLayerStyles.control`、
  `touchHitAreaStyles.layer`）——Vue 无 StyleX 跨模块复用，`parity:css` 已把这些
  importedStyleModules 的声明识别为「可用属性」，不计为多余属性。
  Spinner 样式不再内联：`loading` 的 spinner 复用 `../Spinner` 组件
  （官方 Button 同样组合 Spinner，`<Spinner size="sm" shade="inherit" />`）。

## tooltip 的 SSR 注入（与官方逐字符一致）

官方 `Button.tsx:937-950, 1141-1161, 1232-1244`：`useTooltip({placement:'above', isEnabled: tooltip != null})`
→ `describedByProp`（与调用方 `aria-describedby` 组合）+ `renderTooltip`（context 层，SSR
只输出惰性哨兵）。Vue 版复用 `components/Tooltip` 的 sibling 模式 + `components/Layer`
的 `useLayerId`，把同一形状复刻出来。

| 分支 | 官方 React SSR | Vue SSR | 结果 |
| --- | --- | --- | --- |
| `tooltip` ≠ 可访问名 | `aria-describedby="_R_0_"` + `<template></template>` | `aria-describedby="_R_0_"` + `<template></template>` | ✅ |
| `tooltip` = 可访问名（`isTooltipName`） | 无 `aria-describedby`，仍有哨兵 | 同 | ✅ |
| 调用方 `aria-describedby` | `"caller-hint _R_0_"`（调用方在前） | `"caller-hint _R_N_"` | ✅ |
| icon-only + tooltip | 可访问名 = `label`（`needsAriaLabel` 分支） | 同 | ✅ |
| `tooltip=''` | `aria-describedby` 悬空、**无**哨兵（官方 truthiness quirk） | 同 | ✅ |
| 无 `tooltip` | 无 describedby、无哨兵、单根 `<button>` | 同（`ButtonRoot` 保单根） | ✅ |

实现要点：

- 层 id 用 `useLayerId()`（`v-N` → `_R_N_`），同时写入 `aria-describedby` 与 Layer 的
  `id`，所以打开态 `document.getElementById(describedBy)` 能找到 `role="tooltip"` 表面
  （单测 locked）；关闭态是悬空引用，L2 的文档顺序归一化两侧一致。
- `ButtonRoot.ts` 是内部「根形态开关」：无 tooltip 返回单根 vnode（保留单根契约，
  IconButton/ToggleButton/ClearButton 等包装组件与既有测试不受影响），有 tooltip 返回
  `[元素, 层]` Fragment（官方 React Fragment 同构）。挂载后一旦渲染过 tooltip 层就保持
  Fragment 形态（`stableRootShape`），因此 tooltip 运行时增删只增删哨兵、按钮元素身份与
  焦点保留（与官方一致；单测锁定）。唯一形态切换点是「挂载时无 tooltip、之后首次添加」，
  官方此时已是 Fragment，Vue 侧会重建一次根元素（登记为已知微小差异）。
- `addsNoName` 的 Vue 等价判定：`icon`/`endContent` 为 VNode 或组件定义且类型是
  `AstryxIcon` 时看 `label` prop；插槽内容不可静态判定（偏差 3）。

验证证据：

```
parity:dom -- Button            fixtures 37/37 ✅（tooltip 12 条）
parity:dom -- IconButton        fixtures 11/11 ✅（tooltip 3 条）
parity:dom -- Banner            fixtures 28/28 ✅（含 is-dismissable / collapsible-* 3 条回归）
parity:dom -- TextInput         fixtures 35/35 ✅（clear-with-value：clear 按钮的 describedby+哨兵）
vitest run Button.test.ts       28/28 ✅（含 hover 后真实 hint 表面挂载、tooltip 增删保持按钮身份）
```
