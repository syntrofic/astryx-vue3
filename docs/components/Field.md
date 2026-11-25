# Field

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Field · 官方源码 `Field`（2547 行）

Low-level form field wrapper for custom controls that need a label, description, and optional/required indicators.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text for the field (always rendered for accessibility). |
| `inputID` | `string` | ✅ | `` | ID for the input element (used for the label htmlFor attribute). |
| `labelID` | `string` |  | `` | ID applied to the label element itself for group accessibility. |
| `isGroupLabel` | `boolean` |  | `false` | Renders the label as a span for control groups (radiogroup, checkbox list). |
| `children` | `ReactNode` | ✅ | `` | The input or control to render. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hide the label (still accessible to screen readers). |
| `isDisabled` | `boolean` |  | `false` | Whether the associated input is disabled. Propagates disabled styling to the label. |
| `description` | `string` |  | `` | Description text displayed between the label and input. |
| `descriptionID` | `string` |  | `` | ID for the description element (use for aria-describedby on the input). |
| `isOptional` | `boolean` |  | `false` | Whether the field is optional (mutually exclusive with isRequired). |
| `isRequired` | `boolean` |  | `false` | Whether the field is required (mutually exclusive with isOptional). |
| `labelIcon` | `ReactNode \| IconType` |  | `` | Icon to display before the label text; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `labelTooltip` | `string` |  | `` | Help text for an info button after the label, named "About {label}". Hover and keyboard focus preview it; a tap, click, Enter, or Space opens it and never focuses or toggles the control. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string, messageID?: string}` |  | `` | Status indicator with type and optional message. When message is set, displays a colored status box. messageID is for wiring aria-describedby on the input. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How status feedback is placed. Attached overlaps an eligible opaque, bordered, fixed-height control; detached renders a message below custom or non-bordered controls; tooltip leaves the visible affordance to the wrapped input and announces its message without a FieldStatus box. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. Prefer this over setting width via xstyle/className/style, which only size the inner control box. Without a width, a row can shrink the whole field below the natural width of its control, so filter bars shrink instead of overflowing. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the root element. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name(s) appended to the root element. Prefer xstyle for StyleX deduplication. |
| `style` | `React.CSSProperties` |  | `` | Inline styles applied to the root element. Takes priority over StyleX inline styles. |

**关键词**：`field`、`formfield`、`formgroup`、`formcontrol`、`label`、`input`、`required`、`optional`、`helpertext`、`hint`

## Vue 用法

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
| `useInputContainer.ts` | 输入外壳点击聚焦/激活子控件（官方 hooks 子集） |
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
| `labelIcon?: ReactNode \| IconType` | `labelIcon?: string \| Component` | 语义名字符串 → `<Icon size="sm" color="inherit">`；VNode 图标暂不支持（登记偏差） |
| `description?: ReactNode` | `description?: string` | 字符串（富节点暂不支持，登记偏差） |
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
| `useInputContainer` | TEMP-PENDING 共享 hooks | 官方基于 `useClickableContainer`（safeUrl / 按压反馈 / press box）；Vue 版实现必要子集（嵌套交互元素判定 + 焦点转发 + `data-pressable-container` 挂载后写入） |
| `description` 类型 | 类型收窄 | 官方 `ReactNode`；Vue 版 `string`（富节点描述由调用方用插槽组合） |
| `labelIcon` 的 VNode | 类型收窄 | 官方 `ReactNode \| IconType`；Vue 版 `string \| Component` |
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

## 一致性

# Field 一致性报告

- 官方来源：`packages/core/src/Field/Field.tsx`（363 行）+ `FieldLabel.tsx`（393 行）+
  `fieldParts.ts`（174 行）+ `textEntryTraits.ts`（116 行）+ `fieldStatusPlacement.ts`（18 行）+
  `types.ts`（40 行）+ `inputStyles.stylex.ts`（274 行）+ `inputDisabledFocus.ts`（104 行）+
  `InputClearButton.tsx`（192 行）+ `PanelSearchInput.tsx`（312 行）+ `Field.doc.mjs`
- Vue 实现：`packages/core/src/components/Field/`
- 结论：DOM ✅（Field 24 fixtures + FieldLabel 15 + InputClearButton 3）/ 样式 ✅（keys 47 ·
  ✅ 46 · ⚠️ 1 已批准 ADR-4 模式）/ 行为 ✅（Field 21 + FieldLabel 16 + InputClearButton 8 用例；
  InputClearButton 的触摸命中带已接线，见偏差 1）
- 覆盖：fixtures 24 条，覆盖默认 / description（显式 id + 派生 id）/ required / optional /
  optional+required 并存 / disabled / labelHidden / labelHidden+description / labelIcon /
  group label / status attached（error、warning）/ status detached（error、success）/
  status tooltip / 显式 messageID / 无 message 的 status / width(number、%、rem) /
  required+description+status 组合 / labelTooltip×2（真实 InfoTip）。
- 已登记偏差：
  1. **`InputClearButton` 已移植（本条已清）**：新增 `Field/InputClearButton.vue` /
     `InputClearButton.types.ts` / `InputClearButton.fixtures.ts` / `InputClearButton.test.ts`，
     从 `Field/index.ts` 导出（与官方导出集合一致）。实现：Button ghost/sm/icon-only +
     `.astryx-input-clear-button` 主题 target（`height:20px; flex-shrink:0` 声明在本组件
     SFC，inputStyles.css 的共享副本保留）+ `.astryx-input-clear-icon` 图标 target +
     `useFieldTranslator` 的 `@astryx.inputClearButton.tooltip`（"Clear"）+ 真实
     `components/Tooltip`（sibling 模式，hover/focus/Escape/外部按下）+ 官方
     `isTooltipName` 规则（tooltip 文案 === 可访问名时省略 `aria-describedby`）+
     非触摸 pointerdown 的 `preventDefault` 语义。parity:dom 3/3、单测 8 例。
     **触摸命中带已接线（W11-hitArea，2026-11-25）**：`Button/buttonHitArea.ts` →
     `composables/buttonHitArea.ts`（InjectionKey + `provideButtonHitArea`）；
     `InputClearButton.vue` 提供 `CLEAR_BUTTON_HIT_AREA`（`PART_REACH=2` +
     `clearButtonGrowth` 对 field 其它部件 `clampedHitInsets`），Button 经
     `useButtonHitAreaOptions()` + 根元素 `useHitAreaWatch` 消费。见
     `docs/parity/composables.md` §5。
  2. **`labelTooltip` 的 InfoTip 已接线（本条已清）**：`FieldLabel` 直接复用已落地的
     `components/InfoTip`（Tooltip + Layer），删除最小等价物 `FieldLabelInfoTip.vue`；
     `labelTooltip` 分支恢复进 parity fixtures（FieldLabel 15/15、Field 24/24）。
     隐藏 label 时用内部类 `astryx-field-label__info-tip--hidden` 承接官方 `styles.infoTipHidden`
     （`:focus-visible` 回到文档流）。
  3. **`PanelSearchInput` 局部移植**：官方内部件（Selector 搜索行）。Vue 版实现官方 DOM 骨架与
     全部官方 styles（parity:css 的 `wrapper/field/fieldKeyboardFocus/icon/input` entries ✅），
     modality 判定用 window 监听简化、清除按钮用原生 button + 主题 target 类；无 fixtures
     （非公开导出）。
  4. **`inputStyles` 导出形状**：官方 `stylex.create` 对象 → Vue 类名映射（`inputStyles.ts`），
     声明在 `inputStyles.css`；`Field.vue` 内联同一份声明以满足 parity:css 的「只读组件目录
     `.vue`」限制（单测有同步守卫）。
  5. **`useInputContainer` 子集**：官方基于 `useClickableContainer`（safeUrl / 按压反馈 /
     `data-pressable-container` 挂载后写入）；Vue 版实现嵌套交互元素判定 + focus/click 转发。
  6. **`useDevWarning` 时机**：官方每次渲染判定；Vue 版挂载后 + post-flush（composables 既定语义）。
  7. **类型收窄**：`description` 官方 `ReactNode` → Vue `string`；`labelIcon` 官方
     `ReactNode | IconType` → Vue `string | Component`（VNode 图标暂不支持）。
  8. **无 FieldContext（澄清）**：官方没有 FieldContext；id/aria 连线全部是显式 props
     （`inputID` / `labelID` / `descriptionID` / `status.messageID`），子控件只 inject
     `FormLayoutContext` / `InputGroupContext`。Vue 版完全照此，未发明 context。
- 未覆盖：
  - `InputClearButton` 触摸命中带的真机（WebKit 邻近点击）验证（实现/单测已就位，见偏差 1）。
  - `useInputContainer` 的按压反馈/`data-pressable-container` 完整时机（共享
    `useClickableContainer` 子集，见偏差 5）。
  - `description` 富节点（Vue 类型收窄为 string，见偏差 7）。
  - `xstyle` 与 `className`/`style` 在官方 `mergeProps` 中的覆盖顺序：单测覆盖了「xstyle 合并 +
    调用方 style 覆盖」的行为，parity fixtures 禁止 `xstyle`（不可 JSON 化）。
- L3 ⚠️ 说明：`width` entry 的官方值是动态函数样式 `width`，Vue 版按 ADR-4 编译形态
  （`class` 规则 `width: var(--astryx-field-width)` + 内联变量）实现，parity:css 判为已批准模式。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/Field
  node scripts/parity/parity-dom.mjs Field          # Field 24/24 · FieldLabel 15/15 · InputClearButton 3/3
  node scripts/parity/parity-css.mjs Field
  ```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**InputClearButton（3/3 fixtures 全部「尺寸不符」20×20 vs 28×28）**

