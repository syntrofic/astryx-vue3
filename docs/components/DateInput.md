# Date Input

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / DateInput · 官方源码 `DateInput`（9795 行）

DateInput lets the user type or pick a date from a calendar popover. Use it for scheduling, deadlines, booking dates, or any form field that needs a specific calendar date.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hide the label. |
| `description` | `string` |  | `` | Helper text displayed below the label. |
| `isOptional` | `boolean` |  | `false` | Show an "(optional)" indicator next to the label. |
| `isRequired` | `boolean` |  | `false` | Mark the field as required. |
| `isDisabled` | `boolean` |  | `false` | Disable the input and calendar. The field stays focusable and exposes `aria-disabled`; typing and opening are blocked. |
| `disabledMessage` | `string` |  | `` | Explains why the input is disabled. With isDisabled, shows a tooltip on hover/keyboard focus (activation stays blocked). Use this instead of wrapping a disabled DateInput in Tooltip. |
| `value` | `ISODateString` |  | `` | Selected date in YYYY-MM-DD format. |
| `onChange` | `(value: ISODateString \| undefined) => void` |  | `` | Callback invoked when the selected date changes. |
| `changeAction` | `(value: ISODateString \| undefined) => void \| Promise<void>` |  | `` | Async action fired after onChange. Drives optimistic UI updates via useTransition. |
| `isLoading` | `boolean` |  | `false` | Whether the input is in a loading state. The field stays focusable and exposes `aria-busy` with a spinner; typing, picking, and clearing are blocked until loading ends. |
| `min` | `ISODateString` |  | `` | Minimum selectable date (YYYY-MM-DD). |
| `max` | `ISODateString` |  | `` | Maximum selectable date (YYYY-MM-DD). |
| `dateConstraints` | `ReadonlyArray<(date: Date) => boolean>` |  | `` | Array of custom constraint functions that disable specific dates. |
| `placeholder` | `string` |  | `'Select a date'` | Placeholder text shown in the text input. A caller placeholder replaces the calendar format hint. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size of the input control. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Status indicator object for error, warning, or success states with a message. For a date the field rejects, typed or picked in the native control, and for unreadable or unfinished text that Enter or blur keeps, the field shows its own error message instead; with onEntryErrorChange, an error status with a message shows in place of that message. A warning or success never replaces a rejection. |
| `onEntryErrorChange` | `(error: {kind: 'unreadable' \| 'incomplete' \| 'nonexistent' \| 'outOfRange' \| 'unavailable', text: string, date?: ISODateString} \| null) => void` |  | `` | Called each time the field's rejection of typed text changes, and with null when the rejection ends. kind is 'unreadable', 'incomplete' (part of a date that Enter or blur cannot finish), 'nonexistent' (a date the calendar does not have), 'outOfRange' (before min or after max), or 'unavailable' (a day dateConstraints rules out); text is the typed text; date is the Gregorian ISO date the text names, for 'outOfRange' and 'unavailable'. It also runs when a new min, max, dateConstraints, or value, a calendar pick, disabling the field, or Enter or blur changes the rejection, and never twice for the same rejection; it reports null when the typed field leaves while its rejection stands, as when a presentation or pointer change shows the native or touch picker. With it, an error status with a message replaces the field's own message, and a rejection that starts under an unchanged error message announces that message once. The native and touch pickers take no typed text, so it never reports a rejection there. |
| `entryErrorBehavior` | `'complete' \| 'blur-or-enter'` |  | `the nearest FormLayout's defaultEntryErrorBehavior, else 'complete'` | When the field shows its own entry error: a typed date it rejects, as onEntryErrorChange reports it. It sets when the error shows, not when validation runs, so it is not React Aria's validationBehavior (native versus ARIA validation), and it never changes a caller status. 'complete' shows a date the calendar does not have, or one outside min, max, or dateConstraints, as soon as the typed date is complete, and unreadable or unfinished text at Enter or blur. 'blur-or-enter' holds every rejection until Enter or blur: the message, aria-invalid, the invalid styling, the announcement, and the onEntryErrorChange report then appear together. Under both values, an edit that makes the text a date or empties it clears the error at once; under 'blur-or-enter', an edit that leaves the text wrong keeps the shown error until the next Enter or blur. A date the native control refuses shows at Enter or blur under both values. The field's own value wins over the nearest FormLayout's defaultEntryErrorBehavior. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip hides the message box and surfaces it in a tooltip on the status icon. |
| `labelTooltip` | `string` |  | `` | Tooltip text displayed via an info icon at the end of the label. |
| `hasClear` | `boolean` |  | `false` | Shows a clear (×) button when a date value is set. Clicking it clears the value and returns focus to the input. |
| `numberOfMonths` | `1 \| 2` |  | `1` | Number of months displayed simultaneously in the calendar popover. |
| `weekStartsOn` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 'sun' \| 'mon' \| 'tue' \| 'wed' \| 'thu' \| 'fri' \| 'sat'` |  | `0` | First day of week in Astryx calendar surfaces. A number (0 = Sunday to 6 = Saturday) or a three-letter day name; native pickers remain browser/OS-owned. |
| `format` | `'date' \| 'date_long' \| 'date_weekday' \| 'system_date' \| ((value: ISODateString) => string)` |  | `'date_long'` | How the committed date value is displayed. Named values are reused from Timestamp's format vocabulary: 'date' shows 'Mar 21, 2026', 'date_long' shows 'March 21, 2026', 'date_weekday' shows 'Wed, Mar 21, 2026', 'system_date' shows '2026-03-21'. 'date', 'date_long', and 'date_weekday' write the date in the field's calendar; 'system_date' stays the Gregorian ISO date. A function receives the ISO value and returns a custom string; the field cannot re-commit text it cannot read back. Applies only to the committed value, never to text being typed. |
| `calendar` | `'gregory' \| 'iso8601' \| 'buddhist' \| 'roc' \| 'japanese' \| 'persian' \| 'indian' \| 'hebrew' \| 'chinese' \| 'dangi' \| 'coptic' \| 'ethiopic' \| 'ethioaa' \| 'islamic-civil' \| 'islamic-tbla' \| 'islamic-umalqura'` |  | `the InternationalizationProvider's calendar, else 'gregory'` | The calendar the text field reads and writes dates in, and the calendar its popover and bottom sheet show. value, onChange, min, and max stay Gregorian ISO dates. People type a date the way the locale writes it in this calendar, in any decimal digits; the field reports a date only once it is complete, and names a date the calendar does not have. Years are years of this calendar: a Buddhist field reads 2026 as Buddhist year 2026, so set min and max on Buddhist and Minguo calendar fields to catch a Gregorian year typed by mistake. Calendars other than gregory, iso8601, buddhist, roc, and japanese need Temporal, native or a polyfill the application loads; without it the field shows Gregorian dates. With a calendar other than gregory or iso8601, a presentation that would show the native date control shows the popover on a fine pointer and the bottom sheet on a coarse pointer, because the native control is Gregorian; the bottom sheet shows the months, leap months, and era years of the calendar. A year in which the era changes is labeled with the era of the shown month, such as 平成31 in January 2019 and 令和元 in July. |
| `presentation` | `'popover' \| 'bottom-sheet' \| 'native' \| 'adaptive-bottom-sheet' \| 'adaptive-native'` |  | `'adaptive-native'` | Which surface draws the date picker. 'adaptive-native' (the default) uses Astryx's calendar popover on a fine pointer and the browser/OS picker (input type=date) on a coarse pointer, keeping Astryx fallbacks where a native control cannot express the value; 'native' always uses the browser/OS picker with no fallback; 'adaptive-bottom-sheet' uses the popover on a fine pointer and Astryx's bottom-sheet picker on a coarse pointer; 'popover' and 'bottom-sheet' force that Astryx surface on every pointer. Every value opens a picker; a typed-only field is TimeInput's alone. Use a non-native presentation for a field that needs weekStartsOn, numberOfMonths or dateConstraints, none of which a native picker can express. With a calendar other than gregory or iso8601, 'native' and 'adaptive-native' use the popover on a fine pointer and the bottom sheet on a coarse pointer, and an explicit 'native' warns in development. |
| `nativePicker` | `'touch' \| 'always' \| 'never'` |  | `'touch'` | Deprecated: use presentation ('touch' = 'adaptive-native', 'always' = 'native', 'never' = 'adaptive-bottom-sheet'). Still works exactly as released; presentation wins when both are set. With a calendar other than gregory or iso8601, 'touch' and 'always' use the popover on a fine pointer and the bottom sheet on a coarse pointer. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the Field box around the label, control, and status. containerClassName and containerStyle take a class name and inline styles for the same box. No effect (development warning) where no Field box renders: inside InputGroup (style the group) and in a horizontal-labels FormLayout. |
| `containerClassName` | `string` |  | `` | Class name for the Field box. Same targeting as containerXstyle. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the Field box. Same targeting as containerXstyle. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the bordered element that holds the text, icons, and end controls, never the native input. controlClassName and controlStyle take a class name and inline styles for the same box. Replaces root xstyle, className, and style, which this component does not accept. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. Same targeting as controlXstyle. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. Same targeting as controlXstyle. |

