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
| `size` 传递方式 | 上下文形状增补 | 共享 SizeContext 向子控件提供尺寸。Vue 的 `InputGroupContextValue` 也保留了 `size` 字段。 |
| layer-scoped context | 复用 Layer 作用域 | `createLayerScopedContext` 将输入组语义限制在当前 Layer 内。 |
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
