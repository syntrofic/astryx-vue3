# Side Nav Section

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `SideNav`（3969 行）

Section grouping with an optional title, subtitle, and end content.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | ✅ | `` | Section title. |
| `subtitle` | `string` |  | `` | Section subtitle. |
| `children` | `ReactNode` |  | `` | Section items. |
| `endContent` | `ReactNode` |  | `` | Right-side content in the section header. |
| `isHeaderHidden` | `boolean` |  | `false` | Visually hides the section header while keeping it accessible to screen readers. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。