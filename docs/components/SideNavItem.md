# Side Nav Item

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `SideNav`（3969 行）

Navigation item with icon, selected state, optional end content, and nesting support via children.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Item label. |
| `as` | `LinkComponentType` |  | `` | Custom link component. |
| `icon` | `ReactNode \| IconType` |  | `` | Icon displayed in the outline (unselected) variant; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `selectedIcon` | `ReactNode \| IconType` |  | `` | Icon displayed when the item is selected (filled variant); pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `isSelected` | `boolean` |  | `false` | Marks this item as the current page. |
| `isDisabled` | `boolean` |  | `false` | Disabled state. |
| `href` | `string` |  | `` | Navigation URL. |
| `onClick` | `(e: MouseEvent) => void` |  | `` | Click handler. |
| `endContent` | `ReactNode` |  | `` | Passive right-side content only (badges, counts). Interactive controls go in actions. |
| `actions` | `ReactNode` |  | `` | Row-level secondary controls (icon buttons, menus) rendered as siblings of the primary element at the trailing edge of the row: after the expand/collapse toggle, before any nested children in DOM and focus order. Each control owns its accessible name and behavior. Controls inherit the row control size through SizeContext, so an unsized icon button matches the built-in expand/collapse toggle; an explicit size still wins. Hidden while the SideNav rail is collapsed. Use endContent for passive content (badges, counts); use actions for anything interactive. |
| `children` | `ReactNode` |  | `` | Sub-items for nesting. Nested items span the full width of the nav list, like top-level items; their content is indented one step per nesting level. |
| `collapsible` | `boolean \| { defaultIsCollapsed?: boolean, isCollapsed?: boolean, onCollapsedChange?: (isCollapsed: boolean) => void }` |  | `false` | Enables collapse behavior for items with children. Pass true for uncontrolled (starts expanded), or an object for controlled mode. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size variant for the nav item row. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。