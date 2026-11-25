# Metadata List Item

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Table & List / MetadataList · 官方源码 `MetadataList`（614 行）

A single labeled metadata value within a MetadataList.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Content value for this metadata item. |
| `label` | `string` | ✅ | `` | Label text for this metadata item. |
| `icon` | `ReactNode` |  | `` | Icon rendered before the label text. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for the item element: the label `dt` side by side, or the wrapper that holds the label and value when stacked. Must be a stylex.create() value. |
| `className` | `string` |  | `` | CSS class name for the item element (the label `dt` side by side, or the stacked wrapper). Prefer xstyle for styling; className is provided for integration with non-StyleX systems. |
| `style` | `CSSProperties` |  | `` | Inline styles for the item element (the label `dt` side by side, or the stacked wrapper). Prefer xstyle for styling; inline styles bypass StyleX optimization. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the item element: the label `dt` side by side, or the stacked wrapper. |
| `data-testid` | `string` |  | `` | Test selector. Side by side, the label gets `<id>-label` and the value gets `<id>-value`; stacked, the wrapper gets `<id>`. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# MetadataListItem 一致性报告

- 官方来源：`packages/core/src/MetadataList/MetadataListItem.tsx`（227 行）+ `MetadataListItem.doc.mjs`
- Vue 实现：`packages/core/src/components/MetadataList/MetadataListItem.vue`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`MetadataListItem.fixtures.ts` 6 条（独立渲染、无父级上下文 → 官方默认 label position `start`）：
  默认 / label + 文本 / 长值 / data-testid / 调用方 id + aria / 调用方 className。
  上下文布局（stacked / horizontal）由 `MetadataList.test.ts` 覆盖。
- 验收命令与结果（本轮）：
  - `node scripts/parity/parity-dom.mjs MetadataList MetadataListItem` → fixtures 26/26 ✅（含本站 6 条）
  - `node scripts/parity/parity-css.mjs MetadataList` → MetadataListItem 的 6 个 style key（label / value /
    stackedWrapper / stackedLabel / stackedValue / iconWrapper）全部 ✅（keys 16 · ⚠️ 1 为 MetadataList 的 ADR-4 已批准项）
  - `node_modules/.bin/vitest run packages/core/src/components/MetadataList/` → 17/17 ✅

## DOM 一致性

inline（默认，side-by-side）：

```html
<dt class="astryx-metadata-list-item astryx-metadata-list-item__label" data-testid="m-label">Name</dt>
<dd data-testid="m-value" class="astryx-metadata-list-item__value">Ada</dd>
```

stacked（父级 `label.position='top'` 或 `orientation='horizontal'`）：

```html
<div class="astryx-metadata-list-item astryx-metadata-list-item__stacked-wrapper" data-testid="m">
  <dt class="astryx-metadata-list-item__stacked-label">Name</dt>
  <dd class="astryx-metadata-list-item__stacked-value">Ada</dd>
</div>
```

- 官方 inline 分支返回 Fragment（dt/dd 是父级 grid 的直接子元素）→ Vue 多根模板同为两个兄弟节点 ✅
- `data-testid` 派生规则逐项照抄（`-label` / `-value` 后缀；stacked 用原值）✅
- `icon` 渲染在标签文字之前的 `span` 内；`isRenderable` 语义一致 ✅
- `ref` 落点与官方一致（inline → `dt`，stacked → 包裹 `div`），Vue 通过 `defineExpose({el})` 暴露 ✅
- 调用方 attrs（id / aria-* / data-* / 事件）与官方一样只落到 dt（inline）或包裹 div（stacked），
  `<dd>` 不接受调用方属性 ✅

## 样式映射

| 官方 | 选择器 | 声明 |
| --- | --- | --- |
| `styles.label` | `.astryx-metadata-list-item__label` | 11 条（secondary 色 / body 字阶 / medium 字重 / flex + gap / min-height:24px / word-break） |
| `styles.value` | `.astryx-metadata-list-item__value` | 7 条（primary 色 / body 字阶 / min-height:24px / overflow-wrap） |
| `styles.stackedWrapper` | `.astryx-metadata-list-item__stacked-wrapper` | flex column + `gap: var(--spacing-0-5)` + `min-width:0` |
| `styles.stackedLabel` | `.astryx-metadata-list-item__stacked-label` | 10 条（无 min-height） |
| `styles.stackedValue` | `.astryx-metadata-list-item__stacked-value` | 6 条（无 min-height） |
| `styles.iconWrapper` | `.astryx-metadata-list-item__icon` | inline-flex + `flex-shrink:0` + secondary 色 |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `children` / `icon` 的 ReactNode → 默认插槽 / `icon` prop + `#icon` 插槽 | Vue 惯用法（ADR-5） | 文本渲染一致；组件/VNode 经 `NodeContent` 桥接 |
| `className` / `style` / `data-testid` 等走 attrs 手工合并（`inheritAttrs:false`） | 多根组件无法自动透传（ADR-5） | 合并顺序与官方 `mergeProps(theme, xstyle, className, style)` 一致 |
| `xstyle` 接受普通 CSS 对象 | ADR-5 | 语义等价 |

## 未覆盖 / 后续

- 上下文相关布局（stacked）无法进入 parity fixtures（fixtures 的元素 schema 不能渲染 Vue 组件），
  由单测覆盖。
- `icon` 传 VNode / 组件的 SSR 形态由 `NodeContent` 实现，未进入 parity fixtures（不可 JSON 序列化）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。