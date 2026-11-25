# Table Selection Toolbar

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Table & List / Table · 官方源码 `Table`（16761 行）

Selection-aware bulk-action surface built on Toolbar. Pass selectionState from useTableSelectionState so count, visibility, and complete clearing stay synchronized with the Table selection plugin. When the app keeps its own selection, such as every row matching a query across server pages, it passes its own TableSelectionState instead (see the example). The component owns no table or sticky layout: place it in flow or apply caller-owned positioning through xstyle.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `selection` | `TableSelectionState` | ✅ | `` | Shared selection state: selectedKeys, selectedCount, hasSelection, and clearSelection. Usually useTableSelectionState returns it; an app that keeps its own selection builds it. |
| `startContent` | `ReactNode` |  | `` | Product-owned action controls aligned to the logical start. Child controls inherit the toolbar size. |
| `label` | `string` |  | `Bulk actions` | Accessible name for the action surface. |
| `renderSelectionLabel` | `(selectedCount: number) => ReactNode` |  | `count => `${count} selected`` | Overrides the visible count text for localisation or domain-specific copy. |
| `clearLabel` | `string` |  | `Unselect All` | Visible label for the command that clears the complete controlled selection. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `sm` | Toolbar size. Cascades to product action controls and the clear action. |
| `variant` | `SectionVariant` |  | `muted` | Toolbar surface variant. |
| `xstyle` | `StyleXStyles` |  | `` | Caller-owned layout styles, including sticky positioning for floating compositions. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TableSelectionToolbar 一致性报告

- 官方来源：`packages/core/src/Table/TableSelectionToolbar.tsx`（102 行）
- Vue 实现：`packages/core/src/components/Table/TableSelectionToolbar.vue`（与 Table 同目录，parity-dom 按 `TableSelectionToolbar.fixtures.ts` 发现）
- 结论：DOM ✅ / 样式 ✅（无自有 StyleX 声明，n/a）/ 行为 ✅
- 覆盖：fixtures 见 `TableSelectionToolbar.fixtures.ts`（parity-dom 全绿）

## DOM / 属性对照

- `!selection.hasSelection` → 渲染 null（Vue 空注释节点，归一化后与官方空输出等价）。
- 可见时结构（与官方 Toolbar 逐节点一致）：
  Section（`data-variant` 默认 `muted`、paddingBlock 2）→
  `div[role=toolbar][aria-label][aria-orientation].astryx-toolbar[data-size]` →
  布局 lane（内联自定义属性：gap / 边缘补偿 inset；三栏布局另有 sideLaneBasis）→
  `<span>N selected</span>` + ghost Button（清除命令）→ 官方 `useKeyboardHint` 的空 `<template>` 占位。
- 文案默认走 i18n（`TableSelectionToolbar.generated` 英文回退）：`t('@astryx.table.selection.bulkActionsLabel')` = `Bulk actions`、`t('@astryx.table.selection.clearAll')` = `Unselect All`、选中计数 `t('@astryx.table.selection.selectedCount', {count})`（ICU `{count, number} selected`）。
- 键盘：清除命令是原生 Button（Enter/Space）；官方 Toolbar 的 roving tabindex 未移植。
- 样式：官方 Toolbar/Section 的布局声明放 `table-selection-toolbar.css`（独立文件，见 README §5）。
- **TEMP-PENDING（G11/G15）**：无 roving tabindex / 键盘提示 / SizeProvider（Button 显式传 size，DOM 等价）。
  待 `../Toolbar` 落地后替换本地复刻结构。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-dom.mjs TableSelectionToolbar   # ✅
node_modules/.bin/vitest run packages/core/src/components/Table/TableSelectionToolbar.test.ts   # ✅
```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：0/16（15 条「尺寸不符」800×44 vs 800×52；1 条 n/a）。

**根因**：① Section 显式 padding 的级联 bug（共享，已由 w10-l5-layout 修）多出 8px；
② 本组件手写复刻了一份 Toolbar 布局 CSS，与 `Toolbar.vue` 的同名 `.astryx-toolbar` 规则在构建产物里
互相覆盖；③ two-lane lane 的 `gap` 缺失、end lane 的 `flex-grow` 与官方 `endOnly/twoLaneEnd` 语义不符。

**修法**：直接渲染 `<Toolbar>`（官方实现就是 `<Toolbar {...toolbarProps} endContent=…>`），
DOM 契约由 Toolbar 单一事实来源保证；`table-selection-toolbar.css` 清空为占位文件（保留 import 链）。
- 细节：官方 `endOnly` 的 `margin-inline-start:auto` 被后应用的 `edgeCompSlot.inset` 整体覆盖（StyleX 同属性后者胜出），实际不生效，Vue 侧同样不补。

**修复后**：15/16 ✅（1 条 `no-selection` 两侧均不渲染 DOM，➖ n/a）、最大差异率 0.000%；
`parity:dom` 16/16 ✅。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。