**关键词**：`dateinput`、`datepicker`、`datefield`、`calendar`、`dateselect`、`dateentry`、`datechooser`

## Vue 用法

# DateInput（日期输入）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/DateInput/) `DateInput.tsx`（1251 行）+ `useTypedDate.ts`（819）+ `NativeDateField.tsx`（776）+ `TouchDateField.tsx`（1487）+ `MonthScroller.tsx`（1027）+ `PickerWheel.tsx`（1078）+ `Wheel.tsx`（710）+ `MonthYearWheels.tsx`（171）+ `useCalendarPresentation.ts`（64）+ `tokens.stylex.ts`（101）+ `utils/dateParser.ts`/`plainDate.ts`/`calendarDateParser.ts` 等（目录合计 9795 行）
> 一致性报告：[docs/parity/DateInput.md](../../../../../docs/parity/DateInput.md)

日期输入：可键入的文本字段 + 日历弹层选择；受控/非受控 ISO 日期字符串（`YYYY-MM-DD`），
命名格式显示（`date` / `date_long` / `date_weekday` / `system_date`），输入解析与
`min`/`max`/`dateConstraints` 校验，Field 外壳与完整 aria 连线。

三个表面由 `presentation`（及废弃的 `nativePicker`）与指针类型选择：

| 表面 | 触发 | 实现 |
| --- | --- | --- |
| `desktop`（typed pointer） | 默认 `adaptive-native` + 细指针、`popover` | `DateInputPointerField.vue`（typed 文本 + popover 日历） |
| `native`（OS picker） | `presentation="native"`、`nativePicker="always"`、粗指针下的 `adaptive-native` | `NativeDateField.vue`（`<input type="date">` + overlay 文本） |
| `sheet`（触摸底部弹层） | `presentation="bottom-sheet"`、粗指针下的 `adaptive-bottom-sheet` | `TouchDateField.vue` + `MonthScroller` / `MonthYearWheels` / `Wheel` / `PickerWheel` |

