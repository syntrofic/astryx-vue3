# Dropdown Menu Divider

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Action / DropdownMenu · 官方源码 `DropdownMenu`（6109 行）

A horizontal rule separating groups of rows in a compound menu. Renders role="separator", so it is never a stop in the arrow-key order. The data-driven equivalent is the `{type: "divider"}` entry in `items`; both modes render this component, so they look and theme identically. Host attributes and DOM handlers (id, data-*, aria-*) reach the separator; its role and orientation stay component-owned.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles applied after the menu spacing. Must be a stylex.create() value: not an inline style object like style={{}}. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DropdownMenuDivider 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuDivider.tsx（85 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuDivider.vue`
- 结论：DOM ✅（parity:dom 2 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuDivider.test.ts`）
- 覆盖：默认分隔线（委托 Divider + 主题类）/ 调用方 className
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 Indicator 复刻/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuDivider.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuDivider    # fixtures 全绿
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。