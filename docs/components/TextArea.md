# Text Area

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / TextArea · 官方源码 `TextArea`（794 行）

TextArea is a multi-line text input for collecting longer-form content like comments, descriptions, or messages. Use it when the expected input spans multiple lines. For shorter, single-line values, use TextInput.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `ref` | `React.Ref<HTMLTextAreaElement>` |  | `` | Ref forwarded to the underlying <textarea> element. |
| `label` | `string` | ✅ | `` | Label text for the textarea. Always rendered for accessibility. |
| `value` | `string` | ✅ | `` | Current value of the textarea. |
| `onChange` | `(value: string, e: ChangeEvent<HTMLTextAreaElement>) => void` |  | `` | Callback fired when the textarea value changes. |
| `changeAction` | `(value: string, e: ChangeEvent<HTMLTextAreaElement>) => void \| Promise<void>` |  | `` | Async action fired after onChange inside a React transition. Enables optimistic updates via useOptimistic. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label while keeping it accessible to screen readers. |
| `description` | `string` |  | `` | Helper text displayed between the label and textarea. |
| `isOptional` | `boolean` |  | `false` | Displays an "Optional" indicator next to the label. Mutually exclusive with isRequired. |
| `isRequired` | `boolean` |  | `false` | Displays a "Required" indicator next to the label and sets aria-required. Mutually exclusive with isOptional. |
| `isDisabled` | `boolean` |  | `false` | Disables the textarea, preventing interaction. |
| `isReadOnly` | `boolean` |  | `false` | Makes the textarea read-only: the value is shown at full opacity and still submits with the form, but cannot be edited. Unlike isDisabled, a read-only textarea is not dimmed and keeps its form value. isDisabled takes precedence when both are set. |
| `disabledMessage` | `string` |  | `` | Explains why the textarea is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the textarea focusable via aria-disabled (the field becomes read-only). Use this instead of wrapping a disabled TextArea in Tooltip, so the reason is attached to the field itself. |
| `isLoading` | `boolean` |  | `false` | Puts the textarea in a loading state, showing a spinner inside the input. |
| `placeholder` | `string` |  | `` | Placeholder text shown when the textarea is empty. |
| `rows` | `number` |  | `3` | Number of visible text rows. |
| `maxLength` | `number` |  | `` | Maximum number of characters allowed, counted as user-perceived characters: an emoji or flag sequence counts as one. When set, a character counter (current/max) is displayed inside the input container, anchored to the bottom-right beneath the text. Does not enforce the limit natively; when exceeded the counter turns red and shows a warning icon (a non-color cue), and screen-reader users hear the remaining/over-limit count announced. Consumers validating the limit should count with characterCount (exported from the package) so enforcement matches the displayed count. |
| `htmlMaxLength` | `number` |  | `` | The native `maxlength` attribute: the browser stops typing past this many UTF-16 code units (an emoji can take two or more). It is separate from `maxLength`, the soft counter of user-perceived characters: it works without the counter, and it neither shows nor changes the counter. It can stop typing before the counter reaches its limit. TextArea adds no truncation or validation of its own, so a longer controlled value stays as set. The attribute is in the server-rendered HTML, so it applies before hydration. Validate on the server too: the browser limit does not bind requests that skip the UI. |
| `status` | `{ type: 'warning' \| 'error' \| 'success'; message?: string }` |  | `` | Status indicator that applies a colored border and icon. An optional message is displayed in a floating box below the textarea. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip hides the message box and surfaces it in a tooltip on the status icon. |
| `labelTooltip` | `string` |  | `` | Tooltip text displayed in an info icon at the end of the label. |
| `startIcon` | `ReactNode \| IconType` |  | `` | Icon rendered inside the leading edge of the textarea wrapper; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `hasSpellCheck` | `boolean` |  | `true` | Enables or disables browser spell checking. |
| `hasAutoFocus` | `boolean` |  | `false` | Automatically focuses the textarea on mount. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size of the textarea, affecting internal padding. Height is controlled by rows, not size. |
| `onPaste` | `(e: ClipboardEvent<HTMLTextAreaElement>) => void` |  | `` | Callback fired when content is pasted into the textarea. |
| `htmlName` | `string` |  | `` | HTML name attribute for the textarea element, useful for form submissions. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `onFocus` | `(e: FocusEvent<HTMLTextAreaElement>) => void` |  | `` | Callback fired when the textarea receives focus. |
| `onBlur` | `(e: FocusEvent<HTMLTextAreaElement>) => void` |  | `` | Callback fired when the textarea loses focus. |
| `autoComplete` | `string` |  | `` | The native autocomplete attribute, forwarded to the textarea unchanged. Does not affect the controlled value. |
| `enterKeyHint` | `'enter' \| 'done' \| 'go' \| 'next' \| 'previous' \| 'search' \| 'send'` |  | `` | What the Return key of a touch keyboard says (the native `enterkeyhint`). iOS gives `done`, `go`, `next`, `search` and `send` their own key (a glyph on iOS 26: a checkmark, an arrow, a chevron, a magnifier, an up arrow); `enter` and `previous` keep the plain Return key. Chrome on Android (Gboard) gives every value its own key; with no hint a TextArea keeps Return. It only labels the key: what Enter does stays with your handlers. |
| `inputMode` | `'none' \| 'text' \| 'tel' \| 'url' \| 'email' \| 'numeric' \| 'decimal' \| 'search'` |  | `` | Which touch keyboard the field asks for (the native `inputmode`) without changing what it accepts: `numeric` brings up the number pad, `decimal` the decimal pad, `tel` the phone pad, `search` the web-search keyboard (whose Return key reads Go on iOS even with `enterKeyHint="search"`). |
| `autoCapitalize` | `'off' \| 'none' \| 'on' \| 'sentences' \| 'words' \| 'characters'` |  | `` | When a touch keyboard capitalizes as you type (the native `autocapitalize`). Unset, iOS capitalizes sentences. `off` and `none` never capitalize; `on` and `sentences` capitalize each sentence. |
| `hasAutoCorrect` | `boolean` |  | `` | Whether a touch keyboard corrects words as you type (the native `autocorrect`). Unset, the browser decides; turn it off for usernames, codes and other values that are not words. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`textarea`、`textfield`、`multiline`、`comment`、`message`、`autoresize`、`autosize`、`charlimit`