- **根因**：官方 `styles.button`（height:20px、flex-shrink:0）作为 Button 的 xstyle 最后应用；Vue 侧
  `.astryx-input-clear-button`(0,1,0) 被 Button 的
  `.astryx-button--icon-only[data-size='sm'] { height: var(--size-element-sm) }`(0,2,0) 反压 → 28px。
- **修法**：`InputClearButton.vue` 改为 `.astryx-button.astryx-input-clear-button[data-size]`(0,3,0)。
- **修复后**：3/3 ✅、最大差异率 0.000%。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- **现象**：`parity:visual:states` 的 TextInput 104 条失败：hover/active 全部「交互计划不可比」、
  focus-visible 差 14–29%；真机上客户端挂载后 Field 根丢失 `.astryx-field`，主题/消费者按稳定类
  覆写的样式失效。
- **根因**：`useFieldInputStyling` 的 `container` 总是输出 `{xstyle: undefined, className: undefined,
  style: undefined}`，经 `v-bind="fieldProps"` 落到 Field 根。`className` ∈ HTMLElement 被 Vue
  当作 DOM prop 走 `patchDOMProp`：`value == null && typeof el[key] === 'string'` → `el.className = ''`
  → 已合并的 `astryx-field` / `astryx-field--with-gap` 被清空。SSR 不 patch DOM → 首帧 L5 全绿。
- **修法**：
  1. `fieldParts.ts` 的 `container` 只输出有值的键（`xstyle`/`className`/`style` 各自判空）；
  2. `Field.vue` 显式声明 `className` prop（`FieldProps.className`，官方 `BaseProps` 的 className），
     与 `themeProps('field')` 稳定类、`astryx-field--with-gap`/`--has-width` 用数组（类）合并；
     `horizontal-labels` 分支同样合并。声明为 prop 后 `className` 不再走 attrs 的 DOM prop alias。
- **覆盖**：所有经 `useFieldInputStyling` 的控件（TextInput / TextArea / NumberInput / TimeInput /
  DateRangeInput / DateTimeInput 等）自动受益（它们的 `fieldProps` 仍带 `className: undefined`，
  但已由 Field 接管合并）。
- **验证**：L5 交互态 TextInput 104 ❌ → 0 ❌（141 条：105 ✅ / 36 ➖）；新增单测
  「客户端挂载保留 `.astryx-field`」与「containerClassName 与稳定类合并」（TextInput.test.ts），
  Field 侧另有 className 合并用例。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。