`useMediaQuery` 在 SSR 返回 false，因此服务端始终渲染 typed pointer surface，
水合后再按指针切换（与官方一致）。非 Gregorian 历法下 native/adaptive-native
退回 Astryx 自己的表面（详情见 parity 文档）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `DateInput.vue` | 入口 SFC：解析 `presentation`/`nativePicker`/指针类型，选择三个表面之一并转发 props/attrs/emits |
| `DateInputPointerField.vue` | typed pointer 表面：Field 外壳 + `.astryx-date-input` 控制盒 + 切换按钮 + `<input role="combobox">` + Layer 弹层 + clear/status/spinner + aria/键盘 |
| `NativeDateField.vue` | native 表面：`<input type="date">`（uncontrolled、iOS picker 安全同步）+ 自绘 overlay 文本（`format`/`placeholder` 生效）+ 拒绝状态机 |
| `TouchDateField.vue` | 触摸表面：关闭态只读 combobox + BottomSheet（hug）+ 月滚动 + 年月轮盘 + Save/Done |
| `MonthScroller.vue` / `MonthYearWheels.vue` / `Wheel.vue` / `PickerWheel.vue` | 触摸表面的最小可用实现（scroll-snap 吸附、键盘步进、listbox/option aria、指针拖动） |
| `DateInput.surface.ts` | 官方 `inputPresentation.ts` + `useCalendarPresentation.ts` 的纯函数等价物（可单测） |
| `DateInput.monthModel.ts` | 触摸表面的 Gregorian 月模型 / 6 行月网格 / WheelOption 工具（官方 `monthGeometry`/`wheelOptions` 的最小等价物） |
| `DateInput.useTypedDate.ts` | 官方 `useTypedDate`/`useTypedDateField` 的 Vue 等价物：草稿文本、解析、拒绝种类、提交/重置、`onEntryErrorChange` |
| `DateInput.date.ts` | 官方 `utils/plainDate` + `dateParser` + `calendarDateParser`（Gregorian + en 子集） |
| `DateInput.types.ts` | `DateInputProps` + 官方 index.ts 的公开类型集合 |
| `DateInput.strings.ts` | 文案门面：`useDateInputStrings()`（`useComponentTranslator` + `generated-english/DateInput/*`；2026-11-25 替换旧 `DateInput.i18n.ts`） |
| `DateInputStatusIcon.vue` | 状态 affordance（官方 `useInputStatusIcon`）：attached 普通图标 / `tooltip` 变体可聚焦按钮 + 真实 Tooltip |
| `DateInput.inputParts.ts` / `DateInputSurface.vue` / `DateInputClearButton.vue` | 本目录私有共享件（getInputARIA / Field 分支 / 清除按钮——复用 `Field/InputClearButton`） |
| `DateInput.popoverStyles.ts` | 弹层表面视觉的运行时注入样式（对应官方 Popover 的 surface/closeButtonWrapper） |
| `DateInput.inputFocusStyles.ts` | 忙碌/禁用字段焦点环（官方 `inputDisabledFocusStyles.inputFocusRing`）的运行时注入样式；复合选择器表达覆盖方向，避免 SFC `<style>` 被 parity:css 记多余属性 |
| （依赖）`../Calendar` | 日历弹层内容直接复用 Calendar 组件（mode="single" + min/max/dateConstraints/numberOfMonths/weekStartsOn；`navigateTo` 用于键入日期后跳到对应月份） |
| `DateInput.fixtures.ts` | parity:dom 输入（39 条，含 native / bottom-sheet 表面） |
| `DateInput.test.ts` | SSR + 变体 + 受控/非受控 + 解析/校验 + 弹层/键盘 + clear + 表面切换（43 cases） |
| `index.ts` | 导出组件与类型 |

