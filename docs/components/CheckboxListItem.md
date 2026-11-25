# Checkbox List Item

> 状态：**todo** · Tier 3 · 表单 · 官方分类：Form Controls / Checkbox · 官方源码 `CheckboxList`（942 行）

Individual checkbox item with label, description, and end content slot. Works in collection mode (inside a CheckboxList with a value array) or standalone mode (inside List, or inside a CheckboxList without value, such as a select-all item). On a touch screen (a coarse primary pointer), a toggleable row is one press target: a touch on the label, the description or the box itself shows the pressed state on the row and its checkbox together. Where the primary pointer is fine, the box keeps its own press.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `ReactNode` | ✅ | `` | Primary text label for the item. Rich labels may contain links or buttons, which keep their own behavior without toggling the item. A ReactNode label names the checkbox from its visible text; pass aria-label only when that text is absent, or include all visible label words in the override. |
| `aria-label` | `string` |  | `` | Plain-text accessible name for the checkbox, replacing the one derived from label. Applied to the checkbox control. Use it when a rich label has no visible text; otherwise the value must retain every visible label word. |
| `value` | `string` |  | `` | Identity key. Required when the parent CheckboxList has a value array; the item throws without it there. |
| `description` | `ReactNode` |  | `` | Secondary content below the label: a string shows on one line and the row cuts long text with an ellipsis, so for full text pass a node, for example description={<Text type="supporting">…</Text>}. String or ReactNode. The description is the checkbox's accessible description through aria-describedby, so assistive technology can tell it is the explanation for that choice. |
| `endContent` | `ReactNode` |  | `` | Content rendered after the label area. |
| `align` | `'center' \| 'start' \| 'first-line'` |  | `'center'` | Vertical alignment of the start and end content against the label, passed through to Item unchanged. `first-line` keeps a small mark (a checkbox) level with the first line of a wrapped label. See Item.align. |
| `isDisabled` | `boolean` |  | `false` | Whether this individual item is disabled. |
| `isLoading` | `boolean` |  | `false` | Whether this item is loading. Shows a spinner inside the checkbox and blocks interaction on this item. In collection mode, the toggled item also shows this automatically while the parent changeAction is pending. |
| `isChecked` | `boolean \| 'indeterminate'` |  | `` | Direct checked state in standalone mode: inside List, or inside a CheckboxList without value (for example, a select-all item). Ignored when the parent CheckboxList has a value array. |
| `onCheck` | `(checked: boolean) => void` |  | `` | Direct check handler in standalone mode: inside List, or inside a CheckboxList without value. Ignored when the parent CheckboxList has a value array; that list's onChange receives the change. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# CheckboxListItem 一致性报告

- 官方来源：`packages/core/src/CheckboxList/CheckboxListItem.tsx`（411 行）+ `CheckboxListItem.doc.mjs`
- Vue 实现：`packages/core/src/components/CheckboxList/CheckboxListItem.vue`（`index.ts` 公开导出）
- 结论：**DOM ✅（standalone fixtures 8/8 + 组内 collection/disabled/readOnly/富标签等
  上下文的官方 SSR 对比 5/5）/ 样式 ✅（`selected` ✅）/ 行为 ✅**
- 覆盖：fixtures 8 条（standalone 模式）：default、checked、indeterminate、description、
  endContent、isDisabled、isDisabled+checked、align=first-line；组内行（fixtures 无法渲染组件）
  另用独立 SSR 对比覆盖（见下）
- 验收命令与结果：
  - `node scripts/parity/parity-dom.mjs CheckboxListItem` → **fixtures 8/8 ✅**
  - `node scripts/parity/parity-dom.mjs CheckboxList CheckboxListItem` → **15/15 + 8/8 ✅**
  - `node scripts/parity/parity-css.mjs CheckboxList` → 目录声明 `selected` ✅（0 多余属性）
  - `node_modules/.bin/vitest run packages/core/src/components/CheckboxList` → **21 passed**

