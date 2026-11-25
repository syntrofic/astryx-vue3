# Drawer Header

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Overlay / Drawer · 官方源码 `Drawer`（1273 行）

Header for drawers with a title, optional subtitle, close button, and start/end content slots. Same API as DialogHeader.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `ReactNode` | ✅ | `` | Drawer title, rendered as an h2. Keep it inline and non-interactive. It does not name the drawer; pass Drawer a label. |
| `subtitle` | `ReactNode` |  | `` | Subtitle below the title. Accepts inline content such as a Link; avoid block elements. |
| `onOpenChange` | `(isOpen: boolean) => unknown` |  | `` | Close button callback, called with false (no button if omitted). Pass the Drawer's own onOpenChange. |
| `startContent` | `ReactNode` |  | `` | Content before the title (e.g., a back button). |
| `endContent` | `ReactNode` |  | `` | Content after the title, before the close button. |
| `endContentEdgeCompensation` | `'inline' \| 'block' \| 'all'` |  | `` | Selects compensation axes for the end-content slot. Omit to preserve automatic close-action compensation. |
| `hasDivider` | `boolean` |  | `` | Adds a border at the bottom edge. Defaults to the parent Layout's defaultHasDividers. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DrawerHeader 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Drawer/DrawerHeader.tsx`（266 行）+ `src/Layout/LayoutHeader.tsx`（内部复用）+ `DrawerHeader.doc.mjs`
- Vue 实现：`packages/core/src/components/Drawer/DrawerHeader.vue`（类型在 `Drawer.types.ts`，fixtures/test 同目录）
- 结论：**DOM ✅ / 样式 ✅（随 Drawer 目录整体 L3 校验）/ 行为 ✅**
- 覆盖：fixtures 8 条：title / title+subtitle / startContent / endContent / divider / endContentEdgeCompensation(inline·all) / className

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs DrawerHeader`：**fixtures ✅ 8 / ❌ 0**
- L3（`parity-css.mjs Drawer`）把本文件样式并入 Drawer 比较：`container` / `titleWrapper` / `actions` /
  `startSlot` / `endSlot` / `endBlockEdgeCompensation` / `endInlineEdgeCompensation` 全部 ✅
- `node_modules/.bin/vitest run packages/core/src/components/Drawer`：DrawerHeader 8/8 ✅

## 与 DialogHeader 的官方差异（已对齐）

- **不移动焦点**：标题不聚焦、无 `data-autofocus`、无 `tabindex=-1`。
- **不命名 Drawer**：Drawer 的必填 `label` 命名；因此本组件不接 DialogContext、不写 aria-labelledby。
- 其余结构相同：`LayoutHeader` 外壳（`.astryx-layout-header`，`data-divider`）+ `.astryx-drawer-header`
  行（title block / subtitle Text / start-end 槽 / close 图标按钮）。

## 已登记偏差

1. close 按钮的 Tooltip `<template>` 标记缺失（Tooltip/Layer 已移植（本组件接线状态见对应条目）；`aria-label="Close"` 一致）。
2. i18n close 文案已接线共享 translator（`@astryx.dialog.close`，`generated-english/Drawer/DrawerHeader`）。
3. `LayoutHeader` 的 `padding`/`height` 等官方 LayoutHeaderProps 未透出（官方 DrawerHeaderProps 也未暴露）。
4. 内部 LayoutHeader 的 `data-container` 上下文：Drawer 不提供 LayoutContainerContext（与官方一致，
   独立使用时无该属性；Drawer 内由 Layout 提供时本组件无法感知——Layout 尚未移植）。

## 未覆盖

- 富内容 title/subtitle/start/end 的 fixtures（harness 只支持默认插槽），由单测 slots 覆盖。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。