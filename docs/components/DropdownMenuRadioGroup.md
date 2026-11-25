# Dropdown Menu Radio Group

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Action / DropdownMenu · 官方源码 `DropdownMenu`（6109 行）

A controlled, named single-select group of DropdownMenuRadioItem children (role="group" of menuitemradio). Owns value propagation, close policy, root composition, and the menu inter-item gap; the parent DropdownMenu owns keyboard navigation.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string \| undefined` | ✅ | `` | The currently selected value in the group. Pass undefined when nothing is selected yet. |
| `onChange` | `(value: string) => void` | ✅ | `` | Callback fired when the selected value changes. |
| `label` | `string` | ✅ | `` | Accessible name for the group, applied as aria-label so screen readers announce the radios as a named set, e.g. "Sort by". Required even when aria-labelledby (via base props) points to visible text; that visible reference becomes the computed name while label remains the fallback. |
| `hasCloseOnSelect` | `boolean` |  | `true` | Whether selecting a value closes the menu. Radio items default to closing on selection (a single-choice commit). |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the role="group" root. |
| `children` | `ReactNode` | ✅ | `` | The DropdownMenuRadioItems that make up the group. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DropdownMenuRadioGroup 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuRadioGroup.tsx（124 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuRadioGroup.vue`
- 结论：DOM ✅（parity:dom 3 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuRadioGroup.test.ts`）
- 覆盖：有值 / 无选中值 / 调用方 aria-labelledby；子行无法用 fixture 元素 schema 构造
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 Indicator 复刻/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuRadioGroup.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuRadioGroup    # fixtures 全绿
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。