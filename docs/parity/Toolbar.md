# Toolbar 一致性报告

- 官方来源：`src/Toolbar/Toolbar.tsx`（534 行）+ `Toolbar.doc.mjs`
- Vue 实现：`packages/core/src/components/Toolbar/`
- 历史验收：DOM、样式（4 条动态声明已登记）和基础键盘路径通过。随后接入的共享键盘提示和布局检测仅核对源码。
- 覆盖：fixtures 16 条（default/start/end/two-lane/size×3/three-lane/vertical×2/gap×2/dividers/variant/class/data-testid）
- 已登记偏差：
  - ⚠️ `gap` / `sideLaneBasis` / `startFolds` / `twoLaneStart`：官方 spec 含动态表达式（`gapValue`、`amount`、条件对象），
    parity:css 无法解析；Vue 以「类 + 内联 CSS 变量」复刻（ADR-4），值语义等价。
  - 复用 `composables/useListFocus` 与 `oneTabStopAmong`。全禁用时仍保留一个工具栏 Tab 停靠点。
  - 内容用 props 传文本的 fixtures：parity harness 只把 default slot 转发给 React 侧（start/center/end 插槽不可序列化）。
- 当前源码：Toolbar 提供 SizeContext，渲染共享键盘提示，对外的 `el` 指向 Section 根。三个内容 prop 可直接渲染 Vue VNode。
- 有底部分隔线时观察各列垂直区间。列换行后去掉 Tab 指示器位移，恢复到一行后重新把指示器落在分隔线上。
- 键盘提示显示与关闭、列换行临界尺寸，以及全禁用工具栏的 Tab 行为仍待浏览器对照。


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：0/16 通过（全部「尺寸不符」：Vue 高 12px；two-lane 起始 lane 723px vs 23px 等）。

**根因（4 条并列）**

1. `Table/table-selection-toolbar.css` 复制了一份 `.astryx-toolbar` 布局规则（含
   `[data-size='md'] { min-height: var(--size-element-md) }` 与自己的 gap 变量）。构建产物里
   组件 CSS 是全局拼接的，该文件排在 `Toolbar.vue` 之后 → 反压 Toolbar 自己的
   `min-height: var(--size-element-sm)` 与 `gap: var(--astryx-toolbar-gap)`（44→56、gap→normal）。
2. 官方 `startFolds`/`twoLaneStart` 的 flex 属性都只在 `:has(> .astryx-overflow-list)` 条件下生效
   （默认 null）；Vue 侧无条件写死 `flex-grow: 1000000 / flex-basis: 0%` → 起始 lane 吃掉整行。
3. 每个 lane 都要叠加官方的 `dynamicStyles.gap(gapVar)`；Vue 只给根加了 gap，lane 内多子项少 4px。
4. 官方三栏 `vertical` 只叠加 `verticalThreeLane`（align-items:stretch），**不**切
   `flex-direction: column`；Vue 无条件加 `--vertical` → 三栏被竖排（84 vs 44）。
   另外 `endOnly` 的 `margin-inline-start:auto` 在官方被后应用的 `edgeCompSlot.inset` 整体覆盖
   （StyleX 同属性后者胜出，inset 的默认值是 null）→ 官方 DOM 上该声明实际不存在，Vue 不应补。

**修法**：删除 `table-selection-toolbar.css` 的重复规则（见 TableSelectionToolbar 报告）；
`Toolbar.vue` 用 `:has(> .astryx-overflow-list)` 限定条件 flex、lane 补 gap、vertical 条件化、
删除 endOnly 的 margin auto、edge compensation 负 margin 改用 inset 变量
（`.astryx-toolbar__side` 的 `flex-basis` 默认 0px、仅在 `:has(> [data-astryx-edge-comp])` 时用 inset 值）。

**修复后**：16/16 ✅、最大差异率 0.000%。