## 改造：行布局改为组合 `Item`（技术债清理）

官方 `CheckboxListItem` 组合链是 `ListItem` → `Item`。`ListItem` 尚未移植（List/Item 已移植，List 行上下文未提供），本组件直接组合 **`Item`**（`as="li" class="astryx-list-item"`），不再
内联复刻行的 DOM / `rootClass` / `rootAttrs` / `rootStyle` / 行点击处理：

- 行布局（flex、密度 padding、start/content/end 槽、标签/描述截断、hover/press、
  焦点环）全部来自 `Item`；本目录只保留官方的 `selected` 底色声明。
- 行点击委托改成 Item 的委托模式（`interactiveEl`）：checkbox 仍是行内唯一 tab stop，
  非交互区域点击由 Item 代理到 checkbox；consumer `onClick` 随控件触发一次。
- 行描述 id：Item 渲染描述元素并发布 id，复选框（Item 插槽内的子组件）用
  `useItemDescription()` 读取它拼 `aria-describedby`（官方 `DescribedCheckboxInput`
  的 `ItemDescriptionContext` 语义）。

### `interactiveEl` 的 Vue 映射

官方 `interactiveRef` 是**稳定 RefObject**（对象在首渲染前就存在，元素挂载后才可用），
所以官方 SSR 首渲染即进入委托模式（`data-pressable-container` / `data-astryx-pressable`）。
Vue `Item` 的 `interactiveEl` 只接受元素本身（`HTMLElement | null`）。为了让 SSR/首渲染
与官方一致、且交互在挂载后立即可用，本组件传入一个稳定的「活元素句柄」（Proxy，按需
解析到挂载后的 `<input>`）。这是 Vue ↔ React 的 API 形态差异，不是视觉/行为偏差。

## DOM 契约（standalone，与官方 SSR 逐字符对齐）

```html
<!-- standalone（无 handler → 非委托行） -->
<li class="astryx-item … astryx-list-item" data-density="balanced" data-align="center"
    data-selected="selected" data-disabled="disabled">
  <span class="astryx-item__start">…<div class="astryx-checkbox-input" data-size="md">…</div></span>
  <span class="astryx-item__content">
    <span class="astryx-item__label astryx-item__label--truncate">Email</span>  <!-- 可见标签 -->
    <span id="desc-id" class="astryx-item__description …">Daily digest</span> <!-- 可选描述 -->
  </span>
  <span class="astryx-item__end">NEW</span>                                   <!-- 可选 endContent -->
</li>

<!-- 组内可交互行（委托模式）：内容结构相同，行根多委托标记且无 button/anchor -->
<li class="astryx-item … astryx-list-item" data-density="balanced" data-align="center"
    data-pressable-container="true" data-astryx-pressable> … </li>
```

- 行根：`astryx-item astryx-list-item`，`data-density`（List 上下文密度，standalone 为
  balanced）、`data-align`、`data-selected="selected"`（checked 且可用时）、`data-disabled`
  （禁用）、`aria-disabled`、busy 时 `aria-busy`；组内可交互行另带委托标记
  （`data-pressable-container` / `data-astryx-pressable`），且不渲染第二个 tab 停点。
- 行的 checkbox 是**视觉隐藏标签**（`isLabelHidden`）：可见文本由行标签列渲染；
  字符串 label 直接命名 checkbox（并由 Item 做单行截断），富内容 label（默认插槽）改用
  `aria-labelledby` 指向可见标签。
- 描述经 `aria-describedby` 连到 checkbox（Item 发布的描述 id + 组 disabledMessage id）。
- 选中行样式：官方 `styles.selected`（`background-color: var(--color-accent-muted)`）；
  Vue 以内部修饰类 `astryx-checkbox-list-item--selected` 等价实现（css spec 只有这一个
  style key；与官方 StyleX 类同属类声明，不落内联 style）。

## 组内行（fixtures 无法覆盖的部分）的官方 SSR 对比

