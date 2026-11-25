# Toolbar

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Action / Toolbar · 官方源码 `Toolbar`（547 行）

Toolbar is a horizontal bar with left, center, and right areas. Use it for contextual actions within a content area (above a table, inside a card, or in a panel), not as a page-level header. Set the size once on the toolbar and all buttons, inputs, and tabs inside it match automatically.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`toolbar`、`nav`、`bar`、`actions`、`buttonbar`、`header`、`footer`、`action-bar`、`control-bar`

## Vue 用法

# Toolbar（工具栏）

> 官方来源：`@astryxdesign/core@0.7.17` `src/Toolbar/Toolbar.tsx`（534 行）+ `Toolbar.doc.mjs`；
> 依赖 `src/Section/Section.tsx`（已移植）、`src/SizeContext`（未移植）、`hooks/useListFocus`、`hooks/useKeyboardHint`。

工具栏容器：2-lane（start/end）/ 3-lane（start/center/end）布局、edge compensation、
roving tabindex + 方向键/Home/End、底部 rail 时把 Tab indicator 下拉。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Toolbar.vue` | Section 包裹 + `role="toolbar"` 内层；lanes、edge compensation 内联变量、键盘导航 |
| `Toolbar.types.ts` | ToolbarProps / ToolbarSize |
| `useListFocus.ts` | 官方 hook 目录内按需移植（TEMP-PENDING 迁移 composables） |
| `Toolbar.fixtures.ts` | parity:dom 16 条（内容用 props 传文本，harness 只转发 default slot） |
| `Toolbar.test.ts` | 7 用例 |

## API 映射

| 官方 | Vue |
| --- | --- |
| `startContent` / `centerContent` / `endContent`（ReactNode） | 同名 prop + `#start`/`#center`/`#end` 插槽（插槽优先） |
| `label`（aria-label） | 同名 |
| `size` / `gap` / `orientation` / `variant` / `dividers` / `xstyle` | 同名；size 缺省 'md' |
| `Section` 透传（variant/paddingBlock=2/dividers/className/style/xstyle） | ✅ 使用已移植 Section |
| `ref` | `defineExpose({el})`（当前暴露内层 toolbar div，官方 ref 指向 Section 根） |

## 键盘 / ARIA 对照

| 官方行为 | Vue 版 |
| --- | --- |
| `role="toolbar"` + `aria-label` + `aria-orientation` | ✅ |
| roving tabindex：button/input/a[href]/[tabindex]，boundary 排除嵌套 toolbar/popover | ✅ |
| 方向键（orientation）/ Home / End / wrap / 跳过 disabled | ✅ |
| `hasCaretGuard`：文本输入内的方向键不被劫持 | ✅（简化 caret 判定） |
| 每 lane 的 gap 用内联 CSS 变量（`--x-gap`） | ✅ `--astryx-toolbar-gap` |
| edge compensation：`:has(> [data-astryx-edge-comp]:first-child/last-child)` + 内联 inset 变量 | ✅ 声明逐条转写 |
| 底部分隔线时 `--_tab-indicator-bottom` 下拉 indicator | ✅（未做 wrap 检测） |

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| **SizeProvider（SizeContext）未移植** | size 不向子组件级联（Button/TextInput 等需显式 size）。 |
| **useKeyboardHint 未移植** | 键盘提示浮层缺失；保留 `<template>` 哨兵。 |
| **换行检测（lanesHaveWrapped）未移植** | 底部分隔线时 indicator 恒下拉（官方在 lanes 换行时保持贴 tab）。 |
| `useListFocus` 目录内副本 | TEMP-PENDING 迁移 composables。 |
| ref | 官方 ref 是 Section 根元素；Vue 暴露内层 toolbar div（差异登记）。 |

## 示例

```vue
<Toolbar label="Actions" size="sm" gap="1" dividers="['bottom']">
  <template #start><Button label="Cut" variant="ghost" /></template>
  <template #center><Text>Title</Text></template>
  <template #end><Button label="Settings" variant="ghost" /></template>
</Toolbar>
```

## 验收

```
vitest: 7 用例 ✅
parity:css Toolbar ✅（keys 18 · ✅14 · ⚠️4：动态值/对象值，见 parity 文档）
parity:dom Toolbar ✅16/16
```

## 一致性

# Toolbar 一致性报告

- 官方来源：`src/Toolbar/Toolbar.tsx`（534 行）+ `Toolbar.doc.mjs`
- Vue 实现：`packages/core/src/components/Toolbar/`
- 结论：DOM ✅ / 样式 ✅（4 ⚠️）/ 行为 ✅（2-lane/3-lane、roving tabindex、edge compensation 声明）
- 覆盖：fixtures 16 条（default/start/end/two-lane/size×3/three-lane/vertical×2/gap×2/dividers/variant/class/data-testid）
- 已登记偏差：
  - ⚠️ `gap` / `sideLaneBasis` / `startFolds` / `twoLaneStart`：官方 spec 含动态表达式（`gapValue`、`amount`、条件对象），
    parity:css 无法解析；Vue 以「类 + 内联 CSS 变量」复刻（ADR-4），值语义等价。
  - `useListFocus` 目录内副本（G15 代码复用债；行为与官方等价）
  - 内容用 props 传文本的 fixtures：parity harness 只把 default slot 转发给 React 侧（start/center/end 插槽不可序列化）。
- 未覆盖/后续：
  - `SizeProvider`（size 向子组件级联）、`useKeyboardHint`、换行检测（lanesHaveWrapped）未移植。
  - Section 的 `--container-padding-*` 由已移植 Section 提供；Layout 容器完备后 edge compensation 才完全生效。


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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。