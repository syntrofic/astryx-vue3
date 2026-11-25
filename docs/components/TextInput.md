# Text Input

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / TextInput · 官方源码 `TextInput`（660 行）

TextInput collects short-form text like names, emails, or search queries. Use it for single-line values where the expected input is brief. Pair it with validation status to guide users through required or formatted fields.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | `'text' \| 'password' \| 'email' \| 'search' \| 'tel' \| 'url'` |  | `'text'` | The HTML input type. `email`, `tel` and `url` also bring up the matching touch keyboard (email, phone pad, URL); `search` makes the field a search box (pair it with `enterKeyHint="search"` for a Search key on iOS; Chrome on Android shows one for `type="search"` alone). |
| `label` | `string` | ✅ | `` | Label text for the input: always rendered for accessibility. |
| `value` | `string` | ✅ | `` | Current value of the input. |
| `onChange` | `(value: string, e: ChangeEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the input value changes. |
| `changeAction` | `(value: string, e: ChangeEvent<HTMLInputElement>) => void \| Promise<void>` |  | `` | Async action fired after onChange (if not prevented). Triggers optimistic update and shows a loading spinner while pending. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size variant of the input. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label while keeping it accessible to screen readers. |
| `description` | `string` |  | `` | Description text displayed between the label and input. |
| `isOptional` | `boolean` |  | `false` | Displays an "Optional" indicator next to the label. Mutually exclusive with isRequired. |
| `isRequired` | `boolean` |  | `false` | Displays a "Required" indicator next to the label and sets aria-required. Mutually exclusive with isOptional. |
| `onEnter` | `() => void` |  | `` | Callback fired when the user presses the Enter key. IME-safe: Enter used to commit a Japanese/Chinese/Korean conversion does not fire it. |
| `onKeyDown` | `(e: KeyboardEvent<HTMLInputElement>) => void` |  | `` | Callback fired on keydown events on the input. |
| `isDisabled` | `boolean` |  | `false` | Disables the input, preventing interaction and dimming the element. |
| `isReadOnly` | `boolean` |  | `false` | Makes the input read-only: the value is shown at full opacity and still submits with the form, but cannot be edited. Unlike isDisabled, a read-only input is not dimmed and keeps its form value. isDisabled takes precedence when both are set. |
| `disabledMessage` | `string` |  | `` | Explains why the input is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the input focusable via aria-disabled (the field becomes read-only). Use this instead of wrapping a disabled TextInput in Tooltip, so the reason is attached to the field itself. |
| `isLoading` | `boolean` |  | `false` | Puts the input in a loading state, showing a spinner and setting aria-busy. |
| `placeholder` | `string` |  | `` | Placeholder text shown when the input is empty. |
| `labelTooltip` | `string` |  | `` | Tooltip text displayed in an info icon at the end of the label. |
| `startIcon` | `ReactNode \| IconType` |  | `` | Icon displayed at the start of the input; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `status` | `{type: 'error' \| 'warning' \| 'success', message?: string}` |  | `` | Validation status: applies a colored border and status icon. If message is provided, displays a floating message below the input. Error type also sets aria-invalid. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip hides the message box and surfaces it in a tooltip on the status icon. |
| `hasClear` | `boolean` |  | `false` | Shows a clear (×) button when the input has a value. Clicking it clears the value and returns focus to the input. |
| `hasAutoFocus` | `boolean` |  | `false` | Automatically focuses the input on mount. |
| `htmlName` | `string` |  | `` | The HTML name attribute for the input, useful for form submissions. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. Without a width the field can shrink with its row, so a filter bar never overflows; use `<HStack wrap="wrap">` when the controls should move to a second line instead. |
| `autoComplete` | `string` |  | `` | The native autocomplete attribute, forwarded to the input unchanged. Does not affect the controlled value. It is also how AutoFill knows what a field holds: tag sign-in, address and payment fields (`username`, `new-password`, `one-time-code`, `email`, `tel`, `street-address`, …). |
| `enterKeyHint` | `'enter' \| 'done' \| 'go' \| 'next' \| 'previous' \| 'search' \| 'send'` |  | `` | What the Return key of a touch keyboard says (the native `enterkeyhint`). iOS gives `done`, `go`, `next`, `search` and `send` their own key (a glyph on iOS 26: a checkmark, an arrow, a chevron, a magnifier, an up arrow); `enter` and `previous` keep the plain Return key. Chrome on Android (Gboard) gives every value its own key, `enter` and `previous` included; with no hint the key reads Next while another field follows, and a `type="url"` field shows Next instead of `go` while another field follows. It only labels the key: what Enter does stays with your handlers. |
| `inputMode` | `'none' \| 'text' \| 'tel' \| 'url' \| 'email' \| 'numeric' \| 'decimal' \| 'search'` |  | `` | Which touch keyboard the field asks for (the native `inputmode`) without changing what it accepts: `numeric` brings up the number pad, `decimal` the decimal pad, `tel` the phone pad, `search` the web-search keyboard (whose Return key reads Go on iOS even with `enterKeyHint="search"`; Chrome on Android shows the Enter key for `inputMode="search"` alone). |
| `autoCapitalize` | `'off' \| 'none' \| 'on' \| 'sentences' \| 'words' \| 'characters'` |  | `` | When a touch keyboard capitalizes as you type (the native `autocapitalize`). Unset, iOS capitalizes sentences, except in a URL field. `off` and `none` never capitalize; `on` and `sentences` capitalize each sentence. |
| `hasAutoCorrect` | `boolean` |  | `` | Whether a touch keyboard corrects words as you type (the native `autocorrect`). Unset, the browser decides; turn it off for usernames, codes and other values that are not words. |
| `hasSpellCheck` | `boolean` |  | `` | Whether misspelled words are underlined (the native `spellcheck`). Unset, the browser decides. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`textinput`、`textfield`、`input`、`search`、`clearable`、`prefix`、`suffix`、`adornment`、`validation`

## Vue 用法

# TextInput（单行文本输入）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/TextInput/) `src/TextInput/TextInput.tsx`（641 行）+ `TextInput.doc.mjs`
> 依赖：`Field`（并行代理落地，无 FieldContext：连线全走 props）、`Field/inputStyles.css`、`Tip`/`Icon`/`Spinner`/`VisuallyHidden`/`Button`
> 一致性报告：[docs/parity/TextInput.md](../../../../../docs/parity/TextInput.md)

Field 组合的单行文本输入：label/description/status 外壳 + 可视控制盒 `.astryx-text-input` + 原生 `<input>`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TextInput.vue` | SFC：状态/aria/busy/clear/startIcon、wrapper + input |
| `TextInput.types.ts` | `TextInputProps` + Field 家族共享类型投影 + `textEntryTraitAttributes` |
| `TextInput.inputParts.ts` | `getInputARIA`/`joinAriaIDs`/`withholdCallerHandlers`/`isImeKeyEvent`/`useInputContainer` |
| `TextInputSurface.vue` | 有 Field 盒子时包 `Field`，否则直接渲染控件 |
| `TextInputClearButton.vue` | 清除按钮（ghost sm icon-only `Button` + `.astryx-input-clear-icon`） |
| `TextInput.fixtures.ts` | parity:dom 输入（34 条） |
| `TextInput.test.ts` | SSR + 枚举 + 受控/非受控 + 交互 |
| `index.ts` | 导出组件与类型 |

