# Form Layout

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Layout / Layout · 官方源码 `FormLayout`（291 行）

A layout container that arranges form fields with consistent spacing and direction. FormLayout handles where fields go, not state or submission. Wrap it in a native <form> for that; <form> has no Astryx replacement, so it stays a plain element. Supports vertical (default), horizontal, and horizontal-labels directions, and can be nested to mix them.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `direction` | `'vertical' \| 'horizontal' \| 'horizontal-labels'` |  | `'vertical'` | Controls field arrangement. Vertical stacks top-to-bottom, horizontal uses one fractional grid track per field in logical inline order, and horizontal-labels uses CSS Grid with labels beside inputs on the inline-start side (collapsing to vertical when the viewport is <=480px). |
| `defaultOptionality` | `'optional' \| 'required'` |  | `` | The state the form treats as its default, so only the exception shows an optional/required indicator. With "optional", only fields marked isRequired show an indicator; with "required", only fields marked isOptional do. A field that restates the default shows nothing. Under "required" the unmarked fields also expose aria-required so screen readers match the visual default; aria-required only, never the native required attribute. CheckboxInput, Switch and CheckboxList are the exception: an unchecked box, an off switch or an empty group is an answer, so they take no required state from the default. A CheckboxInput or Switch is required only through its own isRequired. Leave unset for today's per-field behavior. |
| `defaultEntryErrorBehavior` | `'complete' \| 'blur-or-enter'` |  | `` | When DateInput, DateTimeInput, TimeInput, and NumberInput fields in the layout show their own entry errors: a date, time, or number the field rejects. It sets when the error shows, not when validation runs, so it is not React Aria's validationBehavior (native versus ARIA validation), and it never changes a caller status. 'complete' shows each error at the field's own moment. 'blur-or-enter' holds the message, aria-invalid, the invalid styling, the announcement, and the onEntryErrorChange report until Enter or blur; an edit that makes the entry valid or empty still clears the error at once. NumberInput shows its errors only at Enter or blur under both values. A field's own entryErrorBehavior wins. A nested FormLayout replaces the default for its fields, and unset there means 'complete'. Content in a layer, such as a Dialog opened from the form, starts without it. Leave unset for 'complete'. |
| `children` | `ReactNode` |  | `` | Form fields to arrange. Accepts Astryx inputs (TextInput, Selector, etc.) and Field-wrapped custom controls. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`formlayout`、`form`、`fieldset`、`formgroup`、`formcontainer`、`fields`、`vertical`、`horizontal`

## Vue 用法

# FormLayout（表单布局）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/FormLayout/)
> `FormLayout.tsx`（201 行）、`FormLayoutContext.ts`（71 行）、`FormLayout.doc.mjs`。
> 一致性报告：[docs/parity/FormLayout.md](../../../../../docs/parity/FormLayout.md)。

表单字段的空间布局容器：纵向（默认）/ 横向（每个子项一个 `1fr` 网格轨）/
横向标签（label 在输入左侧，≤480px 折叠为纵向）。渲染 `<div>`（不是 `<form>`，
表单提交是另一件事），并通过 `FormLayoutContext` 把方向与默认可选性传给 Field 家族。

## 文件

| 文件 | 内容 |
| --- | --- |
| `FormLayout.vue` | SFC：根 `<div class="astryx-form-layout" data-direction>` + 三种方向 CSS + 480px 折叠 |
| `FormLayoutContext.ts` | `FormLayoutContext` / `useFormLayoutContext` / `FormLayoutDirection` / `FormOptionality` / `EntryErrorBehavior` |
| `FormLayout.types.ts` | `FormLayoutProps` |
| `FormLayout.fixtures.ts` | 8 条 fixtures（3 方向 + 默认值 + defaultOptionality + 空 children） |
| `FormLayout.test.ts` | 8 用例：SSR/枚举/attrs/断点/样式契约 |
| `index.ts` | 官方导出集合（含 `FormLayoutContext`）+ `useFormLayoutContext` |
| `README.md` | 本文件 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `direction?: 'vertical' \| 'horizontal' \| 'horizontal-labels'` | 同名，默认 `vertical` | 反射 `data-direction`（默认值也输出；官方主题依赖） |
| `defaultOptionality?: 'optional' \| 'required'` | 同名 | 只进 context：决定字段显示「Required」还是「Optional」标记（只标例外） |
| `defaultEntryErrorBehavior?: 'complete' \| 'blur-or-enter'` | 同名 | 只进 context：DateInput/NumberInput 等自校验字段的报错时机 |
| `children` | **默认插槽** | 字段 |
| `className` / `style` / `id` / `aria-*` / `data-*` / 事件 | attrs 透传根元素 | `inheritAttrs` 默认 `true` |
| `xstyle` | `xstyle`（普通 CSS 对象/数组） | 合并进根元素内联样式 |
| `ref` | attrs `ref` | 根元素 |

