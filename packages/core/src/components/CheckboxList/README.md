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
