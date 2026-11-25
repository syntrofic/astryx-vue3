# Layout Footer

> 状态：**todo** · Tier 1 · 布局与文本 · 官方分类：Layout / Layout · 官方源码 `Layout`（3303 行）

Bottom bar for action bars, pagination, and status bars.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | Footer content. |
| `hasDivider` | `boolean` |  | `false` | Border at top edge. When unset, the parent Layout's defaultHasDividers decides. |
| `height` | `SizeValue` |  | `` | Footer height. Numbers are treated as pixels, strings are used as-is. |
| `label` | `string` |  | `` | Accessible label for the landmark element. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Internal padding on every edge, using the spacing scale. Replaces the inset from the layout; 0 is full bleed. |
| `role` | `AriaRole` |  | `` | ARIA landmark role. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the footer element. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。