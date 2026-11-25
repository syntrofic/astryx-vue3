# Tab Menu

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Navigation / Tabs · 官方源码 `TabList`（1861 行）

Overflow menu trigger that opens a dropdown of additional tab options, showing the selected option's label as the trigger text. Host attributes and DOM event handlers (id, aria-*, data-*, drag and drop) reach the trigger button, not the popup or its options. The button keeps its role, tab stop, and menu disclosure attributes.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label for the trigger button (shown when no option is selected) and the dropdown heading divider. |
| `options` | `TabMenuOption[]` | ✅ | `` | Array of menu options rendered in the dropdown. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TabMenu 一致性报告

- 官方来源：`src/TabList/TabMenu.tsx`（487 行）+ `TabMenu.doc.mjs`
- Vue 实现：`packages/core/src/components/TabList/TabMenu.vue`
- 结论：关闭态 DOM ✅ / 样式 ✅ / 行为 ⚠️（下拉展开未移植）；**parity:dom n/a**
- n/a 原因：官方 TabMenu 在 `TabList` 外调用 `useTabListContext()` 会抛错。
- 替代验证：组合 SSR 对照（trigger 属性 aria-haspopup/aria-expanded/aria-controls/tabindex、
  选中 option 的 trigger 文本与 indicator、Popover `<template>` 哨兵）与官方一致；
  `TabList.test.ts` 覆盖触发器的关闭态语义。
- 未覆盖/后续：下拉菜单本体（Popover 展开 + role=menu 容器 + menuitemradio 选项 + roving tabindex +
  useMenuPress/useMenuOverflow + Escape/焦点归还）未移植；展开态样式（dropdown/menuItem/menuHeading 等）
  已按官方转写但不可达。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。