# Checkbox List

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Checkbox · 官方源码 `CheckboxList`（942 行）

Checkbox group container with field integration for label, description, and status.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text for the checkbox group (always rendered for accessibility). |
| `children` | `ReactNode` | ✅ | `` | CheckboxListItem elements. |
| `value` | `string[]` |  | `` | The currently selected values (collection mode). |
| `onChange` | `(values: string[]) => void` |  | `` | Callback fired when the selected values change. |
| `changeAction` | `(values: string[]) => void \| Promise<void>` |  | `` | Async action on change with optimistic updates. While the promise is pending, the toggled item shows a spinner inside its checkbox and is marked aria-busy. |
| `isLabelHidden` | `boolean` |  | `false` | Whether to visually hide the label. |
| `description` | `string` |  | `` | Description text displayed below the label. |
| `isOptional` | `boolean` |  | `false` | Whether the group is optional. Shows the optional indicator after the group label, unless a surrounding FormLayout already makes fields optional by default. |
| `isRequired` | `boolean` |  | `false` | Whether the group needs at least one checked box. Shows the required indicator after the group label by the same rules as every input field. While no box is checked, the browser blocks submit and moves focus to the first box that is neither disabled nor read-only, with its own message. A disabled or read-only group requires nothing. Show your own error text through status. Mutually exclusive with isOptional. |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `'balanced'` | Spacing density for list items. |
| `hasDividers` | `boolean` |  | `false` | Whether to show dividers between items. |
| `isDisabled` | `boolean` |  | `false` | Whether all checkbox items are disabled. |
| `disabledMessage` | `string` |  | `` | Explains why the group is disabled. Applies to the whole-group disabled state (isDisabled), not per item. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the checkboxes focusable via aria-disabled (toggling stays blocked). Use this instead of wrapping a disabled CheckboxList in Tooltip. Disabled controls swallow the hover events an external Tooltip needs. |
| `isReadOnly` | `boolean` |  | `false` | Whether all checkbox items are read-only. Displays the current state at full opacity but prevents interaction. Unlike isDisabled, read-only checkboxes are not visually dimmed. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Status indicator ({ type, message }). |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`checkboxlist`、`checkbox`、`checkboxgroup`、`multichoice`、`multiselect`、`checklist`

## Vue 用法

# CheckboxList / CheckboxListItem（复选组）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/CheckboxList/)
> `src/CheckboxList/CheckboxList.tsx`（371 行）、`CheckboxListItem.tsx`（411 行）、
> `CheckboxListContext.tsx`、`requiredGroup.ts`、`index.ts`、`CheckboxList.doc.mjs` / `CheckboxListItem.doc.mjs`。
> 一致性报告：[docs/parity/CheckboxList.md](../../../../../docs/parity/CheckboxList.md) ·
> [docs/parity/CheckboxListItem.md](../../../../../docs/parity/CheckboxListItem.md)。

多选组：`CheckboxList` 组合 `Field`（标签/描述/状态）+ `List` 容器标记（密度/分隔线），
`CheckboxListItem` 组合 `Item`（官方 `ListItem` → `Item`）+ `CheckboxInput` 构成可点行。

## 文件

| 文件 | 内容 |
| --- | --- |
| `CheckboxList.vue` | 组：Field 等价外壳 + `role="group"` + `ul.astryx-list` + collection/required 逻辑 |
| `CheckboxListItem.vue` | 项：组合 `Item`（`as="li"`）→ `li.astryx-item.astryx-list-item` + `CheckboxInput` + 标签/描述/endContent；行布局/委托交互不再内联 |
| `CheckboxListContext.ts` | `CheckboxListContext` / 内部 List 上下文 / `RequiredGroup`（InjectionKey + 助手） |
| `CheckboxList.types.ts` | `CheckboxListProps` / `CheckboxListItemProps` / `CheckboxListDensity` 等 |
| `CheckboxList.fixtures.ts` | 组级 parity fixtures，15 条 |
| `CheckboxListItem.fixtures.ts` | 项级（standalone）parity fixtures，8 条 |
| `CheckboxList.test.ts` | 21 用例：组/集合/standalone/required/busy/v-model + item（含 Item 组合结构断言） |
| `index.ts` / `README.md` | 导出集合与本文件 |

