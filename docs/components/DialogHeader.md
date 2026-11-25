# Dialog Header

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Overlay / Dialog · 官方源码 `Dialog`（1591 行）

Header for dialogs with a title, optional subtitle, close button, and start/end content slots.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `ReactNode` |  | `` | Dialog title, rendered inside the focusable h2 (receives focus on open; its text content labels the dialog via aria-labelledby unless the Dialog has an explicit aria-label/aria-labelledby). Keep it inline, non-interactive, and non-empty. |
| `subtitle` | `ReactNode` |  | `` | Subtitle below the title. Accepts inline content such as a Link; avoid block elements. |
| `onOpenChange` | `(isOpen: boolean) => unknown` |  | `` | Close button callback (no button if omitted). |
| `startContent` | `ReactNode` |  | `` | Content before the title (e.g., a back button). |
| `endContent` | `ReactNode` |  | `` | Content after the title, before close button. |
| `endContentEdgeCompensation` | `'inline' \| 'block' \| 'all'` |  | `` | Selects compensation axes for the end-content slot. Omit to preserve automatic close-action compensation. |
| `hasDivider` | `boolean` |  | `true` | Adds border at the bottom edge. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DialogHeader 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Dialog/DialogHeader.tsx`（322 行）+ `src/Layout/LayoutHeader.tsx`（内部复用）+ `DialogHeader.doc.mjs`
- Vue 实现：`packages/core/src/components/Dialog/DialogHeader.vue`（类型在 `Dialog.types.ts`，fixtures/test 同目录）
- 结论：**DOM ✅ / 样式 ✅（随 Dialog 目录整体 L3 校验）/ 行为 ✅**（close 按钮 DOM 由单测覆盖）
- 覆盖：fixtures 11 条：title / title+subtitle / start content / end content / 双槽 / divider / endContentEdgeCompensation(inline·block·all) / aria-label / className

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs DialogHeader`：**fixtures ✅ 11 / ❌ 0**
- L3（`parity-css.mjs Dialog`）把本文件样式与 Dialog 合并比较：`titleWrapper` / `titleFocusable` / `actions` / `startSlot` / `endSlot` / `container` / `endBlockEdgeCompensation` / `endInlineEdgeCompensation` 全部 ✅（keys 20 · ✅ 18 · ⚠️ 2 · ❌ 0；⚠️ 为 Dialog 动态尺寸/定位，与本组件无关）
- `node_modules/.bin/vitest run packages/core/src/components/Dialog`：DialogHeader 9/9 ✅

## DOM 对照

- 官方内部用 `Layout/LayoutHeader`（Layout 组件族尚未移植）：Vue 版在本组件内复刻其 SSR 结构
  `.astryx-layout-header` > 内部包裹（`flex-shrink`/padding 等 LayoutHeader 声明）> `.astryx-dialog-header`。
  `data-divider` 仅在 `hasDivider` 时输出；`data-container="dialog"` 由 Dialog 注入的
  LayoutContainerContext 提供（独立使用时不出该属性，与官方一致）。
- 标题：`<h2 class="astryx-heading" data-level="2" data-color="primary" tabindex="-1"
  data-autofocus="dialog-title">`。`data-autofocus` 在 inline 预览（DialogContext.isInline）下省略。
- subtitle：`Text type="body" size="sm" color="secondary"` → `<span data-type data-size data-color>`。
- close：仅当 `onOpenChange` 函数存在时渲染；`Button variant="ghost" is-icon-only label="Close"`
  + `Icon icon="close" color="inherit" size="sm"`，`data-astryx-edge-comp` 与官方 ghost 规则一致。
- `hasDivider` / `endContentEdgeCompensation` 的 class 与值逐条对齐官方 StyleX 声明。

## 已登记偏差

1. close 按钮的 Tooltip `<template>` 标记：依赖未移植的 Tooltip 子系统（Button 已登记），
   仅缺少该 marker；`aria-label="Close"` 等 a11y 属性一致。
2. i18n：close 文案已接线共享 translator（`@astryx.dialog.close`，`generated-english/Dialog/DialogHeader`）。
3. `LayoutHeader` 的 `padding` / `height` / `role` / `label` 等 props 未暴露（官方 DialogHeaderProps
   未暴露这些；通过 `...rest` 的 `aria-*`/`data-*` 透传仍与原 DOM 一致）。
4. 官方 `ref` 转发到 LayoutHeader 根 div：Vue 版 `defineExpose` 未暴露（fixtures/单测不依赖）。

## 未覆盖

- 官方 `endContentEdgeCompensation` 与 `Layout` 的 `defaultHasDividers` 上下文组合（Layout 未移植）。
- `title`/`subtitle`/`startContent`/`endContent` 的 ReactNode 富内容在 fixtures 里用字符串
  （element schema 只支持默认插槽）；富内容由单测的 slots 用例覆盖。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。