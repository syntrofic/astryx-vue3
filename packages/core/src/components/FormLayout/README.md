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
