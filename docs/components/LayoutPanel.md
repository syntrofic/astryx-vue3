# Layout Panel

> 状态：**todo** · Tier 1 · 布局与文本 · 官方分类：Layout / Layout · 官方源码 `Layout`（3303 行）

Sidebar for navigation, settings, or inspector panels.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | Panel content. |
| `hasDivider` | `boolean` |  | `false` | Line on the edge that faces the content: the inline end in the start slot, the inline start in the end slot. Without it and without padding, the panel and the content share one gap. The Layout's defaultHasDividers does not apply. Beside a ResizeHandle that draws its own line, leave it false. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Internal padding on every edge, using the spacing scale. Replaces the automatic inset and the gap shared with the content. 0 is full bleed. |
| `isScrollable` | `boolean` |  | `true` | Enable scrollable overflow. |
| `label` | `string` |  | `` | Accessible label for the landmark element. While the region scrolls, it also names the scrolling region, which otherwise takes a translated "Content". |
| `role` | `AriaRole` |  | `` | ARIA landmark role. |
| `width` | `number \| string` |  | `` | Width of the panel. Numbers are treated as pixels, strings are used as-is. Ignored when resizable is provided; the hook controls width. Beside a ResizeHandle given a useResizable region's props, a panel at width={region.size} is inert while the region is collapsed, and focus inside it moves to the handle as it collapses. |
| `resizable` | `ResizableRegion \| ResizableProps` |  | `` | The output of useResizable(), or its props. When provided, the hook drives the panel width and a ResizeHandle should be placed adjacent to the panel. Carries the region's axis ('horizontal' \| 'vertical'), which must match the adjacent ResizeHandle's direction. With the hook's own value, the panel slides closed and open from the edge facing its ResizeHandle; a hand-built object does not slide. Either way, focus inside the panel moves to its ResizeHandle as it collapses, and the panel is inert while collapsed. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the panel element. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。