### Context

`FormLayoutContext` 是 `InjectionKey<MaybeRef<FormLayoutContextValue>>`，内层
FormLayout 覆盖外层（与官方嵌套语义一致）。消费方用 `useFormLayoutContext()` 拿到
`ComputedRef<{direction, defaultOptionality?, defaultEntryErrorBehavior?}>`，
默认 `{direction: 'vertical'}`。

## DOM 契约（parity:dom 8/8 ✅）

```html
<div class="astryx-form-layout" data-direction="vertical">…</div>
<div class="astryx-form-layout" data-direction="horizontal">…</div>
<div class="astryx-form-layout" data-direction="horizontal-labels">…</div>
```

- 稳定类 `astryx-form-layout`；`data-direction` 始终输出（默认 `vertical`）；
- `horizontal-labels` 的断点 `@media (max-width: 480px)` 原样保留（官方 `HORIZONTAL_LABELS_COLLAPSE`）；
- Field 在该上下文下输出 `data-layout="horizontal-labels"` 并改为两列（见 Field README）。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| layer-scoped context | TEMP-PENDING Layer 作用域 | 官方 `createLayerScopedContext`（Layer 边界重置为默认值）；`Layer` 已移植但边界重置钩子未移植，Vue 版普通 `InjectionKey` + `inject` 默认值，跨 Layer 不重置 |
| context value 承载 | Vue 语义 | 官方 value 是普通对象（React 重渲染重读）；Vue 版 provide computed、`useFormLayoutContext()` 返回 computed（响应方向/默认值变化） |
| `useFormLayoutContext` | Vue 增补 | 官方为内部 `use(FormLayoutContext)`；Vue 公开导出 helper 供 Field 家族与输入控件复用 |

## 示例

```vue
<script setup lang="ts">
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Field} from '@syntrofic/core/Field';
</script>

<template>
  <FormLayout>
    <Field label="First name" input-id="first"><input id="first" /></Field>
    <Field label="Last name" input-id="last"><input id="last" /></Field>
  </FormLayout>

  <!-- 横向：每个字段一个 1fr 网格轨 -->
  <FormLayout direction="horizontal" default-optionality="required">
    <Field label="City" input-id="city"><input id="city" /></Field>
    <Field label="Postcode" input-id="postcode"><input id="postcode" /></Field>
  </FormLayout>

  <!-- 横向标签：≤480px 自动折叠为纵向 -->
  <FormLayout direction="horizontal-labels">
    <Field label="Email" input-id="email" description="Work email"><input id="email" /></Field>
  </FormLayout>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/FormLayout   # 8 passed
node scripts/parity/parity-dom.mjs FormLayout                          # 8 fixtures ✅
node scripts/parity/parity-css.mjs FormLayout                          # keys 3 · ✅ 3 · ❌ 0
```

## 一致性

# FormLayout 一致性报告

- 官方来源：`packages/core/src/FormLayout/FormLayout.tsx`（201 行）+
  `FormLayoutContext.ts`（71 行）+ `FormLayout.doc.mjs`
- Vue 实现：`packages/core/src/components/FormLayout/`
- 结论：DOM ✅（8 fixtures）/ 样式 ✅（keys 3 · ✅ 3 · ❌ 0）/ 行为 ✅（单测 8 用例）
- 覆盖：fixtures 8 条：默认 / vertical / horizontal / horizontal-labels /
  horizontal-labels + defaultOptionality(required|optional) / horizontal + defaultOptionality /
  empty。单测另覆盖：attrs 透传根元素、xstyle、direction 响应式更新、480px 断点与
  `@layer astryx-base`/无 scoped/无 `!important` 契约。
- 已登记偏差：
1. **layer-scoped context**（**TEMP-PENDING（G12：Layer 已移植，`createLayerScopedContext` 未移植）**）
     ('FormLayoutContext', 1, {direction: 'vertical'})`（Layer 边界重置为默认值）；Layer 未移植，
     Vue 版普通 `InjectionKey` + `inject(..., EMPTY)` 默认值语义一致，跨 Layer 不重置。
  2. **context value 承载**：官方普通对象（React 重渲染重读）；Vue 版 provide computed，
     `useFormLayoutContext()` 返回 `ComputedRef`（响应 direction/defaultOptionality 变化）。
  3. **`useFormLayoutContext` 导出**（Vue 增补）：官方为内部 `use(FormLayoutContext)`；
     Vue 公开导出 helper 供 Field 家族与输入控件复用（不改变 DOM/公开 API）。
- 未覆盖：默认断点之外的自适应行为（官方无其它断点）。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/FormLayout
  node scripts/parity/parity-dom.mjs FormLayout
  node scripts/parity/parity-css.mjs FormLayout
  ```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。