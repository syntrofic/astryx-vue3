# Grid Span

> 状态：**todo** · Tier 1 · 布局与文本 · 官方分类：Layout / Layout · 官方源码 `Grid`（610 行）

Grid item that spans multiple columns or rows.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `columns` | `number \| 'full'` |  | `` | Columns to span; use `'full'` to span all explicit columns. |
| `rows` | `number` |  | `` | Rows to span. |
| `children` | `ReactNode` |  | `` | Content. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles applied to the span wrapper. Must be a stylex.create() value: not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name applied to the span wrapper. |
| `style` | `React.CSSProperties` |  | `` | Inline styles applied to the span wrapper. When `columns` or `rows` is set, its `grid-column` or `grid-row` replaces the same property in `style`. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the span wrapper. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。