## 受控 / 非受控

```vue
<!-- 受控（value 提供即受控，以 prop 为准） -->
<TextInput label="Name" :value="name" @update:value="name = $event" />
<TextInput label="Name" v-model:value="name" />

<!-- 非受控（defaultValue 初始值） -->
<TextInput label="Name" default-value="Ada" @update:value="onChange" />
```

`update:value` 载荷为字符串；`change` 载荷 `(value, event)`；官方 `onChange(value, e)` 也作为 prop 支持。

## DOM 契约

```html
<div class="astryx-field">
  <label class="astryx-field-label" for="ID">Name</label>
  <div class="astryx-field__input-status"> <!-- 内部类；Field 提供 -->
    <div class="astryx-text-input" data-size="md" data-status="error" data-disabled="disabled" data-readonly="readonly">
      <input id="ID" type="text" aria-describedby="…" aria-invalid="true" … />
      <span class="astryx-icon astryx-input-status-icon" data-size="md" data-status="error" data-color="error">…</span>
    </div>
    <div class="astryx-field-status" data-type="error" data-variant="attached">Bad</div>
  </div>
</div>
```

- 稳定类/属性：`.astryx-text-input` + `data-size`（始终）、`data-status`/`data-disabled`/`data-readonly`（仅对应值存在时）；状态图标 target 类 `.astryx-input-status-icon` + `data-status`。
- 共享盒子样式来自 `Field/inputStyles.css`（`.astryx-field-input__*` 内部类，L2 忽略）。

## 已登记偏差（详见 parity 文档）