## API 映射

- props 与官方 `DateInputProps` 同名同类型；`format` 接受命名格式或函数；
  `presentation` / 废弃的 `nativePicker` 真正切换表面（`presentation` 优先；
  `nativePicker`：`touch`→adaptive-native、`always`→native、`never`→adaptive-bottom-sheet）；
  `calendar` 支持官方全部 16 种 ECMA-402 历法（显示/键入解析/格式提示/`calendarDescription`，
  见 `i18n/calendarMath.ts` + `i18n/calendarDateParser.ts`；native 表面按规范仅 gregory/iso8601）。
- 受控/非受控：`value` 提供即受控；`defaultValue` 为非受控初始值（Vue 增补，官方无）；
  变化触发 `update:value`（`v-model:value`）与 `change`，同时保留官方 `onChange` 回调。
- `onEntryErrorChange` 保留为回调 prop，并额外 emit `entryErrorChange`。
- 事件名：`update:value` / `change` / `entryErrorChange`。
- 真实 DOM 事件（`onClick`/`onKeyDown`/`onFocus`/`onBlur`…）与 `data-*`/`aria-*`/`id`
  按官方约定透传到日期 input（不是根元素）。
- ref 暴露：`el`/`focus`/`blur`/`select`（对应官方 ref 到 `<input>`），
  另加 `open`/`close`（内部弹层 API）。
- 插槽：无（本组件不接受子内容）。

## DOM 契约

- `.astryx-date-input` + `data-size` + `data-status`（有状态时）+ `data-disabled`（禁用时）；
- 日历切换按钮：`aria-label` 为 Open/Close calendar，禁用时 `aria-disabled`；
- 日期 input：`role="combobox"`、`aria-haspopup="dialog"`、`aria-expanded`、
  打开时 `aria-controls`、`aria-autocomplete="none"`、`autocomplete="off"`、
  `aria-busy`（loading）、`aria-invalid`（状态或输入拒绝）；
- 主题 target：`astryx-date-input`（data-size/status/disabled）、
  `astryx-date-input-toggle-icon`（data-state=expanded/collapsed）、
  `astryx-input-status-icon`（data-size/data-status）、`astryx-calendar`/`astryx-calendar-day`；
- 弹层：Layer（关闭时只输出惰性 `<template>` 哨兵）+ `role="dialog"` 表面 +
  `aria-label="Choose date"` + 隐藏兜底关闭按钮。
- native 表面：`<input type="date">`（`min`/`max`、`aria-*` 与 typed 表面同连线）+
  `aria-hidden` overlay 文本（`format` 生效） + 同一个日历 toggle 按钮
  （`aria-label="Open calendar"`、`tabindex="-1"`）；拒绝超范围日期时字段状态为 error。
- sheet 表面关闭态：与 typed 表面同壳的真 `<input role="combobox">`（`readOnly`、
  `inputmode="none"`、placeholder/显示文本一致）+ BottomSheet（关闭时 dialog 仍挂载）。

## 已登记偏差

见 [docs/parity/DateInput.md](../../../../../docs/parity/DateInput.md)。要点：
- native 表面的引擎探测（`nativeDateSegments`）以指针类型近似：overlay 在聚焦时
  是否让位给可编辑的 mm/dd/yyyy 段用 `!isTouch` 判定（TEMP-PENDING，不影响 SSR/DOM）；
- 触摸表面的手势/惯性/轮盘物理：**依赖阻塞**（需先移植 motion 子系统
  `src/motion/{projection,decay,spring,animator,reducedMotion,uikit/*}` + `gestures/haptics`，
  再移植 `useOwnScrollGesture`/`useScrollSettle`/`usePointerDragScroll`/`wheelPhysics`/`wheelStrip`）；
  当前用原生 scroll-snap + rAF 读数、指针拖动吸附、settle timer；
- 官方虚拟化月窗口（OVERSCAN 3 + 绝对定位行）：**依赖阻塞**（前置条件：移植
  `monthGeometry.ts` + 替换 MonthScroller 的 ±1 pane 窗口，需与 RTL 批次串行）；
- 日历弹层复用 Calendar 并传 `calendar={typed.calendar}`；触摸表面月模型/标签已历法化
  （`DateInput.monthModel.ts` 的 `MonthModel` + `MonthLabels`）；
  TouchDateField 的日期网格是本目录 MonthScroller 的最小实现（不复用 Calendar）；
- **已清**：`statusVariant='tooltip'` 与 `disabledMessage` 已接入真实 Tooltip 表面；
  `hasClear` 的清除按钮复用 `Field/InputClearButton`（目标类/tooltip/aria 连线与官方一致）；
