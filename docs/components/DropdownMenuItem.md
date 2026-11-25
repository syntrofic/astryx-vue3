# Dropdown Menu Item

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Action / DropdownMenu · 官方源码 `DropdownMenu`（6109 行）

One action or destination row in the pointer presentation of DropdownMenu. The parent menu owns keyboard navigation; the row owns activation, disabled state, destination behavior, content layout, and its theme target. Supported host attributes, DOM handlers, className, style, xstyle, and ref reach or compose on the role="menuitem" root.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `icon` | `ReactNode \| IconType` |  | `` | Icon to display before the label; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `label` | `ReactNode` | ✅ | `` | Primary label text. |
| `description` | `ReactNode` |  | `` | Secondary description text displayed below the label. |
| `onClick` | `(event: MouseEvent) => void` |  | `` | Callback when the item is selected. A keyboard activation arrives as a synthesized click carrying the key's modifiers. On a row with `href` it runs before the browser navigates and is skipped for a modified click (⌘, Ctrl, Shift, Alt, middle button), which is left to the browser. |
| `href` | `string` |  | `` | Address the row navigates to. The row then renders as a real anchor with role="menuitem" (through LinkProvider), so a modified click or a middle click keeps the browser's meaning — a new tab — instead of running onClick. |
| `target` | `'_blank' \| '_self'` |  | `` | Link target. Only used with href. |
| `rel` | `string` |  | `` | Link relationship. noopener noreferrer is added for target="_blank". Only used with href. |
| `isDisabled` | `boolean` |  | `false` | Whether the row is unavailable. Disabled rows expose aria-disabled, remove link destinations, and suppress activation. |
| `endContent` | `ReactNode` |  | `` | Non-interactive content rendered after the label and description. |
| `hasCloseOnSelect` | `boolean` |  | `true` | Whether activating the item closes the menu. Set false for an action that reports its result on the item itself. |
| `variant` | `'default' \| 'destructive'` |  | `'default'` | Visual variant. 'destructive' renders the label, description, and icon in the error color for dangerous actions (e.g. Delete). |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |
| `ref` | `React.Ref<HTMLElement>` |  | `` | Ref forwarded to the row root, the element carrying role="menuitem". Register the row with an element-keyed observer or overlay. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DropdownMenuItem 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuItem.tsx（335 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuItem.vue`
- 结论：DOM ✅（parity:dom 10 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuItem.test.ts`）
- 覆盖：row role=menuitem / 描述 id / destructive data-variant / 禁用 aria-disabled+data-disabled / 链接行 href+rel noopener+draggable=false / className
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 Indicator 复刻/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuItem.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuItem    # fixtures 全绿
```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：12/12 ❌「尺寸不符」800×32 vs 800×36（padding-block 6px vs 8px）。

**根因**：官方把菜单行样式放在 `Item` 的 `xstyle` 里**最后应用**（StyleX 同属性后者胜出 →
`itemSizeStyles[md].paddingBlock = spacing-1-5` 覆盖 Item 的 density balanced = 8px）。Vue 侧
`.astryx-dropdown-menu-item`(0,1,0) 被 `Item.vue` 的 `.astryx-item[data-density='balanced']`(0,2,0)
反压 → 用了 Item 的 8px。

**修法**：`DropdownMenuItem.vue` 的选择器提为复合形式
`.astryx-item.astryx-dropdown-menu-item[data-size=…]`(0,3,0) 显式表达「菜单样式覆盖 Item 基座」
（已写入 docs/02 §15 的约定；DropdownMenuSubMenu 同文件族同样受益）。

**修复后**：12/12 ✅、最大差异率 0.000%。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。