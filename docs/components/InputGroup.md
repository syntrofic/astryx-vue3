# Input Group

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Field · 官方源码 `InputGroup`（535 行）

Groups an input with prefix and suffix addons in one connected row. A focused member stays above its neighbours, so its focus ring shows in full.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | InputGroupText, Button addons, and compatible input children: TextInput, NumberInput, TimeInput, DateInput, Typeahead, Tokenizer, Selector, or MultiSelector. |
| `label` | `string` | ✅ | `` | Accessible label for the group. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hide the label. |
| `description` | `string` |  | `` | Helper text between label and input group. |
| `isDisabled` | `boolean` |  | `false` | Disable the entire group. |
| `isOptional` | `boolean` |  | `false` | Show the "Optional" indicator after the label. |
| `isRequired` | `boolean` |  | `false` | Mark the field as required. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Default size for inputs in the group. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Validation status. Its message shows below the group. The group border does not change; a theme can style the row from `data-status`. |
| `labelTooltip` | `string` |  | `` | Tooltip text at the end of the label. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. |
| `data-testid` | `string` |  | `` | Test selector. |

**关键词**：`inputgroup`、`addon`、`prefix`、`suffix`、`connected`、`grouped`、`input`

## Vue 用法

# InputGroup（输入容器）/ InputGroupText

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/InputGroup/)
> `InputGroup.tsx`（237 行）、`InputGroupText.tsx`（120 行）、`InputGroupContext.ts`（37 行）、
> `InputGroupInternalContext.ts`（19 行）、`groupStyles.ts`（105 行）、`InputGroup.doc.mjs`、
> `InputGroupText.doc.mjs`；组尺寸来自 `src/SizeContext/SizeContext.ts`。
> 一致性报告：[docs/parity/InputGroup.md](../../../../../docs/parity/InputGroup.md)、
> [docs/parity/InputGroupText.md](../../../../../docs/parity/InputGroupText.md)。

把 input 与前后缀加号连成一行：Field 包裹的组容器（`role="group"`）+ 组内成员标记
`data-astryx-input-group-item`，焦点成员浮到相邻成员之上完整显示焦点环。

## 文件

| 文件 | 内容 |
| --- | --- |
| `InputGroup.vue` | SFC：Field 外壳 + 组容器（role/aria/data-size/data-status）+ 上下文 provide + 组内几何 CSS |
| `InputGroupText.vue` | SFC：前/后缀文本单元格（成员标记 + 方向判定 + 单元格 CSS） |
| `InputGroupContext.ts` | `InputGroupContext` / `useInputGroup` / 内部禁用上下文 / `useSize` |
| `groupStyles.ts` | `inputGroupItemProps`（运行时属性）+ `groupStyles`（组内几何类名映射） |
| `textDirection.ts` | 官方 `textDirectionProps` / `firstStrongDirection`（hasStrongRightToLeft） |
| `InputGroup.types.ts` | `InputGroupProps` / `InputGroupTextProps` |
| `InputGroup.fixtures.ts`（13 条）/ `InputGroupText.fixtures.ts`（5 条） | parity:dom 输入 |
| `InputGroup.test.ts`（20 用例）/ `InputGroupText.test.ts`（8 用例） | SSR/上下文/组合/样式契约 |
| `index.ts` | 官方导出集合 + Vue 增补（上下文/`groupStyles`/`useSize`） |
| `README.md` | 本文件 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label: string` | `label` | 组标签（group label 用 `<span>` + `aria-labelledby`） |
| `isLabelHidden` / `description` / `isOptional` / `isRequired` / `isDisabled` / `labelTooltip` | 同名 | 透传给 Field；内层组继承外层 `isDisabled` |
| `size?: 'sm' \| 'md' \| 'lg'` | 同名，默认 `md` | 反射 `data-size`（默认值也输出）→ 组高度 + 子控件默认尺寸 |
| `status?: {type, message?}` | 同名 | 反射 `data-status`（有 status 时）；消息以 detached FieldStatus 显示在组下方 |
| `children` | **默认插槽** | 输入 + 加号 |
| `className` / `style` / `id` / `aria-*` / `data-*` / `data-testid` / 事件 | attrs 透传到**组容器** | `inheritAttrs:false` 手动拆分；官方 `...rest` 也在组容器上 |
| `xstyle` | `xstyle`（普通 CSS 对象/数组） | 合并进组容器内联样式 |
| `ref` | `defineExpose({el})` | 组容器 |

### Vue 增补（官方内部模块 → 公开入口）

| 导出 | 用途 |
| --- | --- |
| `useInputGroup()` | 子控件检测组上下文：`{isInGroup, labelID, describedByIDs, size}`（size 是 Vue 增补，官方走独立 SizeProvider） |
| `useInputGroupContext()` | 响应式版本（computed） |
| `useSize(sizeProp, fallback = 'md')` | 官方 `SizeContext` 的 `useSize`；组外回退 fallback |
| `groupStyles.inGroup` | 给组内输入 wrapper 加的类（flex:1 / 负 margin / 首尾圆角 / focus 提升） |
| `groupStyles.buttonAddon` | 给组内 Button 加号加的类（高度撑满 / 非首尾圆角归零 / focus 提升） |
| `inputGroupItemProps` | `{'data-astryx-input-group-item': ''}`（成员标记） |

## DOM 契约（parity:dom 13+5 fixtures ✅）

```html
<div class="astryx-field astryx-field--with-gap">
  <span id="v-1" class="astryx-field-label">Price</span>
  <div role="group" aria-labelledby="v-1" aria-describedby="v-2 v-3"
       class="astryx-input-group astryx-input-group__size--md"
       data-size="md" data-status="error">
    <div data-astryx-input-group-item="" class="astryx-input-group-text"><span dir="ltr">$</span></div>
    <input />
  </div>
  <div id="v-3" class="astryx-field-status" data-type="error" data-variant="detached">…</div>
