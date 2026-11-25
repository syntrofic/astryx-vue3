# Dropdown Menu Radio Item

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Action / DropdownMenu · 官方源码 `DropdownMenu`（6109 行）

A single option in a DropdownMenuRadioGroup (role="menuitemradio"). Must be used inside a DropdownMenuRadioGroup.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | ✅ | `` | The value this item represents within its group. The group's value matches against this to determine the checked state. |
| `label` | `ReactNode` | ✅ | `` | Primary label text identifying the option. |
| `description` | `ReactNode` |  | `` | Secondary description text displayed below the label. |
| `icon` | `ReactNode \| IconType` |  | `` | Icon to display before the label; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `isDisabled` | `boolean` |  | `false` | Whether this individual radio item is disabled. A disabled item stays in the accessibility tree as disabled (aria-disabled), and the arrow keys and typeahead reach it so keyboard users find it. The pointer highlight skips it, and selection is blocked. |
| `endContent` | `ReactNode` |  | `` | Content to render after the label and description, such as a badge or metadata. |
| `ref` | `React.Ref<HTMLElement>` |  | `` | Ref forwarded to the row root, the element carrying role="menuitemradio". Register the row with an element-keyed observer or overlay. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DropdownMenuRadioItem 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuRadioItem.tsx（242 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuRadioItem.vue`
- 结论：DOM ✅（parity:dom 0 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuRadioItem.test.ts`）
- 覆盖：**L2 不适用**：官方组件在无 DropdownMenuRadioGroup 上下文时抛错，无法单独渲染；由 `DropdownMenuRadioItem.test.ts` 覆盖组内行为
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 已改为复用 components/Indicator（Wave 8）/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - RadioItem 无独立 fixtures（官方在组外抛错），行为由组内单测覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuRadioItem.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuRadioItem    # n/a（官方组件组外抛错，L2 不适用）
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。