- calendar 仅 gregory/iso8601；i18n 固定 en；`changeAction` 的 busy 语义用本地 pending 状态近似。
- **L5 交互态（2026-11-25，w13）：已修至 0 ❌**。`disabled` / `disabled-message` 的
  focus-visible 与 `loading` 的 hover/active/focus-visible 差异来自
  `inputDisabledFocusStyles.inputFocusRing` 与共享 base 的覆盖方向：官方 StyleX 中 ring
  在 `inputWrapperStyles.base` 之后（默认 `box-shadow: none`、`:has(input:focus)` 才画
  accent 环），Vue 的共享单类规则被 base 的 `:focus-within` / `:hover` 反压。
  修法按 docs/02 §15 在 `DateInput.inputFocusStyles.ts`（入口 `DateInput.vue` 挂载时运行时
  注入，覆盖 typed/native/touch 三个表面）用复合选择器
  （`.astryx-date-input.astryx-date-input.astryx-field-input__box
  .astryx-field-input__ring--input-focus`）显式表达覆盖方向，**未改共享
  `Field/inputStyles.css`、未放宽截图阈值**。
  证据：`node scripts/parity/parity-visual-states.mjs DateInput` → 记录 126 ✅ / 0 ❌ / 43 ➖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DateInput
node scripts/parity/parity-dom.mjs DateInput
node scripts/parity/parity-css.mjs DateInput
node scripts/audit-contract.mjs
```

实测：test ✅ 52 / parity:dom ✅ 42 fixtures / parity:css
（keys 89 · ✅ 85 · ⚠️ 3（ADR-4 动态变量）· ❌ 0 · n/a 登记 1（官方未渲染的 `divider`））/
typecheck ✅（本目录）/ audit-contract ✅。

## 一致性

# DateInput 一致性报告

- 官方来源：`src/DateInput/DateInput.tsx`（1251 行）+ `useTypedDate.ts`（819）+ `NativeDateField.tsx`（776）+ `TouchDateField.tsx`（1487）+ `MonthScroller.tsx`（1027）+ `PickerWheel.tsx`（1078）+ `Wheel.tsx`（710）+ `MonthYearWheels.tsx`（171）+ `useCalendarPresentation.ts`（64）+ `monthGeometry.ts`/`wheelOptions.ts`/`nativeDateSegments.ts` + `tokens.stylex.ts`（101）+ `src/utils/dateParser.ts`（239）/`plainDate.ts`（729）/`calendarDateParser.ts`（1385）/`dateTypes.ts`（66）/`inputPresentation.ts`（163）+ `DateInput.doc.mjs`（目录合计 9795 行）
- Vue 实现：`packages/core/src/components/DateInput/`
- 结论：
  - **DOM ✅**：`parity:dom` 42/42 fixtures 通过 —— typed pointer surface 33 条 + `presentation='native'` / `nativePicker='always'` / 空值 / error 状态 / size 5 条 + `presentation='bottom-sheet'` 关闭态 1 条 + `statusVariant='tooltip'`（有 message）/ `disabledMessage` / `hasClear` 有值 3 条，与官方 SSR 逐节点一致（Field 外壳、`.astryx-date-input` data-*、切换按钮/图标 target、combobox / `<input type="date">` 两套输入、overlay 文本、clear/status/loading、**状态 tooltip 按钮与禁用原因 tooltip 的 aria 连线**、BottomSheet 关闭态 `<dialog>` 挂载）。
  - **样式 ✅**：`parity:css` keys 89 · ✅ 85 · ⚠️ 3 · ❌ 0 · n/a(登记) 1 · 多余属性 0 · `@layer astryx-base` ✅。三个 ⚠️ 是 ADR-4 已批准的「动态值 → CSS 变量 + 类规则」模式（`dynamic.spacer` / `dynamic.pane` / `rowAt`）；1 个 n/a 登记见下。**57 ❌ → 0 ❌**。
  - **行为 ✅**：键入/解析/校验、草稿提交、清除、弹层开关/选择、Escape/ArrowDown 打开、月份导航、min/max/dateConstraints 禁用日、受控/非受控与 optimistic busy；native 表面（`<input type="date">` uncontrolled、iOS picker 安全同步、overlay 文本、超范围拒绝 → error 状态、Enter/blur 提交）；sheet 表面（只读 combobox、BottomSheet、月滚动吸附、年月轮盘、Save/Done）已实现并有单测覆盖。
- 覆盖：fixtures 42 条 —— default / value / 空 value、format 4 种、size 3 档、description、label hidden、optional、required、disabled、loading、status error（含无 message）/warning/success-detached/tooltip-no-message/**tooltip-message**、`disabledMessage`、placeholder、width number/percent、min/max、weekStartsOn、numberOfMonths=2、presentation=popover、id+name、aria-describedby、containerClassName/controlClassName、hasClear（无值/有值）；**表面**：presentation=native、nativePicker=always、native 空值、native+status、native+size、presentation=bottom-sheet（关闭态）。
- 已登记偏差：
1. **`nativeDateSegments` 引擎探测简化为指针近似（TEMP-PENDING，G1/G5：触摸/测量内核）**
  2. **触摸表面的手势/物理（依赖阻塞）**：官方 `useOwnScrollGesture` / `useScrollSettle` / `useScrollSteer` / `wheelPhysics` / `wheelStrip` / reduced-motion 交叉淡入 / 循环轮副本绘制未移植。Vue 版用原生 scroll-snap + rAF 读数、指针拖动吸附、settle timer、无循环轮；`PickerWheel` 仅单向非循环（MonthYearWheels 不需要循环）。
     **前置条件（可执行）**：先移植 motion 子系统 `src/motion/{projection,decay,rubberBand,spring,animator,reducedMotion,uikit/picker,uikit/scroll}` 与 `src/gestures/haptics`，再按官方逐文件移植 `DateInput/{useOwnScrollGesture,useScrollSettle,useScrollSteer(若在其它文件),usePointerDragScroll,wheelPhysics,wheelStrip}.ts` 并接线到 `MonthScroller` / `PickerWheel` / `Wheel`。该子系统同时被 Carousel/Sheet 等复用，建议作为独立批次统一移植。
  3. **官方月滚动虚拟化（依赖阻塞）**：官方 `monthGeometry` 的 OVERSCAN 3 + 绝对定位行窗口改为「当前月 ±1 三个 pane」；pane 高度仍为 6×44px、scroll-snap 吸附不变。
     **前置条件（可执行）**：移植官方 `monthGeometry.ts`（256 行，仅依赖 plainDate/日期工具，可落到 `DateInput.monthGeometry.ts`），把 `MonthScroller` 的固定 ±1 pane 窗口替换为「可见 pane 索引 ± OVERSCAN 3 + 绝对定位行」；注意 `MonthScroller.vue` 当前由 RTL 批次（Wave 9）修改，需与该批次串行。
  4. **`divider` style key 按 n/a 登记**：官方 `TouchDateField.tsx` 声明了 `divider` 样式但**任何表面都不渲染该节点**（源码无引用，dead style key）。Vue 版不添加假节点/假 CSS，在 `parity-css.config.json` 正式登记 n/a。
  5. **日历弹层复用 `Calendar` 组件（typed 表面）**：弹层内容渲染 `../Calendar`（`mode="single"` + min/max/dateConstraints/numberOfMonths/weekStartsOn + **`calendar={typed.calendar}`**，`@change` 选择、`navigateTo` 用于键入完整日期后跳到对应月份）。触摸表面的日期网格是本目录 `MonthScroller`，月模型/月份标签/日标签已历法化（`DateInput.monthModel.ts` 的 `MonthModel` + `MonthLabels`）。
  6. **`statusVariant='tooltip'` / `disabledMessage` 已接入（本条已清）**：三个表面（typed / native / touch）统一经新增内部件 `DateInputStatusIcon.vue` 复刻官方 `useInputStatusIcon`：
     - `tooltip` 且有 message → 可聚焦 `<button>`（可访问名 = 状态类型，如 "Error details"）+ 真实 `components/Tooltip`（hover/focus 预览、触摸 tap 钉住、Escape 交回非受控、blur 清理钉住）；
     - `attached` / `tooltip` 无 message → 普通非交互图标；`detached` / InputGroup 内不渲染；
     - `disabledMessage` → 官方 `useTooltip({placement:'above', focusTrigger:'always'})`：输入框 `aria-describedby` 连到禁用原因 tooltip id；typed 表面的日历切换按钮也携带该连线（官方同）。
     fixtures `status-tooltip-message` / `disabled-message` 已覆盖 SSR（关闭态只输出惰性 marker），单测 +5 例。
  7. **`hasClear` 的清除按钮已清**：DateInput 三表面统一复用 `Field/InputClearButton`（官方同：共享输入原语），目标类 `.astryx-input-clear-button` / `.astryx-input-clear-icon`、可见 tooltip "Clear"、上下文可访问名 "Clear {label}" 与 `aria-describedby` 接线均与官方一致；fixtures `has-clear`（有值）已通过 parity:dom。触摸命中带已随 `Button`/`InputClearButton` 接线（`docs/parity/composables.md` §5）。
  8. **非 Gregorian 历法（已实现）**：`calendar` 支持官方全部 16 种 ECMA-402 历法
     （`i18n/calendarMath.ts` 纯 TS 实现，不依赖 Temporal）。接入点：
     - 显示值：`useTypedDate.formatCommitted` → `formatCalendarDateText`（date/date_long/date_weekday；
       `system_date` 仍是 Gregorian ISO），含年号/闰月/relatedYear 修正；
     - 键入解析：`calendarDateParser` 完整移植（locale+calendar lexicon、月名/数字/闰月/年号、`reject`/`constrain`），
       支持如 persian `1/1/1403`、buddhist `3/20/2567`、japanese `3/20/6`（当前年号）、hebrew `10 Adar II 5784`；
     - 格式提示：非 Gregorian 空字段聚焦时显示 `e.g., …`（官方向）；
     - `calendarDescription`：字段自身 calendar ≠ Provider calendar 时渲染 VisuallyHidden 说明并接入
       `aria-describedby`；
     - Calendar 弹层传 `typed.calendar`；native 表面按官方 `calendarPickerPresentation` 只在 gregory/iso8601
       时使用（其余回退 Astryx surface）。
     验证：DateInput 单测新增 12 例（显示 10 历法 / 键入 6 历法 / 月末边界 / 格式提示 / calendarDescription / 告警 / 触摸表面历法月滚动 / Provider calendar）；
     parity:dom 不覆盖非 Gregorian（官方 SSR 无 Temporal 会回退 gregory，无法逐节点对照）。
  9. **i18n 已接线（2026-11-25，W10-A02）**：日期格式化/解析用 Provider `useLocale()`
     （月名、数字系统、年号）；UI 文案改走 `DateInput.strings.ts` 的
     `useDateInputStrings()`（`useComponentTranslator` + `generated-english/DateInput/*`
     与 `hooks/useInputStatusIcon`），本地 `DateInput.i18n.ts` 已删除
     （placeholder "Select a date"、Open calendar、Choose date、Save/Done/Reset、错误消息、状态按钮名），
     官方经 `useComponentTranslator()` + `generated-english/DateInput/*.generated.ts`。
     影响：非英文 locale 下日期文本已本地化，但按钮/错误文案仍是英文（待 i18n 批次接线）。
  10. **`useEntryErrorReport` / `useValueReplacesEntry`**：Field 内部 hooks 未单独移植，`useTypedDate.ts` 内联等价实现；native 表面用本地 held/shown 拒绝状态机（Enter/blur 后显示、外部 value 变化结束）。
  11. **`changeAction` optimistic busy**：用本地 pending 状态表达；`useOptimistic/useTransition` 调度语义不逐一复刻。
  12. **`useBusyAnnouncement`**：loading 开始的屏幕阅读器播报未接入（无 DOM 影响）；`aria-busy` 已输出。
  13. **入口层与根样式**：本组件不接受根 `xstyle`/`className`/`style`（官方 FR10 契约），base props 落在日期 input；弹层表面视觉（背景/圆角/阴影/兜底关闭按钮）用运行时注入样式表（对应官方 Popover 的 StyleX 模块，避免 L3 假失败）。
14. **软键盘（TEMP-PENDING，W10-A04：键盘抽象已移植，触摸表面待接线）**
    `useMobileKeyboard` / `keyboardLayoutGuide`，见 `docs/parity/composables.md` §4）；
    DateInput 的触摸表面尚未接线：聚焦日期/时间输入时的 `keepFieldAboveKeyboard` /
    BottomSheet 的 tall inset 不作用于本组件的 sheet 表面（面板高度非 tall 时为 0）。
    影响：移动端软键盘弹起时，sheet 内聚焦的输入仍可能被键盘遮挡；桌面/SSR 不受影响。
- 未覆盖/后续：
  - 触摸表面打开态的 DOM 未进 parity:dom fixtures（内容为最小等价实现：月滚动 + 年月轮盘 + Save/Done；官方手势/虚拟化/轮盘物理见偏差 2–3）。
  - 官方 `useCalendarPresentation` 的 native 回退已实现（非 Gregorian 下 native → popover/adaptive-bottom-sheet）；
    历法本身已全部实现（见偏差 8），native 表面按 `<input type="date">` 规范保持 Gregorian。
  - 触摸手势/物理与月滚动虚拟化（依赖阻塞，见偏差 2–3；前置条件已列）。
  - 软键盘接线（`useMobileKeyboard` / `keepFieldAboveKeyboard` 的触摸聚焦 reveal）；
    共享抽象已落地，见 `docs/parity/composables.md` §4。
  - 原生 picker 的 min/max clamp 语义（iOS 只做提交时校验）已按拒绝处理，未做平台差异测试。
- 验收命令与实测：

```bash
node_modules/.bin/vitest run packages/core/src/components/DateInput              # ✅ 76 cases
node scripts/parity/parity-dom.mjs DateInput                                     # ✅ 42/42 fixtures
node scripts/parity/parity-css.mjs DateInput                                     # ✅ 85 / ⚠️ 3 / ❌ 0 / n/a 1
node scripts/audit-contract.mjs                                                  # ✅ 6 件套齐全
```

> parity:css 的 ❌ 变化：**57 → 0**（DateInput 目录新增 native/touch 表面后，全部官方同目录声明都有可渲染的模板映射；3 个 ⚠️ 均为 ADR-4 动态变量批准模式）。

---

## RTL / 方向（Wave 9）

- **MonthScroller（触摸表面）方向传播**：对齐官方 `MonthScroller.tsx`——
  `const isRTL = useDirection() === 'rtl'`（读 **Provider context direction**，不是 DOM）；
  所有 row ↔ scrollLeft 换算经 `scrollOffsetForRow` / `rowAtScrollOffset`（RTL 下 scrollLeft
  为负值）；横向方向键互换（`forward = isRTL ? ArrowLeft : ArrowRight`）。
  行为测试：Provider `dir=rtl` 下 ArrowLeft = 后一天（`i18n/rtlWiring.test.ts`）。
- **触摸表面月份 chevron 镜像**：`TouchDateField.vue` 的 `.astryx-date-input__touch-month-arrow-icon`
  补 `[dir=rtl]` 下 `scaleX(-1)`（官方 `rtlStyles.mirror` 在独立 span 上）。
- **locale 接线现状**：日期显示值/键入解析/月份标签/日标签已改用 Provider `useLocale()`
  （`useTypedDate`、`DateInput.monthModel.ts` 的 `monthLabels`、`MonthScroller`/`MonthYearWheels` 的
  `MonthLabels`）；剩余欠账是 `DateInput.i18n.ts` 的英文 UI 文案 shim 未改 catalog（见偏差 9），
  以及 `DATE_LOCALE = 'en'` 仅作为旧 `parseDateInput` 的自由文本容错默认值。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。

## L5 交互态修复记录（w13-motion-d，2026-11-25）

`node scripts/parity/parity-visual-states.mjs DateInput`：**5 ❌ → 0 ❌**
（42 fixtures × 5 状态；记录 126 ✅ / 0 ❌ / 43 ➖）。

| 失败 fixture × 状态 | 差异 | 根因 |
| --- | --- | --- |
| `disabled` / `disabled-message` × `focus-visible` | 11.00% | 见下 A |
| `loading` × `hover` / `active` | 7.24% | 见下 B |
| `loading` × `focus-visible` | 11.02% | 见下 A + B |

### A. `inputDisabledFocusStyles.inputFocusRing` 的覆盖方向（focus-visible）

- 官方 `stylex.props(inputWrapperStyles.base, …, inputDisabledFocusStyles.inputFocusRing, …)`
  里 ring 在 base **之后**：忙碌/禁用字段默认 `box-shadow: none`、边框回
  `--color-border-emphasized`；只有 `:has(input:focus)` 时画 accent 环。
- Vue 的共享类（`Field/inputStyles.css`）都是单类选择器：base 的
  `:focus-within`（0,2,0）与 `:hover:not(:focus-within)`（0,3,0）反压 ring 的
  `box-shadow: none` / 默认边框；焦点落在 toggle 按钮上时 `:focus-within` 命中，
  整个字段盒被画成 accent 边框 + inset 环（dark 边框 140 + 233 环 vs 官方 233 边框、无环）。
- **修法（docs/02 §15：复合选择器表达覆盖方向）**：在新增的
  `DateInput.inputFocusStyles.ts`（运行时注入，对应官方 Field 模块；不写进 SFC `<style>`
  以免 parity:css 记多余属性）里用
  `2 个稳定类 + .astryx-field-input__box + .astryx-field-input__ring--input-focus`
  的复合选择器（4 个简单选择器）显式压过 base 的 3 个，不依赖样式表拼接顺序：
  - `:not(:has(input:focus))` → `border-color: var(--color-border-emphasized); box-shadow: none;`
  - `:has(input:focus)` → `border-color: var(--color-accent); box-shadow: inset 0 0 0 2px var(--color-accent-muted);`

### B. 忙碌字段的 hover 阴影（hover / active）

- 同一 root cause 的另一面：`loading` 时 `isEffectivelyDisabled`（busy）→ ring 类存在，
  官方默认 `box-shadow: none`；Vue 的 base `:hover` 阴影规则（0,3,0）压过 ring 的单类
  `box-shadow: none` → 控件四周多出 2px `color-mix(border-emphasized 30%)` 内阴影
  （798×30 的软差异，7.24%）。
- 同一复合选择器修法一并覆盖（`loading` 未聚焦时 `box-shadow: none`）。

### 验证

```bash
node_modules/.bin/vitest run packages/core/src/components/DateInput   # 全绿
node scripts/parity/parity-visual-states.mjs DateInput                # ✅ 126 / ❌ 0 / ➖ 43
```

（本轮只改 `components/DateInput/`：新增 `DateInput.inputFocusStyles.ts` 并在入口 `DateInput.vue`
挂载时注入；未改共享 `Field/inputStyles.css`、未放宽截图阈值。）

## P4 接线（2026-11-25，w14-wiring）

- 新增 `DateInput.strings.ts`：注册 DateInput / NativeDateField / TouchDateField /
  useTypedDate / hooks.useInputStatusIcon 的英文目录，导出 `useDateInputStrings()`；
  文案形状对齐官方 catalog 的 select 消息：
  `nonexistentDate`（named yes/no）、`outOfRangeDate`（bounds both/min/max/other）、
  `chooseMonthYear`（`{monthYear}, Choose month and year`）、`formatHint`、
  `calendarDescription`、`clear`、statusButton.*、触摸轮盘/上月/下月文案。
- 删除 `DateInput.i18n.ts`；`DateInput.useTypedDate.ts` 与 4 个 .vue 消费方全部切换。
- 测试：DateInput 76 例 / DateRangeInput 20 例 / DateTimeInput 36 例 = 132 例通过。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。