## 默认值（与官方逐条一致）

`isLabelHidden=false`、`isOptional=false`、`isRequired=false`、`density='balanced'`、
`hasDividers=false`、`isDisabled=false`、`isReadOnly=false`；`value` 省略 = standalone 模式。
`CheckboxListItem`：`align='center'`、`isDisabled=false`、`isLoading=false`。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label` / `description` / `isLabelHidden` / `isOptional` / `isRequired` / `isDisabled` / `isReadOnly` / `status` / `width` / `density` / `hasDividers` / `disabledMessage` | 同名 | `status.message` → `FieldStatus`（detached） |
| `value?: string[]` / `onChange(values)` | `value`（+ `defaultValue`）/ `onChange` prop + `change` 事件 | collection 模式；`v-model:value` |
| `changeAction(values)` | 同名 | pending 值显示 Spinner + `aria-busy`，阻止重试 |
| `containerXstyle` / `containerClassName` / `containerStyle` | 同名 | 字段容器 |
| `controlXstyle` / `controlClassName` / `controlStyle` | 同名 | `role=group` 容器 |
| `ref` | `el` | 组根元素 |
| `CheckboxListItem.label` / `value` / `description` / `endContent` / `isDisabled` / `isLoading` / `isChecked` / `onCheck` / `align` | 同名（`ariaLabel`） | 字符串内容走 prop；富标签用默认插槽、富描述/尾内容用命名插槽 |
| `xstyle` / `className` / `style` | 同名 | 组根 / 行根 |
| `ref`（item） | `el` | 行根元素 |

## DOM 契约

```html
<div class="astryx-field … astryx-checkbox-list">
  <span id="label-id" class="astryx-field-label">Notifications</span>
  <div role="group" aria-labelledby="label-id">
    <ul role="list" class="astryx-list" data-density="balanced" data-list-style="none">…</ul>
  </div>
  <!-- status.message → FieldStatus -->
</div>
```

- 行（`CheckboxListItem`）：组合 `Item` → `li.astryx-item.astryx-list-item`，
  `data-density/data-align`、`data-selected="selected"`、`data-disabled`、`aria-disabled`、
  busy 时 `aria-busy`；组内可交互行走 Item 委托模式（`data-pressable-container` /
  `data-astryx-pressable`，无第二个 tab 停点）。行内 checkbox 是视觉隐藏标签，可见文本
  由行标签列渲染（字符串 label 由 Item 单行截断）。
- 行点击委托给 checkbox（行内唯一 tab stop，WCAG 4.1.2）；描述 → `aria-describedby`
  （Item 发布描述 id，插槽内的 checkbox 通过 `useItemDescription()` 读取）。
- `isRequired`：`RequiredGroup` 把原生 `required` 落在「无勾选时首个可用 checkbox」上，
  有勾选后全部撤下（浏览器据此阻止提交并聚焦该框）。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 替换时机 |
| --- | --- | --- |
| `Field` | 复用（无偏差） | 使用 `components/Field` 的公开 `Field`（标签/描述/状态/宽度） |
| `Item`（行布局） | **复用（无偏差）** | `CheckboxListItem` 组合 `Item`（官方 `ListItem` → 本仓库 `Item`；`ListItem` 也已移植，但本组件按官方行语义直接组合更底层的 `Item`，`as="li"`）。见 [CheckboxListItem.md](../../../../../docs/parity/CheckboxListItem.md) |
| `List`（列表容器） | ✅ 等价实现（List 已移植；代码复用归 G15） | 官方用 `List` 组织行（`ul.astryx-list` + 密度/分隔线/edge）；`List` 子系统**已移植**（`components/List`），本组件仍内联官方等价标记，切换后容器视觉由 List 提供 |
| `interactiveEl` 用「活元素句柄」（Proxy） | Vue API 映射 | 官方 `interactiveRef` 是 RefObject，Vue Item 接受元素；句柄保证首渲染即委托模式（SSR 与官方一致），禁用时吞掉合成点击（待 Item 补 `disabled` 守卫） |
| `RequiredGroup` 的 DOM 移动触发 | 语义等价 | 官方 MutationObserver；Vue 版响应式注册表在组件更新时重算 |
| 禁用原因 Tooltip | ✅ 已接线（2026-11-25，经 CheckboxInput） | 行内 CheckboxInput 提供 Tooltip 表面与 describedby |
| collection 模式行无 parity fixtures | 工具限制 | harness slot schema 只能渲染元素，不能渲染组件；由挂载测试覆盖 |

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';

const channels = ref<string[]>(['email']);
</script>

<template>
  <CheckboxList label="Notifications" :value="channels" @update:value="channels = $event">
    <CheckboxListItem label="Email" value="email" description="Daily digest" />
    <CheckboxListItem label="SMS" value="sms" />
    <CheckboxListItem label="Push" value="push" :is-disabled="true" />
  </CheckboxList>

  <!-- standalone（select-all 之类）：isChecked / onCheck -->
  <CheckboxList label="Actions">
    <CheckboxListItem label="Select all" is-checked="indeterminate" />
  </CheckboxList>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/CheckboxList   # 21 passed
node scripts/parity/parity-dom.mjs CheckboxList CheckboxListItem         # 15/15 + 8/8 ✅
node scripts/parity/parity-css.mjs CheckboxList                          # keys 1 · ✅ 1 · 0 ❌
node scripts/parity/parity-dom.mjs CheckboxListItem                     # 8/8 ✅（standalone fixtures）
```

