# Dropdown Menu Submenu

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Action / DropdownMenu · 官方源码 `DropdownMenu`（6109 行）

A single menu row that reveals a nested flyout of its own items. The row adopts DropdownMenuItem semantics (label / icon / description / isDisabled); its children become the flyout content. Opens inline-end with viewport auto-flip; Right/Enter/Space opens and focuses the first item, Left/Escape closes and returns focus to the trigger (Right/Left swap in RTL). On a phone (a coarse pointer, decided when the menu opened) the row drills in instead: its rows replace the menu's rows in the same box, led by a Back row named "Back to <parent>", and Back, Escape or ArrowLeft return to the row. Host attributes and DOM event handlers (aria-*, data-*, id) reach the trigger row, the element carrying role="menuitem" and aria-haspopup="menu"; a caller's handlers run after the row's own, except for the keys that open the flyout (the open arrow, Enter, Space) and a click on a disabled row. For data-driven menus, give a menu item a nested `items` array instead of using this component directly.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `ReactNode` | ✅ | `` | Primary label text for the trigger row. |
| `icon` | `ReactNode \| IconType` |  | `` | Icon to display before the label; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `description` | `ReactNode` |  | `` | Secondary description text displayed below the label. |
| `children` | `ReactNode` | ✅ | `` | The flyout menu items: the same components used at the top level (DropdownMenuItem, nested DropdownMenuSubMenu, selectable items). |
| `isDisabled` | `boolean` |  | `false` | A disabled submenu renders its trigger row but never opens the flyout. |
| `hasSpinner` | `boolean` |  | `false` | Show a spinner in place of the caret, e.g. while a lazy submenu's children are loading. |
| `menuWidth` | `number \| string` |  | `` | Minimum flyout width. The flyout may grow for its content, but it is capped to the available viewport space. Defaults to intrinsic sizing (min 160px). |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Called when the flyout opens or closes. |
| `presentation` | `'flyout' \| 'drill-in' \| 'adaptive'` |  | `'adaptive'` | How the sub-menu shows its rows. 'flyout' opens them beside the row; 'drill-in' replaces the menu's rows with them and a Back row, in the same box; 'adaptive' drills in when a finger opened the menu (a coarse pointer, decided when the menu opened) and flies out otherwise. |
| `delay` | `number` |  | `150` | How long a hovering pointer waits before the flyout opens, in milliseconds. Keyboard focus and touch never wait. |
| `hideDelay` | `number` |  | `200` | How long the flyout stays open after the pointer leaves, in milliseconds. |
| `header` | `ReactNode` |  | `` | Content above the sub-menu's rows and outside its menu, a field that filters them, say. It keeps its own keys and presses. With a header or footer the sub-menu's surface (the flyout, or the drilled-in view on a phone) is a modal dialog named by the row, beside the menu rather than inside it: the row says aria-haspopup="dialog", Tab and Shift+Tab move through the header, the rows and the footer and wrap, Escape returns to the row, and a pointer leaving the flyout closes it only once focus leaves too. A ContextMenu does not show it. |
| `footer` | `ReactNode` |  | `` | Content below the sub-menu's rows and outside its menu, a door to where the options are managed, say. Same rules as header. |
| `menuDataTestId` | `string` |  | `` | Test id for the sub-menu's own role="menu" element: the flyout, or the drilled-in list on a phone. The trigger row takes data-testid. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for the trigger row. Must be a stylex.create() value: not an inline style object like style={{}}. |
| `ref` | `React.Ref<HTMLElement>` |  | `` | Ref forwarded to the trigger row, the element carrying role="menuitem" and aria-haspopup="menu" ("dialog" with a header or footer). |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DropdownMenuSubMenu 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuSubMenu.tsx（1480 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue`
- 结论：DOM ✅（parity:dom 7 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuSubMenu.test.ts`）
- 覆盖：默认 / 图标 / 描述 / 禁用 / Spinner / header / footer
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 Indicator 复刻/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuSubMenu    # fixtures 全绿
```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：7/7 ❌「尺寸不符」800×32 vs 800×36。

**根因/修法**：与 DropdownMenuItem 同一根因（官方菜单行样式走 Item 的 `xstyle` 最后应用，
被 Item 的 density 规则反压）→ `DropdownMenuItem.vue` 用
`.astryx-item.astryx-dropdown-menu-item[data-size]` 复合选择器表达覆盖方向；SubMenu 组合同一套样式。

**修复后**：7/7 ✅、最大差异率 0.000%。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。