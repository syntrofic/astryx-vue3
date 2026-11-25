# Time Input

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / TimeInput · 官方源码 `TimeInput`（2600 行）

TimeInput uses a browser/OS time picker on coarse pointers by default and Astryx's typed field on fine pointers. It converts values to a standard format and supports arrow-key adjustment on the typed surface. Use it in forms, scheduling flows, or any interface where users need to select a specific time.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text for the input (required for accessibility). |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label while keeping it accessible to screen readers. |
| `description` | `string` |  | `` | Description text displayed between the label and input. |
| `isOptional` | `boolean` |  | `false` | Shows an "(optional)" indicator next to the label. Mutually exclusive with isRequired. |
| `isRequired` | `boolean` |  | `false` | Marks the field as required and sets aria-required. Mutually exclusive with isOptional. |
| `isDisabled` | `boolean` |  | `false` | Disables the input and suppresses interactions. The input stays focusable and exposes `aria-disabled`. |
| `disabledMessage` | `string` |  | `` | Explains why the input is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and describes the input (activation stays blocked). Use this instead of wrapping a disabled TimeInput in Tooltip. |
| `value` | `ISOTimeString` |  | `` | Controlled time value in ISO format (HH:MM or HH:MM:SS). |
| `onChange` | `(value: ISOTimeString \| undefined) => void` |  | `` | Callback fired when the time changes. Receives undefined when the input is cleared. |
| `changeAction` | `(value: ISOTimeString \| undefined) => void \| Promise<void>` |  | `` | Async action fired after onChange. Wrapped in a React transition to provide optimistic UI; triggers the loading spinner while pending. |
| `isLoading` | `boolean` |  | `false` | Puts the input into a loading state, displaying a spinner. |
| `min` | `ISOTimeString` |  | `` | Minimum selectable time in ISO format. Values outside the range are rejected. |
| `max` | `ISOTimeString` |  | `` | Maximum selectable time in ISO format. Values outside the range are rejected. |
| `hasSeconds` | `boolean` |  | `false` | Includes seconds in the time display and parsing. |
| `hasClear` | `boolean` |  | `false` | Shows a clear button when a value is set and the input is not disabled. |
| `hourFormat` | `'12h' \| '24h'` |  | `the locale's hour cycle` | Controls the display format. '12h' shows the locale's day period (e.g. '2:30 PM', '오후 2:30'); '24h' uses 24-hour notation (e.g. '14:30'). When unset, follows the InternationalizationProvider locale's hour cycle: en-US reads 12-hour, en-GB and de-DE read 24-hour. To honor a person's own preference, pass it on the locale tag (e.g. 'en-US-u-hc-h23') rather than per field. |
| `increment` | `number` |  | `1` | Number of minutes to add or subtract when the user presses the up or down arrow key. Steps are whole minutes; a fractional value leaves the time unchanged. |
| `presentation` | `'text-input' \| 'popover' \| 'bottom-sheet' \| 'native' \| 'adaptive-bottom-sheet' \| 'adaptive-native'` |  | `'adaptive-native'` | Which surface selects the time. 'adaptive-native' (the default) uses Astryx's typed field on a fine pointer and the browser/OS input type=time on a coarse pointer — except hasSeconds or increment other than 1, which retain the typed field because iOS has no seconds wheel and treats step as validation rather than picker cadence; 'native' always uses the browser/OS control with no Astryx fallback; 'adaptive-bottom-sheet' uses the typed field on a fine pointer and Astryx's bottom-sheet time wheels on a coarse pointer; 'bottom-sheet' forces the wheels on every pointer; 'text-input' (like 'popover', which has no distinct TimeInput surface) keeps only the typed field. Native mode forwards min/max and enforces them on commit. hourFormat formats the closed value; the open OS picker follows the device locale. |
| `nativePicker` | `'touch' \| 'always' \| 'never'` |  | `'touch'` | Deprecated: use presentation ('touch' = 'adaptive-native', 'always' = 'native', 'never' = 'text-input'). Still works exactly as released; presentation wins when both are set. |
| `placeholder` | `string` |  | `'Select a time'` | Placeholder text shown when no time is selected. When the input is focused and empty, a format hint overrides this text. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Controls the height of the input element. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Status indicator that colors the border and displays an icon. When a message is provided it is rendered below the input. A typed time the field rejects, and a native edit outside min or max, show the field's own error message instead; an error status with a message shows in its place, and the rejection is still announced. A warning or success never replaces a rejection. |
| `onEntryErrorChange` | `(error: {kind: 'unreadable' \| 'outOfRange', text: string, value?: ISOTimeString} \| null) => void` |  | `` | Called each time the field's rejection of typed text changes, and with null when the rejection ends. kind is 'unreadable' (text that is not a time) or 'outOfRange' (a time before min or after max); text is the typed text; value is the ISO time the text names, for 'outOfRange'. Under entryErrorBehavior 'complete', a rejection shows once the typed time is complete (in 12-hour text, with its day period unless the hour reads 0 or 13–23), or at Enter or blur; under 'blur-or-enter', only at Enter or blur. Rejected text stays in the field. It also runs when a new min, max, or value, or disabling the field, changes the rejection, never twice for the same rejection, and with null when the field unmounts while a rejection stands. The native and bottom-sheet surfaces take no typed text, so they never report. |
| `entryErrorBehavior` | `'complete' \| 'blur-or-enter'` |  | `the nearest FormLayout's defaultEntryErrorBehavior, else 'complete'` | When the field shows its own entry error: a typed time it rejects, as onEntryErrorChange reports it, or a native edit outside min or max. It sets when the error shows, not when validation runs, so it is not React Aria's validationBehavior (native versus ARIA validation), and it never changes a caller status. 'complete' shows a complete typed time outside min or max, and a native edit outside them, at once, and other rejected text at Enter or blur. 'blur-or-enter' holds every rejection until Enter or blur: the message, aria-invalid, the invalid styling, the announcement, and the onEntryErrorChange report then appear together. Under both values, an edit the field accepts or empties clears the error at once; under 'blur-or-enter', an edit that leaves the entry wrong keeps the shown error until the next Enter or blur. The field's own value wins over the nearest FormLayout's defaultEntryErrorBehavior. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip hides the message box and surfaces it in a tooltip on the status icon. |
| `labelTooltip` | `string` |  | `` | Tooltip text rendered as an info icon at the end of the label row. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the Field box around the label, control, and status. containerClassName and containerStyle take a class name and inline styles for the same box. No effect (development warning) where no Field box renders: inside InputGroup (style the group) and in a horizontal-labels FormLayout. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the bordered element that holds the text, icons, and end controls, never the native input. controlClassName and controlStyle take a class name and inline styles for the same box. Replaces root xstyle, className, and style, which this component does not accept. |

