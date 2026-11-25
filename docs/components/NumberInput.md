# Number Input

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / NumberInput · 官方源码 `NumberInput`（2160 行）

A form input for numeric values with built-in validation, min/max constraints, and step controls. Use NumberInput for quantities, measurements, percentages, and similar inputs.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text for the input (always rendered for accessibility). |
| `value` | `number \| null \| undefined` | ✅ | `` | Current value of the input. |
| `onChange` | `(value: number) => void` | ✅ | `` | Callback fired when a valid text edit commits on blur or Enter, or when a step or clear control changes the value. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size variant. |
| `isLabelHidden` | `boolean` |  | `` | Visually hide the label (still accessible to screen readers). |
| `description` | `string` |  | `` | Description text displayed between the label and input. |
| `isOptional` | `boolean` |  | `` | Whether the field is optional (mutually exclusive with isRequired). |
| `onKeyDown` | `(e: KeyboardEvent<HTMLInputElement>) => void` |  | `` | Callback fired on keydown events on the input. |
| `isRequired` | `boolean` |  | `` | Whether the field is required (mutually exclusive with isOptional). |
| `isDisabled` | `boolean` |  | `` | Whether the input is disabled. |
| `isReadOnly` | `boolean` |  | `false` | Makes the input read-only: the value is shown at full opacity and still submits with the form, but cannot be edited. Unlike isDisabled, a read-only input is not dimmed and keeps its form value. Stepping is off in every form while read-only: arrow keys, the wheel, and the number steppers. isDisabled takes precedence when both are set. |
| `disabledMessage` | `string` |  | `` | Explains why the input is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the input focusable via aria-disabled (the field becomes read-only). Use this instead of wrapping a disabled NumberInput in Tooltip. |
| `placeholder` | `string` |  | `` | Placeholder text. |
| `labelTooltip` | `string` |  | `` | Tooltip text to display in an info icon at the end of the label. |
| `startIcon` | `ReactNode \| IconType` |  | `` | Icon to display at the start of the input; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `labelIcon` | `ReactNode \| IconType` |  | `` | Icon to display before the label text; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `status` | `{type: 'error' \| 'warning' \| 'success', message?: string}` |  | `` | Validation status with optional message. Typing never shows a rejection: a typed number is complete only at commit. When Enter or blur meets text that is not a number, a fraction in an integer-only field, or any number while min is above max, the text stays in the field and the field shows its own error message in place of status. An error status with a message shows instead of that message, and the rejection is still announced and marks the field invalid. A warning or success status, or an error status without a message, never replaces it. A number outside an ordinary range clamps instead. |
| `onEntryErrorChange` | `(error: {kind: 'unreadable' \| 'fractional' \| 'outOfRange', text: string, value?: number} \| null) => void` |  | `` | Called each time the field's rejection of typed text changes, and with null when the rejection ends. A rejection starts only at Enter or blur. kind is 'unreadable' (text that is not a number), 'fractional' (a fraction when isIntegerOnly), or 'outOfRange' (any number while min is above max); text is the typed text; value is the number it names, for 'fractional' and 'outOfRange'. It also runs when an edit makes the text valid or empty, when a new value, min, max, or isIntegerOnly changes or ends the rejection, and when disabling the field drops the text, and never twice for the same rejection; it reports null when the field unmounts while a rejection stands. Pass an error status with a message to word the rejection yourself. |
| `entryErrorBehavior` | `'complete' \| 'blur-or-enter'` |  | `the nearest FormLayout's defaultEntryErrorBehavior, else 'complete'` | When the field shows its own entry error: typed text it rejects, as onEntryErrorChange reports it. It sets when the error shows, not when validation runs, so it is not React Aria's validationBehavior (native versus ARIA validation), and it never changes a caller status. A typed number is complete only at Enter or blur, so 'complete' and 'blur-or-enter' behave the same: the message, aria-invalid, the invalid styling, the announcement, and the onEntryErrorChange report appear together at Enter or blur, never while a person types, and an edit that makes the text valid or empty clears the error at once. Set it to match the other fields of a form; the field's own value wins over the nearest FormLayout's defaultEntryErrorBehavior. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip hides the message box and surfaces it in a tooltip on the status icon. |
| `min` | `number \| null` |  | `` | Minimum value allowed. A smaller entry commits at this value on blur or Enter. |
| `max` | `number \| null` |  | `` | Maximum value allowed. A larger entry commits at this value on blur or Enter. |
| `step` | `number \| null` |  | `1` | Step increment for the input. |
| `formatValue` | `(value: number) => string` |  | `` | Formats the committed value while the input is not focused. The raw numeric value is shown on focus for editing and the formatted value is exposed through aria-valuetext. |
| `isWheelEnabled` | `boolean` |  | `true` | Whether scrolling the wheel over the focused input steps the value. Disable this when page scrolling should always take priority. |
| `hasNumberSteppers` | `boolean` |  | `false` | Shows increment and decrement buttons at the end of the input on fine pointers. Hidden on coarse pointers (such as touch screens); text entry and keyboard stepping remain available. Holding a button with a mouse or a pen repeats the step and commits once, when the hold ends. |
| `units` | `string \| null` |  | `` | Units text to display at the end of the input (e.g., "%" or "GB"). |
| `isIntegerOnly` | `boolean` |  | `` | Only allow integer values (no floating point). |
| `hasClear` | `boolean` |  | `false` | Shows a clear (×) button when the input has a value. When true, the onChange callback also accepts null to signal the user cleared the input. |
| `htmlName` | `string` |  | `` | HTML name attribute for form submissions. While blur keeps rejected text, the form posts the committed number, until the person edits the text or a new value replaces it. |
| `autoComplete` | `string` |  | `` | HTML autocomplete attribute. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `hasAutoFocus` | `boolean` |  | `` | Whether to focus the input on mount. |
| `onFocus` | `(e: FocusEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the input receives focus. |
| `onBlur` | `(e: FocusEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the input loses focus. |
| `onEnter` | `() => void` |  | `` | Callback fired when the user presses the Enter key. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`numberinput`、`numberfield`、`stepper`、`spinner`、`counter`、`increment`、`decrement`、`quantity`、`numberpicker`

## Vue 用法

# NumberInput（数字输入 + 步进）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/NumberInput/) `NumberInput.tsx`（1628 行）+ `numberInputCommit.ts`（147）+ `numberParser.ts`（365）+ `NumberInput.doc.mjs`
> 一致性报告：[docs/parity/NumberInput.md](../../../../../docs/parity/NumberInput.md)

数字输入的草稿编辑模型：编辑期间保留原始文本，在 Enter/blur 提交；非法文本保留并显示拒绝；范围外 clamp；支持 min/max/step/isIntegerOnly/formatValue/units/步进按钮。

## 文件

| 文件 | 内容 |
| --- | --- |
| `NumberInput.vue` | SFC：草稿/提交/拒绝、步进、wheel、aria、wrapper |
| `NumberInput.types.ts` | `NumberInputProps` + `NumberInputEntryError` + `EntryErrorBehavior` |
| `NumberInput.numberParser.ts` / `NumberInput.numberInputCommit.ts` / `NumberInput.unicodeDigits.ts` | 官方源码逐行复刻 |
| `NumberInput.step.ts` | `getSteppedValue`/`getEffectiveStep` |
| `NumberInput.inputParts.ts` / `NumberInputSurface.vue` / `NumberInputClearButton.vue` | 本目录私有共享件 |
| `NumberInput.fixtures.ts` | parity:dom 输入（31 条） |
| `NumberInput.test.ts` | SSR + 弹步 + 提交/clamp/拒绝 + 受控/非受控 |
| `index.ts` | 导出组件与类型 |

## 受控 / 非受控

`value`（number | null）提供即受控；`defaultValue` 非受控；`update:value` 载荷 number/null（清除时 null）。

## DOM 契约

```html
<div class="astryx-number-input" data-size="md" data-status="error" data-disabled="disabled">
  <input role="spinbutton" aria-valuemin aria-valuemax aria-valuenow aria-valuetext
         inputmode="decimal" type="text" />
  <span class="astryx-number-input__units">GB</span>
  <input type="hidden" name="qty" /> <!-- formatValue 或 blur 保留草稿时 -->
  <div role="alert" aria-live="assertive">…</div>
  <div class="astryx-number-input__steppers">
    <button type="button" tabindex="-1" aria-label="Increment Qty" aria-disabled=…>…</button>
    <button type="button" tabindex="-1" aria-label="Decrement Qty" aria-disabled=…>…</button>
  </div>
</div>
```

- 步进按钮在 `(pointer: coarse)` 下 `display:none`（官方 affordance 策略）。
- 图标：`numberInput:stepperDown`（increment 旋转 180°）。

## 已登记偏差

长按重复步进未含 selection lock/contextmenu 中断；`useEntryErrorReport` 播报简化；tooltip 变体/disabledMessage 浮层已接线（w16）；i18n 固定 `'en'`；pressable 按压层未接入。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/NumberInput
node scripts/parity/parity-css.mjs NumberInput
node scripts/parity/parity-dom.mjs NumberInput
```

## 一致性

# NumberInput 一致性报告

- 官方来源：`src/NumberInput/NumberInput.tsx`（1628 行）+ `numberInputCommit.ts`（147）+ `numberParser.ts`（365）+ `NumberInput.doc.mjs`
- Vue 实现：`packages/core/src/components/NumberInput/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（长按重复步进的加速/中断语义简化）
- 覆盖：fixtures 32 条：value null/0/负数/小数、三档 size、min/max/step、isIntegerOnly、units、hasNumberSteppers（含 min/max 边界 aria-disabled）、hasClear、status 四态、statusVariant、disabled/readonly、loading、htmlName、width、autocomplete、autofocus
- 已登记偏差：
  1. **长按步进重复**：官方 STEPPER_HOLD（500ms 延迟、250ms 起每次 ×0.9、下限 50ms、selection lock、contextmenu/pointercancel 中断）→ Vue 版实现了「hold 重复 + 到边界停止」，但**未实现 selection lock、contextmenu 中断、pointer capture**。
  2. **草稿/拒绝策略**：提交边界（Enter/blur）、clamp、`EntryErrorBehavior` 的显示时机、`onEntryErrorChange` 报告已移植；官方 `useEntryErrorReport` 的 alert/播报细节简化为一个 `role=alert` live region。
  3. **statusVariant='tooltip'（已接线，w16）**：同 TextInput——可聚焦状态按钮 + `Tooltip` sibling 可见浮层；`disabledMessage` 同样用 sibling 浮层锚定容器。
4. **i18n（已接线，2026-11-25）**：`Invalid number` / `Increment {label}` / `Decrement {label}` / `Clear {label}` 走共享 translator（`generated-english/NumberInput`），`locale` 走 `useLocale()`。
  5. **numberParser/numberInputCommit**：逐行复刻官方源码（含 unicodeDigits），仅 `Locale` 类型本地化。
  6. **pressable（usePressFeedback）**：步进按钮的按压层未接入（Button 家族已有该能力；影响按压视觉，无 DOM/aria 差异）。
- hasClear 的 L2 parity 已覆盖（`clear-null` / `clear-with-value`）：清除按钮的 `tooltip="Clear"` 经 Button 输出悬空 `aria-describedby` + `<template>` 哨兵，与官方一致。
- 未覆盖：键盘 ArrowUp/Down、wheel、Enter/blur 提交、clear 回调、aria-valuenow/valuetext 由单测覆盖。

---

## locale 格式化（Wave 9）

- 官方 `NumberInput.tsx:746` 的 `useLocale()`：本仓库 `NumberInput.vue` 的 `LOCALE = 'en'`
  常量改为 `useLocale()`，可编辑文本/解析/拒绝消息使用 Provider locale。
- 静息显示保持 `String(value)`（官方 `formattedValue = formatValue?.(value) ?? String(value)`），
  即 `ar-SA` 下静息值仍是 `1234.5`——与官方一致，避免本地数字破坏表单序列化。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。