## 一致性

# CheckboxList 一致性报告

- 官方来源：`packages/core/src/CheckboxList/CheckboxList.tsx`（371 行）+ `CheckboxListContext.tsx` +
  `requiredGroup.ts` + `index.ts` + `CheckboxList.doc.mjs`
- Vue 实现：`packages/core/src/components/CheckboxList/`
- 结论：**DOM ✅ / 样式 ✅（0 ❌）/ 行为 ✅**（Field 已复用；行已改为组合 `Item`；List 已移植，本目录用内联等价标记，见下）
- 覆盖：fixtures 15 条；density（balanced/compact）、hasDividers、isDisabled、isReadOnly、
  description、isLabelHidden、isOptional、isRequired、status error、width、collection 模式、
  元素 schema 子节点（1 个 / 2 个）
- 验收命令与结果：
  - `node_modules/.bin/vitest run packages/core/src/components/CheckboxList` → **21 passed**
  - `node scripts/parity/parity-dom.mjs CheckboxList CheckboxListItem` → **fixtures 15/15 + 8/8 ✅**
  - `node scripts/parity/parity-css.mjs CheckboxList` → **keys 1 · ✅ 1 · ❌ 0 · 多余属性 0**

## DOM 契约（与官方 SSR 逐字符对齐）

```html
<div class="astryx-field … astryx-checkbox-list">
  <span id="label-id" class="astryx-field-label …">Notifications</span>
  <div role="group" aria-labelledby="label-id">
    <ul role="list" class="astryx-list" data-density="balanced" data-list-style="none">…</ul>
  </div>
  <!-- status.message：FieldStatus（detached） -->
</div>
```

- 根 `astryx-field` + `astryx-checkbox-list`（官方 `mergeProps(themeProps('checkbox-list'), …)` 交给 Field）；
  标签为 `<span>`（组标签，不是 `<label>`）+ `aria-labelledby` 连线；描述包在 label group 内。
- `aria-describedby` 顺序 = 调用方 → 描述 → 状态消息 → 禁用原因；`aria-disabled` = 整组禁用
  或调用方值；错误状态只在各 checkbox 上置 `aria-invalid`（组本身不置，官方在 item 内处理）。
- List：`ul.astryx-list` + `data-density` + `data-list-style="none"`（默认）。
- 行（`CheckboxListItem`）：组合 `Item` → `li.astryx-item.astryx-list-item` + Item 的行布局/
  槽结构；组内可交互行为 Item 的委托模式（行内只有 checkbox 一个 tab stop）。
  详见 [CheckboxListItem.md](./CheckboxListItem.md)。
