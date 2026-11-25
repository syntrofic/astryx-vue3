# Dropdown Menu Group

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Action / DropdownMenu · 官方源码 `DropdownMenu`（6109 行）

A group of rows in a compound menu. A visible title names role="group" through aria-labelledby; an omitted title leaves the group unnamed. The heading is not a menuitem, so arrow keys and typeahead skip it. Keep title content non-interactive and place controls in DropdownMenu header or footer. The data-driven equivalent is the `{type: "section", title, items}` entry in `items`; both forms share the heading treatment and theme target. Host attributes and DOM handlers (id, data-*, aria-*) reach the group element; its role, and its name while it has a title, stay component-owned.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `ReactNode` |  | `` | Non-interactive heading content shown above the rows and used as the group's accessible name. Omit for an unnamed group; place controls in DropdownMenu header or footer. |
| `children` | `ReactNode` |  | `` | The grouped rows: DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuRadioGroup, or DropdownMenuSubMenu. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles applied to the role="group" wrapper. Must be a stylex.create() value, not an inline style object. |
| `className` | `string` |  | `` | CSS class name applied to the role="group" wrapper. |
| `style` | `React.CSSProperties` |  | `` | Inline styles applied to the role="group" wrapper. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the role="group" wrapper. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DropdownMenuGroup 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuGroup.tsx（126 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuGroup.vue`
- 结论：DOM ✅（parity:dom 3 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuGroup.test.ts`）
- 覆盖：有标题（role=group + aria-labelledby=heading id）/ 无标题 / 调用方 aria-labelledby
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 Indicator 复刻/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuGroup.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuGroup    # fixtures 全绿
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。