harness 的 slot schema 只能渲染元素、不能渲染组件，因此 collection 模式的行不在
fixtures 中。本次改造用同一套归一化器（`scripts/parity/normalize.mjs`）额外做了一次
「官方 React SSR vs Vue SSR」的上下文树对比（ignored：React/Vue `useId` 产物差异的
`name`/id；`disabledMessage` 的 Tooltip 占位）：

| 场景 | 结果 |
| --- | --- |
| collection（checked + description + endContent） | ✅ 结构/属性一致 |
| collection（item disabled + align=first-line） | ✅ |
| collection（富 label 默认插槽 → aria-labelledby） | ✅ |
| collection（density=compact + isLoading / aria-busy） | ✅ |
| read-only group（选中态） | ✅ |
| disabled group + disabledMessage | 除 Tooltip 占位（见偏差）外一致 |

## 行为（与官方逐条对齐）

- **collection 模式**：父级 `CheckboxList` 提供 `value` 数组时勾选态 = `value.includes(value)`；
  缺 `value` 时抛错（官方同款 Error）。
- **standalone 模式**：`isChecked` / `onCheck`；`isChecked` 支持 `'indeterminate'`。
- 合并状态：整组 `isDisabled`/`isReadOnly` + 单项 `isDisabled`/`isLoading`；
  loading 时 checkbox 内 Spinner 且阻止切换。
- 必填组：挂载时注册、状态变化时更新、卸载时注销；原生 `required` 由 RequiredGroup 决定。
- 行点击委托：Item 代理到 checkbox（`focus` + 原生 click → `change` → 切换），
  consumer `onClick` 随控件触发一次；只读行在控件上 `stopPropagation` 避免回环。
- 探针环境说明：委托依赖原生 `click → change` 激活行为，只有挂载在 `document` 上
  （`isConnected`）jsdom 才执行激活后的 `change`；用例统一 `attachTo: document.body`
  （真实使用同样在 document 内）。

## 已登记偏差

| 项 | 类型 | 原因 / 影响 |
| --- | --- | --- |
| `Item` 组合行布局 | **复用（无偏差）** | 官方 `ListItem` → `Item`；`ListItem` 未移植，直接组合 `Item`（`as="li"`）。行 DOM/交互与官方 SSR 一致；`ListItem` 落地后仅需把 `Item` 换成 `ListItem` 以取得 List 行上下文（edge/reorder 等）。 |
| `interactiveEl` 用「活元素句柄」（Proxy） | Vue API 映射 | 官方 `interactiveRef` 是 RefObject；Vue Item 接受元素。句柄保证首渲染即委托模式（SSR 与官方一致）。见上文。 |
| 禁用行吞掉委托的合成点击 | ✅ 已对齐（Item 的 `useClickableContainerProxy` disabled 早退已移植） | Item 委托路径在禁用时不派发表面点击（见 `Item/Item.vue`），本组件无需再分支。 |
| 禁用原因的 Tooltip | ✅ 已接线（2026-11-25，经 CheckboxInput） | 组 `disabledMessage` 的 Tooltip 与 describedby 由 CheckboxInput 提供。 |
| `RequiredGroup` 的 DOM 移动触发 | 语义等价 | 官方 MutationObserver 处理 keyed 重排；Vue 版由响应式注册表在注册/状态变化时重算（Vue 渲染路径下等价）。 |
| 富内容 label / description / endContent 的 ReactNode | Vue 机制 | 字符串走 prop；富内容用默认插槽（默认插槽 = 富标签）/ `description`、`end-content` 命名插槽。 |

## 未覆盖 / 后续

- collection 模式的行 DOM 不在 parity fixtures 中（harness slot schema 只能渲染元素）：
  由上文独立 SSR 对比 + `CheckboxList.test.ts` 的挂载用例覆盖。
- `List` / `ListItem` 落地后：行改用 `ListItem`（取得 List 行上下文：edge/reorder/
  divider 等），并删除「活元素句柄」中仅因 Item 委托链路缺 `disabled` 守卫而存在的分支。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。