- `statusVariant='tooltip'`：已接线（w16）——状态图标改为可聚焦 `<button>` + `Tooltip` sibling 浮层（hover/焦点/触摸 tap 打开），`aria-describedby` 指向浮层；
- `disabledMessage`：已接线（w16）——`Tooltip` sibling 锚定输入容器，禁用时 hover/焦点显示文案；
- i18n 已接线（`TextInput.generated` 英文回退）：清除按钮 `t('@astryx.textInput.clearLabel', {label})`、error 隐藏文案 `t('@astryx.field.errorFallback')`；无 Provider 时英文；
- 「点击 wrapper 聚焦」用简化的嵌套交互判定（官方 `useClickableContainer` 协议）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/TextInput
node scripts/parity/parity-css.mjs TextInput
node scripts/parity/parity-dom.mjs TextInput
```

## 一致性

# TextInput 一致性报告

- 官方来源：`src/TextInput/TextInput.tsx`（641 行）+ `TextInput.doc.mjs`；依赖 `Field`（无 FieldContext，连线全走 props）、`Field/inputStyles.stylex.ts`、`useInputContainer`、`useInputStatusIcon`、`InputClearButton`、`textEntryTraits`、`Tooltip`、`Spinner`、`VisuallyHidden`
- Vue 实现：`packages/core/src/components/TextInput/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（`statusVariant='tooltip'` 与 disabledMessage 的可见浮层已接线（w16）；清除按钮 tooltip 已随 Button 接线完成）
- 覆盖：fixtures 35 条：6 种 type、3 种 size、4 种 status（含无 message 的 error fallback）、statusVariant attached/detached、disabled/readonly、required/optional、label 隐藏、description、placeholder、width、isLoading、键盘 trait、autocomplete、spellcheck、htmlName、autofocus。`hasClear` 两条（`clear-empty` / `clear-with-value`）：清除按钮经 Button 的 `tooltip="Clear"` 输出悬空 `aria-describedby` + 惰性 `<template>` 哨兵，L2 归一化后与官方一致（w9-button-tooltip）；清除行为（渲染条件/回调）另由单测覆盖。
- 已登记偏差：
1. **statusVariant='tooltip'（已接线，w16）**：可聚焦 `<button>` 状态按钮 + `Tooltip` sibling 浮层；
   打开方式为 hover / 键盘焦点 / 触摸 tap（由 Tooltip 自身处理），`aria-describedby` 指向浮层 id；
   关闭态不新增元素（Layer 仅在 open 时渲染），parity fixtures 不含该分支。
2. **disabledMessage tooltip（已接线，w16）**：`Tooltip` sibling 锚定输入容器，禁用时 hover / 焦点显示文案；
   `aria-describedby` 由 Tooltip 写到容器（官方落在视觉隐藏 trigger），行为一致、DOM 连线略有差异。
  3. **i18n**：已接线。`registerEnglishFallback(TextInput.generated)` + `useComponentTranslator()`；清除按钮 `t('@astryx.textInput.clearLabel', {label})`、无 message 的 error 隐藏文案 `t('@astryx.field.errorFallback')` = "Invalid value"。无 Provider 时英文回退，DOM 不变。
  4. **useMobileKeyboard**：未移植（触摸设备聚焦时滚动到视野）；无 DOM/aria 影响。
  5. **changeAction 乐观值**：用本地 pending 状态表达 busy；官方 `useOptimistic/useTransition` 的调度差异不影响 SSR/DOM。
  6. **InputGroup / horizontal-labels**：走官方 `useFieldInputStyling` 的 `hasFieldBox` 判定；InputGroup 落地后可自动生效（尚未有集成测试）。
- 未覆盖：hasClear 的 L2 parity（见上）；其余受控/非受控、v-model:value、clear、IME Enter 守卫、Enter/EnterKeyHint 由单测覆盖。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- **现象**：`parity:visual:states` 中 hover/active 全部「交互计划不可比」（Vue 侧命中元素与目标
  身份不一致）、focus-visible 差 14–29%。真机影响：客户端挂载后 Field 根丢失 `.astryx-field`，
  主题/消费者按稳定类覆写的样式失效。
- **根因**：`useFieldInputStyling` 的 `container` 总是输出 `className: undefined`，经
  `v-bind="fieldProps"` 落到 Field 根；`className` ∈ HTMLElement 被 Vue 当 DOM prop 写回
  （`el.className = ''`），把已合并的稳定类清空。SSR 不受影响 → 首帧 L5 全绿。
- **修法**：① `Field/fieldParts.ts` 的 `container` 只输出有值的键；② Field 显式声明
  `className` prop（`FieldProps.className`）并与 `themeProps('field')`/内部修饰类合并。
  本组件的 Field 组合点（`fieldProps` 里的 `className`）自动生效，无需再删键。
- **验证**：L5 交互态本组件全部 ✅；新增单测「客户端挂载保留 .astryx-field」+「containerClassName
  与稳定类合并」。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。