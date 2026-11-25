# Field（表单字段外壳）/ FieldLabel

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Field/)
> `src/Field/Field.tsx`（363 行）、`FieldLabel.tsx`（393 行）、`fieldParts.ts`（174 行）、
> `textEntryTraits.ts`（116 行）、`fieldStatusPlacement.ts`（18 行）、`types.ts`（40 行）、
> `inputStyles.stylex.ts`（274 行）、`inputDisabledFocus.ts`（104 行）、`InputClearButton.tsx`（192 行）、
> `PanelSearchInput.tsx`（312 行）、`Field.doc.mjs`、`FieldLabel.doc.mjs`。
> 一致性报告：[docs/parity/Field.md](../../../../../docs/parity/Field.md)、
> [docs/parity/FieldLabel.md](../../../../../docs/parity/FieldLabel.md)。

字段外壳：`Field` 渲染 label + 控件槽 + 可选状态消息，并处理
`horizontal-labels` 两列布局与 `width` 动态宽度；`FieldLabel` 是 label 元素实现
（Required/Optional 标记、description、sr-only、图标、tooltip 图标按钮）。
**注意：官方没有 FieldContext**——label/description/status 的 id 与 ARIA 连线全部是
显式 props；子控件只 inject `FormLayoutContext` / `InputGroupContext`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Field.vue` | Field SFC：默认/attached/detached/tooltip/horizontal-labels 分支 + 动态 width |
| `FieldLabel.vue` | FieldLabel SFC：group 包裹、description、tooltip 行、点击转发 |
| `FieldLabelElement.vue` | 内部件：label 元素本身（`<label>` / group 的 `<span>` + 内容） |
| `InputClearButton.vue` / `.types.ts` | 共享输入清除按钮：Button ghost/sm 图标按钮 + 真实 Tooltip + 输入 target 类（官方 `InputClearButton`；`index.ts` 导出） |
| `PanelSearchInput.vue` | 官方内部件（Selector 搜索行）；同时承载其 CSS（parity:css 归 Field 单元） |
| `inputStyles.css` | 共享 input 盒子样式（官方 `inputStyles.stylex.ts` / `inputDisabledFocus.ts` / InputClearButton） |
| `inputStyles.ts` | `inputWrapperStyles` 等**类名映射** + `inputWrapperClasses()` 便捷函数 |
| `fieldParts.ts` | `useFieldInputStyling` + `FieldInputBaseProps` / `container*` / `control*` 类型 |
| `textEntryTraits.ts` | `EnterKeyHint` / `InputMode` / `AutoCapitalize` + `textEntryTraitAttributes()` |
| `fieldStatusPlacement.ts` | `FieldStatusPlacement` 类型 |
| `useInputContainer.ts` | 共享输入外壳点击委托的 Field 入口 |
| `useResolvedOptionality.ts` | Required/Optional 标记解析（官方 `useResolvedRequired.ts`） |
| `i18n.ts` | `registerEnglishFallback` 注册 Field 家族英文 key + `useFieldTranslator()`（i18n 子系统已移植） |
| `Field.types.ts` / `FieldLabel.types.ts` | 与官方 `.d.ts` 对齐的 Props |
| `Field.fixtures.ts`（22 条）/ `FieldLabel.fixtures.ts`（12 条） | parity:dom 输入 |
| `Field.test.ts`（19 用例）/ `FieldLabel.test.ts`（15 用例） | SSR/变体/交互/样式契约 |
| `index.ts` | 官方 `Field/index.ts` 导出集合 + Vue 增补 |
| `README.md` | 本文件 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label: string` | `label` | label 文本（即使隐藏也渲染，可访问） |
| `inputID: string` | `inputID` | label 的 `for`；也是描述/状态 id 的派生基准 |
| `labelID` / `descriptionID` / `status.messageID` | 同名 | `labelID` 是 label 元素自身 id（group 的 aria-labelledby 用）；`descriptionID`/`messageID` 供控件的 aria-describedby |
| `isGroupLabel` | 同名 | label 渲染为 `<span>`（组控件不能用 `<label>`） |
| `isLabelHidden` | 同名 | label + description sr-only，且不占布局位 |
| `isOptional` / `isRequired` | 同名 | 互斥；`isOptional` 优先（开发期警告）。与 FormLayout `defaultOptionality` 组合只显示「例外」标记 |
| `isDisabled` | 同名 | label 禁用色 + 描述失焦样式 |
| `labelIcon?: ReactNode \| IconType` | `labelIcon?: string \| Component \| VNode` | 语义名及组件沿用 `sm` 和继承色，VNode 原样渲染 |
| `description` | `Field` 使用 `string`，`FieldLabel` 使用 `VNodeChild` | 与固定版两个入口的说明类型对应 |
| `status?: {type, message?, messageID?}` | 同名对象 | `message` 存在且 placement ≠ tooltip 时渲染 FieldStatus |
| `statusVariant?: 'attached'\|'detached'\|'tooltip'` | 同名，默认 `attached` | `tooltip` 不渲染消息框，但通过 live region 播报 |
| `width?: number \| string` | 同名 | 数字补 px；内联 `--astryx-field-width` + 类规则（ADR-4 官方「类 + 变量」形态） |
| `labelTooltip?: string` | 同名 | 真实 InfoTip（已接线 `components/InfoTip`） |
| `children: ReactNode` | **默认插槽** | 控件 |
| `xstyle` | `xstyle`（普通 CSS 对象/数组） | 合并进根元素内联样式（ADR-5） |
| `ref` 转发 | `defineExpose({el})` | 根元素 / label 元素 |
| `className` / `style` / 其它 attrs | attrs 透传 | `Field` 根元素；`FieldLabel` 的 attrs 透传到 **label 元素**（与官方一致） |