**关键词**：`timeinput`、`timepicker`、`time`、`clock`、`hour`、`minute`、`ampm`、`timeselect`、`timefield`、`schedule`

## Vue 用法

# TimeInput（时间输入）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/TimeInput/) `TimeInput.tsx`（1085 行）+ `useTypedTime.ts` + `TouchTimeField.tsx` + `TimeWheels.tsx` + `utils/timeParser.ts`/`timeFormat.ts`
> 一致性报告：[docs/parity/TimeInput.md](../../../../../docs/parity/TimeInput.md)

时间输入的 typed text surface：locale 格式化显示、草稿提交、方向键按 `increment` 步进、min/max 范围。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TimeInput.vue` | SFC：clock 图标 + `<input type="text">` + 草稿/提交/步进/clear |
| `TimeInput.types.ts` | `TimeInputProps` + `TimeInputEntryError` + 表面枚举 |
| `composables/useTypedTime.ts`、`utils/timeFormat.ts` 和 `utils/timeParser.ts` | TimeInput 与 DateTimeInput 共用的草稿、拒绝、时间解析及本地化格式化 |
| `TimeInput.inputParts.ts` / `TimeInputSurface.vue` / `TimeInputClearButton.vue` | 本目录私有共享件 |
| `TimeInput.fixtures.ts` | parity:dom 输入（23 条） |
| `TimeInput.test.ts` | SSR + 12h/24h 显示 + 步进 + 提交/拒绝 + clear |
| `index.ts` | 导出组件与类型 |

## 受控 / 非受控

`value`（ISO `HH:MM` / `HH:MM:SS`）提供即受控；`defaultValue` 非受控；`update:value` 载荷 ISO 字符串/undefined（清除）。

## DOM 契约

- `.astryx-time-input` + `data-size`/`data-status`/`data-disabled`；
- 时钟图标（`Icon icon="clock" size="sm" color="secondary"`）+ `<input type="text">`；
- 拒绝消息：`<div role="alert" aria-live="assertive">`；
- blur 保留被拒草稿时，`name` 转移到隐藏 input 以保证表单值仍是已提交时间。

## 已登记偏差

- **TouchTimeField 时间轮盘 / 原生 `<input type="time">` 表面未移植**：`presentation`/`nativePicker` 接受但始终渲染 typed text surface（SSR 默认本就一致）；
- surfaceRejection 分支不适用；entryError 的 keptRejection 边界简化；
- i18n 固定 `'en'`；方向键步进的屏幕阅读器播报未接入；
- `statusVariant='tooltip'` 状态浮层与 `disabledMessage` tooltip 已接线（w16，可聚焦状态按钮 + Tooltip sibling）；
  TimeInput 的状态按钮沿用 UA 默认外观（未新增本地选择器规则：新增选择器会触发 parity-css 提取器异常，该分支不进入 parity fixtures），其余四组件使用与官方 `styles.statusButton` 等价的最小样式。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/TimeInput
node scripts/parity/parity-css.mjs TimeInput
node scripts/parity/parity-dom.mjs TimeInput
```