## Vue 用法

# TextArea（多行文本输入）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/TextArea/) `src/TextArea/TextArea.tsx`（776 行）+ `TextArea.doc.mjs`
> 一致性报告：[docs/parity/TextArea.md](../../../../../docs/parity/TextArea.md)

Field 组合的多行文本输入：`<textarea>` 自带内部 padding，图标/状态/计数器为绝对定位 overlay（保留原生 resize 把手在真实右下角）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TextArea.vue` | SFC：wrapper/textarea/startIcon/endSlot/counter |
| `TextArea.types.ts` | `TextAreaProps` + 共享类型 |
| `TextArea.inputParts.ts` | 同 TextInput 的私有共享件（各目录一份，契约要求） |
| `TextAreaSurface.vue` | Field 外壳接线 |
| `TextArea.fixtures.ts` | parity:dom 输入（30 条） |
| `TextArea.test.ts` | SSR + 计数器 + 受控/非受控 + 交互 |
| `index.ts` | 导出组件与类型 |

## 受控 / 非受控

同 TextInput：`value` 提供即受控（`v-model:value`），`defaultValue` 非受控；`update:value` + `change`；官方 `onChange(value, e)` prop 兼容。

## DOM 契约

- `.astryx-text-area`（wrapper，内部 padding 变量 `--_textarea-inline-padding`）+ `data-size`/`data-status`/`data-disabled`/`data-readonly`；
- `<textarea>` 带 id/name/aria/trait 属性；`.astryx-text-area__textarea` 为内部类；
- 角色 overlay：起止图标槽、Spinner、状态图标、字符计数器（`{count}/{limit}`；超限有 warning 图标与 `aria-invalid`）。

## 已登记偏差

同 TextInput：tooltip 变体（可聚焦按钮 + 可见浮层）与 disabledMessage tooltip 已接线（w16）；i18n 已接线（`TextArea.generated` 英文回退：计数器 `@astryx.textArea.counter`、error `@astryx.field.errorFallback`）；跨阈值 live region 播报（`charactersRemaining/OverLimit`）未移植。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/TextArea
node scripts/parity/parity-css.mjs TextArea
node scripts/parity/parity-dom.mjs TextArea
```

## 一致性

# TextArea 一致性报告

- 官方来源：`src/TextArea/TextArea.tsx`（776 行）+ `TextArea.doc.mjs`；依赖 `Field`、`inputStyles.stylex.ts`、`Icon`、`Spinner`、`characterCount`
- Vue 实现：`packages/core/src/components/TextArea/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（tooltip 变体与 disabledMessage 的可见浮层已接线（w16））
- 覆盖：fixtures 29 条：size 三档、rows、status 四态、statusVariant attached/detached、disabled/readonly、required/optional、label 隐藏、description、placeholder、maxLength 计数器四态（under/near/over/0 上限）、htmlMaxLength、spellcheck、width、键盘 trait、autocomplete、htmlName、autofocus、isLoading
- 已登记偏差：
  1. **statusVariant='tooltip'（已接线，w16）**：同 TextInput——可聚焦状态按钮 + `Tooltip` sibling 浮层（hover/焦点/tap 打开）。
  2. **disabledMessage tooltip（已接线，w16）**：`Tooltip` sibling 锚定输入容器，禁用时 hover/焦点显示文案。
  3. **i18n**：已接线。`registerEnglishFallback(TextArea.generated)` + `useComponentTranslator()`；计数器 `t('@astryx.textArea.counter', {count, limit})`（ICU `{count, number}/{limit, number}`）、error 隐藏文案 `t('@astryx.field.errorFallback')`。`@astryx.textArea.charactersRemaining/OverLimit` 属 live-region 播报（见下条，均无可见 DOM）。无 Provider 时英文回退。
  4. **useAnnounce 字符计数播报**：跨入 near/over 阈值时的 live region 播报未移植（`role=alert` 的报错区仍在）；纯无障碍增强，无 DOM 差异。
  5. **characterCount**：本目录内以 `Intl.Segmenter(grapheme)` 复刻官方 `utils/characters.ts` 语义（共享 utils 落地后改 import）。
- 未覆盖：无（v-model:value、enterKeyHint/IME、paste、counter aria-invalid 由单测覆盖）。


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：30/30 fixtures ❌「尺寸不符」，官方 800×94 而 Vue 800×56（`rows=5` 时 134 vs 56）。

**根因**：Vue 的 `.astryx-text-area` 包装盒误加了 Field 共享单行盒的定高类
`astryx-field-input__box--size-{size}`（= 官方 `inputRowSizeStyles`，只给单行输入用），把多行
textarea 的容器钉死在 28/32/36px；官方 TextArea 只应用 `inputWrapperStyles.base + textField +
styles.wrapper`（wrapper 是「裸定位上下文」，padding 归零，**不应用**单行定高）。

**修法**：`TextArea.vue` `wrapperClass` 去掉 `astryx-field-input__box--size-*`，尺寸内边距仍由
`.astryx-text-area__textarea--size-*` 承担（与官方 textareaSizeStyles 一致）。

**修复后**：30/30 ✅、最大差异率 0.000%。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。