</div>
```

- 运行时属性名 `data-astryx-input-group-item` **逐字符保留**（官方预构建 CSS 用它定位成员）；
- 稳定类 `astryx-input-group` + `data-size` / `data-status`（官方 `themeProps('input-group', {size, status})`）；
- 组容器上的 `aria-disabled` 只在禁用时输出，`aria-labelledby` 始终输出；
  `aria-describedby` = description id + status 消息 id（各自存在时才拼接）；
- `InputGroupText` 方向放在内层 `<span dir="ltr">`（单元格本身的逻辑圆角/边框重叠跟随组方向）；
- 组内加号规则用官方 `:nth-last-child(1 of :not([popover]):not(template):not(dialog))` 写法（避免 `:has(~ …)` 的二次方重算）。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| `size` 传递方式 | 上下文形状增补 | 官方用独立 `SizeProvider`（`src/SizeContext/`，Tier 0 尚未移植）；Vue 版把 `size` 并入 `InputGroupContextValue`（与 ButtonGroup 既有做法一致）。类型面比官方多一个字段，DOM/公开 API 不变 |
| layer-scoped context | TEMP-PENDING Layer 作用域 | 官方 `createLayerScopedContext`；`Layer` 已移植，但其边界复位钩子 `createLayerScopedContext` 未移植，当前普通 InjectionKey（跨 Layer 不重置） |
| `groupStyles` 导出形状 | 实现方式 | 官方 `stylex.create` 对象；Vue 版类名映射 + 声明在 `InputGroup.vue`（类名为内部类，不参与 parity） |
| `getComputedStyle` 之外的测量/按压 | 无 | — |

## 示例

```vue
<script setup lang="ts">
import {InputGroup, InputGroupText} from '@syntrofic/core/InputGroup';
import {TextInput} from '@syntrofic/core/TextInput';
</script>

<template>
  <InputGroup label="Price" is-required :status="{type: 'error', message: 'Must be positive'}">
    <InputGroupText>$</InputGroupText>
    <TextInput label="Price" is-label-hidden />
    <InputGroupText>.00</InputGroupText>
  </InputGroup>

  <InputGroup label="Website" size="lg">
    <InputGroupText>https://</InputGroupText>
    <TextInput label="URL" is-label-hidden />
  </InputGroup>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/InputGroup   # 28 passed
node scripts/parity/parity-dom.mjs InputGroup InputGroupText           # 18 fixtures ✅
node scripts/parity/parity-css.mjs InputGroup                          # keys 8 · ✅ 8 · ❌ 0（含 InputGroupText 的 text 声明）
```

## 一致性

# InputGroup 一致性报告

- 官方来源：`packages/core/src/InputGroup/InputGroup.tsx`（237 行）+ `InputGroupContext.ts`（37 行）+
  `InputGroupInternalContext.ts`（19 行）+ `groupStyles.ts`（105 行）+ `InputGroup.doc.mjs`；
  组尺寸来自 `src/SizeContext/SizeContext.ts`
- Vue 实现：`packages/core/src/components/InputGroup/`
- 结论：DOM ✅（13 fixtures）/ 样式 ✅（keys 8 · ✅ 8 · ❌ 0，含 `groupStyles` 与 InputGroupText 的
  `text` 声明）/ 行为 ✅（单测 20 用例）
- 覆盖：fixtures 13 条：默认 / size（sm、lg；默认 md 由 default 覆盖）/ description / required /
  optional / disabled / labelHidden / status（error、warning、success）/ status 无 message /
  description+status+required 组合。单测另覆盖：size 上下文传播（`useSize`）、嵌套组禁用继承、
  aria-describedby 双 id 拼接、attrs 落在组容器（不是 Field 根）、xstyle、InputGroupText 组合。
- 已登记偏差：
  1. **`size` 传递方式**（上下文形状增补）：官方用独立 `SizeProvider`
     （`src/SizeContext/SizeContext.ts`，Tier 0 尚未移植），`useInputGroup()` 不含 size；
     Vue 版把 `size` 并入 `InputGroupContextValue`（与 ButtonGroup 既有做法一致），并导出
     `useSize(sizeProp, fallback='md')`。类型面多一个字段，DOM/公开 API 不变。
2. **layer-scoped context**（**TEMP-PENDING（G12：Layer 已移植，`createLayerScopedContext` 未移植）**）
     ('InputGroupContext', 1, null)` / `('InputGroupInternalContext', 1, {isDisabled:false})`；
     Layer 未移植，Vue 版为普通 InjectionKey（跨 Layer 不重置）。
  3. **`groupStyles` 导出形状**：官方 `stylex.create` 对象 → Vue 类名映射
     （`groupStyles.inGroup` / `groupStyles.buttonAddon`），声明在 `InputGroup.vue` `<style>`；
     类名是内部类（`astryx-input-group__item--*`），不参与 parity。
  4. **context value 承载**：官方普通对象（React 重渲染重读）；Vue 版 provide computed，
     `useInputGroup()` 返回解包后的普通对象、`useInputGroupContext()` 返回 computed。
- 未覆盖：跨 Layer/Portal 的 context 重置语义（依赖 Layer 子系统）。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/InputGroup
  node scripts/parity/parity-dom.mjs InputGroup
  node scripts/parity/parity-css.mjs InputGroup
  ```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。