## 一致性

# TimeInput 一致性报告

- 官方来源：`src/TimeInput/TimeInput.tsx`（1085 行）+ `useTypedTime.ts`（~380）+ `TouchTimeField.tsx`（18KB）+ `TimeWheels.tsx` + `timeWheelRules.ts` + `utils/timeParser.ts`（459）+ `utils/timeFormat.ts`（401）+ `TimeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/TimeInput/`
- 结论：DOM ✅（typed text surface）/ 样式 ✅ / 行为 ⚠️（touch 轮盘与 native 表面未移植）
- 覆盖：fixtures 24 条：value/空值、hasSeconds、hourFormat 12h/24h、三档 size、min/max、hasClear、status 四态、statusVariant、disabled、loading、presentation='text-input'、width、autofocus
- 已登记偏差：
1. **TouchTimeField（底部弹层时间轮盘）未移植（TEMP-PENDING，G4：adaptive/bottom-sheet 表面）**
  2. **原生 `<input type="time">` 表面（NativeTimeSegment）未移植**：`presentation="native"` 仍渲染 typed text surface。
  3. **useTypedTime 的 surfaceRejection 分支**：不适用（没有 native 表面）；typed draft 的 read/commit/locale 解析逐条对齐官方。
  4. **entryErrorBehavior**：`'complete'`/`'blur-or-enter'` 的「完整文本立即显示」判定已移植，但与官方 `keptRejection` 的边界（同一拒绝不重复报告）做了简化。
5. **i18n（已接线，2026-11-25）**：placeholder、12h/24h 聚焦提示、`Invalid time`、`Clear {label}` 走共享 translator（`generated-english/TimeInput`）。
  6. **useAnnounce 步进播报**：方向键步进后的屏幕阅读器播报未接入（无 DOM 影响）。
  7. **statusVariant='tooltip' / disabledMessage（已接线，w16）**：可聚焦状态按钮 + `Tooltip` sibling 可见浮层（hover/焦点/tap 打开）；`disabledMessage` 浮层锚定输入容器。关闭态不新增元素。
     ⚠️ TimeInput 的状态按钮不新增本地 CSS 选择器（新增选择器会触发 parity-css 的 `entry.label` 提取器异常），沿用 UA 默认按钮外观；该分支不进入 parity fixtures。
- hasClear 的 L2 parity 已覆盖（`clear-with-value`）：清除按钮的 `tooltip="Clear"` 经 Button 输出悬空 `aria-describedby` + `<template>` 哨兵，与官方一致。
- 未覆盖：TouchTimeField/TimeWheels 全部行为、原生 picker 的 `min/max/step` 语义、Android/iOS 触摸交互。

---

## locale 格式化（Wave 9）

- 官方 `TimeInput.tsx` 两处 `useLocale()`：本仓库 `TimeInput.vue` 的 `LOCALE = 'en'` 常量改为
  `useLocale()`，`resolveHourFormat` / `formatLocaleTime` / `parseLocaleTime` /
  `isLocaleTimeComplete` 全部传 `locale.value`；`ar-SA` 下显示 `٩:٣٠ ص`（12h + Arabic-Indic
  数字），en 下 `9:30 AM`。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。