### Vue 增补（官方内部模块 → 公开入口）

| 导出 | 用途 |
| --- | --- |
| `useFieldInputStyling(component, restProps, containerProps)` | FR10 样式契约解析：返回 `{rest, hasFieldBox, container}`（`hasFieldBox`/`container` 为 computed） |
| `inputWrapperStyles` / `inputRowSizeStyles` / `inputStatus*Styles` / `inputDisabledFocusStyles` | 输入盒子类名映射（官方是 StyleX 对象；声明在 `inputStyles.css`） |
| `inputWrapperClasses(state)` | 状态 → 类名数组 |
| `textEntryTraitAttributes(props)` | 键盘特征 props → 原生属性 |
| `useInputContainer({containerRef, inputRef, disabled})` | 点击外壳聚焦/激活控件（嵌套交互元素与文本选择不转发） |
| `useResolvedOptionality` / `useResolvedRequired` | 解析 Required/Optional 标记与 `aria-required` |

## DOM 契约（与官方 SSR 逐节点一致，parity:dom 22+12 fixtures 全 ✅）

```html
<!-- 默认（attached 状态时多一层 inputStatusWrapper） -->
<div class="astryx-field astryx-field--with-gap">
  <label for="email" class="astryx-field-label">Email</label>
  <div class="astryx-field__input-status">
    <input id="email" aria-describedby="email-desc email-status" />
    <div id="email-status" class="astryx-field-status astryx-field__status-layer"
         data-type="error" data-variant="attached">…</div>
  </div>
</div>

<!-- detached / tooltip：控件与状态框都是根的直接子元素，没有 inputStatusWrapper -->
<!-- horizontal-labels（FormLayout 上下文）：根 display:contents + data-layout="horizontal-labels" -->
<div class="astryx-field" data-layout="horizontal-labels">
  <div class="astryx-field__label-align"><label …>Email</label></div>
  <div class="astryx-field__input-status">
    <span class="astryx-text" data-type="supporting" data-color="secondary" id="email-desc">…</span>
    <input id="email" /><div class="astryx-field-status" data-variant="attached">…</div>
  </div>
</div>
```

- 稳定类 `astryx-field` / `astryx-field-label` + 官方 `data-*` 逐字符一致；
  `data-layout="horizontal-labels"` 只在横向标签模式输出（官方 `themeProps('field', {layout})`）。
- 内部类只用 `astryx-field__*` / `astryx-field-label__*`（`__`/`--` 形式，parity 忽略）。
- `width` 是「类 + 内联 CSS 变量」形态（官方 StyleX 动态样式编译产物）：
  `style="--astryx-field-width:200px"` + `.astryx-field--has-width { width: var(--astryx-field-width) }`。
- `inputStatusWrapper` 的 `--_field-status-overlap` 与 `:has(> [data-size="sm"])` 条件变量原样保留。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| `InputClearButton` | **已移植**（触摸命中带依赖阻塞） | Button ghost + 真实 Tooltip + 本地化 "Clear" + 官方 `isTooltipName` 规则；parity:dom 3/3、单测 8 例。触摸命中带（`ButtonHitAreaContext` / `useTouchHitArea`）前置条件见 docs/parity/Field.md |
| `labelTooltip` 的 InfoTip | **已接线** | 直接复用 `components/InfoTip`，删除 `FieldLabelInfoTip.vue`；`labelTooltip` 恢复进 parity fixtures（FieldLabel 15/15） |
| i18n | **已接线** | i18n 子系统已移植；`Field/i18n.ts` 注册本模块英文 key 并用 `useComponentTranslator`（Required/Optional/About {label}/Clear） |
| `useInputContainer` | 复用 `useClickableContainer` | 响应实际容器的挂载、替换和清理，跳过嵌套交互元素或文本选择。文本输入聚焦，弹层触发器和其它控件激活 |
| `PanelSearchInput` | 局部移植 | 官方内部件（Selector 搜索行）；Vue 版为最小实现（modality 用 window 监听简化；清除按钮用原生 button + `.astryx-input-clear-button` 主题 target），无 fixtures |
| `useDevWarning` 判定时机 | 行为差异 | 官方每次渲染判定；Vue 版挂载后 + post-flush（composables/useDevWarning 的既定语义） |
| `inputStyles` 导出形状 | 实现方式 | 官方导出 `stylex.create` 对象；Vue 版导出类名映射（声明在 `inputStyles.css`，`Field.vue` 内联同一份以满足 L3） |

## 示例

```vue
<script setup lang="ts">
import {Field} from '@syntrofic/core/Field';
import {TextInput} from '@syntrofic/core/TextInput';
import {useId} from 'vue';

const id = useId();
</script>

<template>
  <Field label="Email" description="We will never share your email" :input-id="id"
         :description-id="`${id}-desc`" is-required>
    <TextInput :input-id="id" :aria-describedby="`${id}-desc`" />
  </Field>

  <Field label="Price" :input-id="priceId" :width="200"
         :status="{type: 'error', message: 'Must be positive'}" />

  <Field label="Quantity" :input-id="qtyId" is-group-label :label-id="qtyLabelId">
    <div role="group" :aria-labelledby="qtyLabelId">…</div>
  </Field>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Field   # 34 passed（Field + FieldLabel）
node scripts/parity/parity-dom.mjs Field FieldLabel               # 34 fixtures ✅
node scripts/parity/parity-css.mjs Field                          # keys 47 · ✅ 46 · ⚠️ 1（ADR-4 动态 width）
node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json # 本目录 0 error
```
