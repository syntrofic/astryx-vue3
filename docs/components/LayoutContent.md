# Layout Content

> 状态：**todo** · Tier 1 · 布局与文本 · 官方分类：Layout / Layout · 官方源码 `Layout`（3303 行）

Scrollable main content area.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | Content. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Internal padding using the spacing scale. Overrides the default padding from the layout container. |
| `isScrollable` | `boolean` |  | `true` | Enable scrollable overflow. With arithmetic contentWidth values, the scrollport spans through every open side while context-aware insets keep children aligned. |
| `label` | `string` |  | `` | Accessible label for the landmark element. While the region scrolls, it also names the scrolling region, which otherwise takes a translated "Content". |
| `role` | `AriaRole` |  | `` | ARIA landmark role. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the content region element. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。