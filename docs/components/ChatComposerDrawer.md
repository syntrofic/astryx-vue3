# Chat Composer Drawer

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Collapsible drawer panel that sits above the chat input inside ChatComposer. Pass it to the composer's `drawer` slot to show attachments, context chips, or any supplementary content. When `count` is provided the drawer gains a collapse toggle: collapsed state shows the default Badge and label or caller-provided `collapsedSummary`, while expanded state shows all children.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Content to render inside the drawer: tokens, chips, previews, or any React elements. |
| `count` | `number` |  | `` | Total item count shown in the collapsed badge. When provided, the drawer gains a collapse/expand toggle. |
| `label` | `string` |  | `'Items'` | Label shown next to the count in the default collapsed summary and used to name the expand/collapse action. |
| `collapsedSummary` | `ReactNode` |  | `` | Visual content for the complete Collapsed summary anatomy part. When count enables collapse, this replaces the default neutral Badge and label while the component retains disclosure behavior and accessible naming. |
| `isCollapsed` | `boolean` |  | `` | Controlled collapsed state. Use with `onCollapsedChange` for external control. |
| `defaultIsCollapsed` | `boolean` |  | `false` | Initial collapsed state for uncontrolled usage. |
| `onCollapsedChange` | `(isCollapsed: boolean) => void` |  | `` | Callback fired when the user toggles the drawer. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。