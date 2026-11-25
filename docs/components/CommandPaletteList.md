# Command Palette List

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Overlay / CommandPalette · 官方源码 `CommandPalette`（1944 行）

Scrollable results container. Renders as a listbox standalone, and inside CommandPalette while selectable results exist. Contains CommandPaletteItem and CommandPaletteGroup children.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Items, groups, and empty states. |
| `label` | `string` |  | `'Commands'` | Accessible label for the listbox. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# CommandPaletteList 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/CommandPalette/CommandPaletteList.tsx`（117 行）+ `CommandPaletteList.doc.mjs`（63 行）
- Vue 实现：`packages/core/src/components/CommandPalette/CommandPaletteList.vue`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**

## 覆盖

- `parity:dom`：3 fixtures 全 ✅——独立组合恒 `role="listbox"` + `aria-label="Commands"`
  可覆写、`id` 透传、className。
- `parity:css`：`list` style key 全 ✅（`overflow-y:auto` / `max-height:100%` /
  `padding:var(--spacing-1)` / `flex:1` / `display:flex` / `flex-direction:column` /
  `gap:var(--spacing-0-5)`）。
- 面板内语义：仅在存在可选结果时输出 `role/aria-label`，空态/等待态保留同一容器但撤销
  listbox（CommandPalette.test.ts 覆盖）。

## 已登记偏差

- **不使用 ScrollableArea**（用户任务说明中的复用项之一）：官方 `CommandPaletteList` 是
  普通 `<div>`（`overflow-y:auto` + `max-height:100%`），既无滚动阴影也无包裹层；
  若改套 ScrollableArea 会新增官方不存在的元素与稳定类，破坏 parity:dom 的逐节点契约。
  因此按官方实现，不引入额外组件（见 docs/02「与官方冲突时以官方为准」）。

## 未覆盖 / 后续

- 视觉一致性（`parity:visual`）未运行。
- `scrollIntoView` 的滚动行为在 jsdom 中无实现（可选链跳过），真实浏览器验收。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。