- 宽度：动态类 + 内联 `--astryx-checkbox-list-width`（镜像官方 StyleX 编译形态）。

## 行为（与官方逐条对齐）

- **collection 模式**（提供 `value` 数组）：子项勾选态来自数组，`onChange(values, toggledValue)`
  上抛；**standalone**（未提供 `value`）：子项用 `isChecked`/`onCheck`。
- `changeAction`：pending 值记入 `loadingValues`，对应项 checkbox 内 Spinner + `aria-busy`，
  阻止重试；其余项仍可交互（官方 useOptimistic ×2 语义）。
- `isRequired`：`RequiredGroup` 把原生 `required` 落在「无勾选时首个可用 checkbox」上，
  有勾选时全部撤下（浏览器据此阻止提交并聚焦该框）。Vue 版用响应式注册表实现；
  官方用 DOM 注册 + MutationObserver 处理顺序变化，Vue 版在注册/状态变化时重算。
- 禁用原因 Tooltip 未实现（只保留 `aria-describedby` 连线占位）。

## 已登记偏差

| 项 | 类型 | 原因 / 影响 |
| --- | --- | --- |
| `Field` | **复用（无偏差）** | 官方复用 `Field`（标签/描述/状态/宽度）；Vue 版直接使用已落地的 `components/Field` 公开 `Field`（Field parity ✅）。 |
| `Item`（行布局） | **复用（无偏差）** | 行由 `CheckboxListItem` 组合 `Item` 提供（官方 `ListItem` → `Item`；`ListItem` 尚未移植，直接组合 Item，`as="li"`）。行 DOM/委托交互与官方 SSR 一致，见 [CheckboxListItem.md](./CheckboxListItem.md)。 |
| `List`（列表容器） | ✅ 等价实现（List 已移植；代码复用归 G15） | 官方用 `List`（`ul.astryx-list` + 密度/分隔线/edge）组织行；本组件直接输出官方等价的 `ul.astryx-list[data-density][data-list-style]`，DOM/样式一致；改为组合 `List` 会新增包装层、改变官方 DOM，故保留内联。 | — |
| 禁用原因的 Tooltip | ✅ 已接线（2026-11-25，经 CheckboxInput） | 行内 CheckboxInput 复用 Tooltip 子系统；`aria-describedby` 连线与打开态由 CheckboxInput 单测覆盖。 |
| `RequiredGroup` 的实现方式 | 语义等价 | 官方 DOM 注册 + `observeMutations`（行 keyed 重排后仍正确）；Vue 版响应式注册表在注册/更新时重算。未移植 MutationObserver 的「纯 DOM 移动」触发（Vue 渲染路径下由组件更新驱动）。 |

## 键盘行为对照结论

官方 **没有** roving tabindex、也没有方向键/Home/End 组导航（`CheckboxList.tsx` /
`CheckboxListItem.tsx` 无任何键盘处理器；`ListItem` 的键盘入口仅服务于其自身的
可点击行模式）。这正是 checkbox group 与 radiogroup 的 APG 差异：

- 每个 checkbox 是一个独立 tab stop；Space 切换（原生），Enter 不切换（原生 checkbox 行为）；
- 行（`CheckboxListItem`）不是键盘焦点：`interactiveRef` 把行点击委托给 checkbox，
  保持「每个选项一个 tab stop」（WCAG 4.1.2 / APG checkbox pattern）；
- Vue 版逐条一致：不添加任何按键拦截，键盘事件全部交给原生 checkbox。

因此 `Home`/`End`/方向键在 CheckboxList 中**不移动焦点**（与官方一致，不是缺口）。

## 未覆盖 / 后续

- collection 模式下的 items 不在 parity fixtures 中（harness 的 slot schema 只能渲染元素，
  不能渲染 `CheckboxListItem` 组件）；item 的独立 DOM 由 `docs/parity/CheckboxListItem.md`
  （standalone fixtures 8 条）与组件测试覆盖。
- `List` 容器与 `ListItem` 行上下文（edge/reorder/divider）的视觉（见上）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。