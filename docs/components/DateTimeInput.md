# Date Time Input

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / DateInput · 官方源码 `DateTimeInput`（4671 行）

DateTimeInput combines date and time selection in one field. With presentation="adaptive-native" (the default), mouse/trackpad devices use Astryx typed fields and popovers, while coarse-pointer devices use browser/OS date and time controls in the same two-segment field. presentation="native" uses both native controls on every pointer; presentation="adaptive-bottom-sheet" keeps Astryx's own surfaces — pointer fields on fine pointers and the coordinated Date/Time bottom sheet on coarse pointers; "popover" and "bottom-sheet" force one Astryx surface on every pointer. The closed segments stay side by side when at least 400px is available and wrap into full-width rows below 400px, independent of viewport width. Use it for scheduling, event creation, deadline setting, or any form field that needs a specific datetime.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hide the label. |
| `description` | `string` |  | `` | Helper text displayed below the label. |
| `isOptional` | `boolean` |  | `false` | Show an "(optional)" indicator next to the label. |
| `isRequired` | `boolean` |  | `false` | Mark the field as required. |
| `isDisabled` | `boolean` |  | `false` | Disable the input and picker. The fields stay focusable and expose `aria-disabled`; typing and opening are blocked. |
| `disabledMessage` | `string` |  | `` | Explains why the input is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and describes the fields (activation stays blocked). Use this instead of wrapping a disabled DateTimeInput in Tooltip. |
| `value` | `ISODateTimeString` |  | `` | Selected datetime in ISO 8601 format (YYYY-MM-DDTHH:MM or YYYY-MM-DDTHH:MM:SS). |
| `onChange` | `(value: ISODateTimeString \| undefined) => void` | ✅ | `` | Callback invoked when the selected datetime changes. |
| `changeAction` | `(value: ISODateTimeString \| undefined) => void \| Promise<void>` |  | `` | Async action fired after onChange. Drives optimistic UI updates via useTransition. |
| `isLoading` | `boolean` |  | `false` | Whether the input is in a loading state. Disables interaction and shows a spinner. |
| `min` | `ISODateTimeString` |  | `` | Minimum selectable datetime. Constrains both date and time selection. |
| `max` | `ISODateTimeString` |  | `` | Maximum selectable datetime. Constrains both date and time selection. |
| `dateConstraints` | `Array<(date: Date) => boolean>` |  | `` | Array of custom constraint functions that disable specific dates. |
| `hasSeconds` | `boolean` |  | `false` | Include seconds in the time portion. Keeps Astryx's time field even when nativePicker selects native surfaces, because iOS has no seconds wheel. |
| `hourFormat` | `'12h' \| '24h'` |  | `the locale's hour cycle` | Hour display format. '12h' shows the locale's day period; '24h' uses 24-hour notation. When unset, follows the InternationalizationProvider locale's hour cycle (en-US 12-hour, en-GB 24-hour); a person's own preference rides on the locale tag (e.g. 'en-US-u-hc-h23'). |
| `timeIncrement` | `1 \| 5 \| 10 \| 15 \| 30` |  | `1` | Minute step for arrow keys in Astryx's typed time field. A non-default value keeps the Astryx time field in nativePicker modes because iOS treats native step as validation, not picker cadence. Ignored by the Astryx touch sheet, which uses wheels. |
| `timeOptionInterval` | `5 \| 10 \| 15 \| 30 \| 60` |  | `` | Minute cadence for the preset-time combobox on Astryx's fine-pointer time field. Setting it keeps that Astryx time field even in nativePicker modes because the OS picker has no equivalent preset list. The Astryx touch sheet uses wheels. |
| `hasClear` | `boolean` |  | `false` | Shows a clear button when a datetime value is set. |
| `placeholder` | `string` |  | `'Select a date'` | Placeholder text shown in the date portion when no date is selected. A caller placeholder replaces the calendar format hint. |
| `calendar` | `'gregory' \| 'iso8601' \| 'buddhist' \| 'roc' \| 'japanese' \| 'persian' \| 'indian' \| 'hebrew' \| 'chinese' \| 'dangi' \| 'coptic' \| 'ethiopic' \| 'ethioaa' \| 'islamic-civil' \| 'islamic-tbla' \| 'islamic-umalqura'` |  | `the InternationalizationProvider's calendar, else 'gregory'` | The calendar the date segment reads and writes typed dates in, and the calendar its popover and bottom sheet show. value, onChange, min, and max stay Gregorian ISO datetimes. People type a date the way the locale writes it in this calendar, in any decimal digits; the field reports a date only once it is complete, and names a date the calendar does not have. Years are years of this calendar, so set min and max on Buddhist and Minguo calendar fields to catch a Gregorian year typed by mistake. Calendars other than gregory, iso8601, buddhist, roc, and japanese need Temporal, native or a polyfill the application loads; without it the field shows Gregorian dates. With a calendar other than gregory or iso8601, a presentation that would show native controls shows the popovers on a fine pointer and the bottom sheet on a coarse pointer, because the native date control is Gregorian; the Date panel of the bottom sheet shows the months, leap months, and era years of the calendar. A year in which the era changes is labeled with the era of the shown month, such as 平成31 in January 2019 and 令和元 in July. |
| `timePlaceholder` | `string` |  | `'Select a time'` | Placeholder text shown in the time portion when no time is selected. On touch, this appears in the closed time segment before a time is chosen. |
| `timeLabel` | `string` |  | `` | Accessible label for the time portion. Defaults to "{label} time" so it is tied to the field label and localizable. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size of the input control. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Status indicator object for error, warning, or success states with a message. For a date the field rejects, typed or picked in the native control, and for unreadable or unfinished text that Enter or blur keeps, the field shows its own error message instead; with onEntryErrorChange, an error status with a message shows in place of that message. A warning or success never replaces a rejection. A typed time the time segment rejects shows once it is complete, or at Enter or blur, and stays in the field; its own error message shows unless the date segment shows its message or an error status with a message shows in its place. |
| `onEntryErrorChange` | `(error: {kind: 'unreadable' \| 'incomplete' \| 'nonexistent' \| 'outOfRange' \| 'unavailable', text: string, date?: ISODateString} \| null) => void` |  | `` | Called each time the date segment's rejection of typed text changes, and with null when the rejection ends. kind is 'unreadable', 'incomplete' (part of a date that Enter or blur cannot finish), 'nonexistent' (a date the calendar does not have), 'outOfRange' (before the date of min or after the date of max), or 'unavailable' (a day dateConstraints rules out); text is the typed text; date is the Gregorian ISO date the text names, for 'outOfRange' and 'unavailable'. It also runs when a new min, max, dateConstraints, or value, a calendar pick, disabling the field, or Enter or blur changes the rejection, and never twice for the same rejection; it reports null when the typed field leaves while its rejection stands, as when a presentation or pointer change shows the native or touch picker. With it, an error status with a message replaces the field's own message, and a rejection that starts under an unchanged error message announces that message once. The native and touch pickers take no typed text, so it never reports a rejection there. |
| `entryErrorBehavior` | `'complete' \| 'blur-or-enter'` |  | `the nearest FormLayout's defaultEntryErrorBehavior, else 'complete'` | When both segments show their own entry errors: a typed date or time the field rejects. It sets when the error shows, not when validation runs, so it is not React Aria's validationBehavior (native versus ARIA validation), and it never changes a caller status. 'complete' shows a complete typed date the calendar does not have or that is out of range, a complete typed time outside the range, and a time the native control reports outside the range at once, and other rejected text at Enter or blur. 'blur-or-enter' holds every rejection until Enter or blur in its segment: the message, aria-invalid, the invalid styling, the announcement, and the date segment's onEntryErrorChange report then appear together. Under both values, an edit the field accepts or that empties the segment clears the error at once; under 'blur-or-enter', an edit that leaves the entry wrong keeps the shown error until the next Enter or blur. A date the native control refuses shows at Enter or blur under both values. The field's own value wins over the nearest FormLayout's defaultEntryErrorBehavior. |
| `labelTooltip` | `string` |  | `` | Tooltip text displayed via an info icon at the end of the label. |
| `numberOfMonths` | `1 \| 2` |  | `1` | Number of months displayed simultaneously in Astryx's pointer calendar popover. Ignored by native date controls and the mobile touch sheet, whose Date panel always shows one swipe-paged month at a time. |
| `weekStartsOn` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 'sun' \| 'mon' \| 'tue' \| 'wed' \| 'thu' \| 'fri' \| 'sat'` |  | `0` | First day of week in Astryx calendars. A number (0 = Sunday to 6 = Saturday) or a three-letter day name. Ignored by native date controls. |
| `presentation` | `'popover' \| 'bottom-sheet' \| 'native' \| 'adaptive-bottom-sheet' \| 'adaptive-native'` |  | `'adaptive-native'` | Which surfaces draw the date and time pickers. 'adaptive-native' (the default) uses Astryx's typed fields and popovers on a fine pointer and browser/OS controls on a coarse pointer — with per-segment Astryx fallbacks: hasSeconds, non-default timeIncrement, or timeOptionInterval retain Astryx's time field because iOS cannot express them faithfully; 'native' always uses both browser/OS controls with no fallback; 'adaptive-bottom-sheet' uses popovers on a fine pointer and Astryx's coordinated bottom sheet on a coarse pointer; 'popover' and 'bottom-sheet' force that Astryx surface on every pointer. Every value opens pickers; typed-only fields are TimeInput's alone. Use a non-native presentation when numberOfMonths, weekStartsOn, or visible dateConstraints behavior matters. Constraints are enforced on commit; min/max are forwarded as hints. hourFormat formats the closed time, while the OS picker follows the user's locale. With a calendar other than gregory or iso8601, 'native' and 'adaptive-native' use the popovers on a fine pointer and the bottom sheet on a coarse pointer, and an explicit 'native' warns in development. |
| `nativePicker` | `'touch' \| 'always' \| 'never'` |  | `'touch'` | Deprecated: use presentation ('touch' = 'adaptive-native', 'always' = 'native', 'never' = 'adaptive-bottom-sheet'). Still works exactly as released; presentation wins when both are set. With a calendar other than gregory or iso8601, 'touch' and 'always' use the popovers on a fine pointer and the bottom sheet on a coarse pointer. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the Field box around the label, control, and status. containerClassName and containerStyle take a class name and inline styles for the same box. No effect (development warning) where no Field box renders: inside InputGroup (style the group) and in a horizontal-labels FormLayout. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the row that holds the bordered date and time segments with their icons and end controls, never a native input. controlClassName and controlStyle take a class name and inline styles for the same box. Replaces root xstyle, className, and style, which this component does not accept. |

**关键词**：`datetimepicker`、`datetime`、`datepicker`、`timepicker`、`calendar`、`schedule`、`event`、`deadline`、`timestamp`

## Vue 用法

# DateTimeInput — 日期时间组合输入

- 官方来源：`src/DateTimeInput/DateTimeInput.tsx`（2235 行）+ `NativeDateSegment.tsx`（379 行）
  + `NativeTimeSegment.tsx`（399 行）+ `TouchDateTimeField.tsx`（1498 行）
  + `nativePickerSegmentStyles.ts`（136 行）+ `DateTimeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/DateTimeInput/`
- 一致性报告：[docs/parity/DateTimeInput.md](../../../../../docs/parity/DateTimeInput.md)

本 Vue 版**已移植**三个表面（由 `presentation` / 废弃的 `nativePicker` / 指针类型选择）：

| 表面 | 触发 | 实现 |
| --- | --- | --- |
| `desktop`（typed） | 默认 `adaptive-native` + 细指针、`popover` | `DateTimeInputPointerField.vue`（typed 日期/时间 + 日历弹层 + 预设时间列表） |
| `native`（OS picker） | `presentation="native"`、`nativePicker="always"`、粗指针下的 `adaptive-native` | `DateTimeInputNativeField.vue` + `NativeDateSegment.vue` / `NativeTimeSegment.vue`（`<input type="date">` + `<input type="time">` + overlay 文本） |
| `sheet`（触摸底部弹层） | `presentation="bottom-sheet"`、粗指针下的 `adaptive-bottom-sheet` | `TouchDateTimeField.vue`（只读 combobox 关闭态 + BottomSheet：Date/Time 两个面板） |

`useMediaQuery` 在 SSR 返回 false，因此服务端始终渲染 desktop typed surface，
水合后再按指针切换（与官方一致）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `DateTimeInput.vue` | 入口 SFC：表面切换（`useCalendarPresentation` + `resolvePickerPresentation`），转发 props/attrs/emits；官方 `nativeMode`（legacy/forced/adaptive）来源 |
| `DateTimeInputPointerField.vue` | 桌面 typed 表面（原主实现） |
| `DateTimeInputNativeField.vue` | 原生 OS picker 表面（Field 壳 + 两段原生控件 + 清除/Spinner；无 popover） |
| `NativeDateSegment.vue` / `NativeTimeSegment.vue` | 官方 Native*Segment 的等价实现（uncontrolled、原生事件、拒绝状态、overlay、aria） |
| `TouchDateTimeField.vue` | 触摸表面（BottomSheet + SegmentedControl 的 Date/Time 面板；日期用 `../Calendar`，时间用最小选择轮） |
| `DateTimeInput.surface.ts` | 官方 `inputPresentation.ts` + `useCalendarPresentation.ts` 纯函数等价物 |
| `DateTimeInput.dateUtils.ts` | 日期/时间解析与格式化、`useCalendarConstraints`（本地实现） |
| `DateTimeInput.types.ts` | `DateTimeInputProps` + 官方 index.ts 公开类型集合 |
| `DateTimeInput.fixtures.ts` | parity:dom 输入（34 条，含 native / bottom-sheet 表面） |
| `DateTimeInput.test.ts` | SSR + 变体 + 受控/非受控 + 键入/提交/拒绝 + 方向键 + 弹层 + 表面切换（27 cases） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方 | Vue |
| --- | --- |
| `value` + `onChange`（受控） | `value` prop + `@change` / `@update:value`；额外 `defaultValue` 支持非受控（`v-model:value`） |
| `onEntryErrorChange(error)` | `@entry-error-change` |
| `nativePicker`（deprecated） | `touch`→adaptive-native、`always`→native、`never`→adaptive-bottom-sheet（`presentation` 优先） |
| `presentation` | `popover` / `bottom-sheet` / `native` / `adaptive-bottom-sheet` / `adaptive-native`（默认）真正切换表面 |
| `ref` → date input | 子表面以模板 ref/`expose` 处理 |
| `FieldInputBaseProps`（`container*` / `control*`） | 同名 props |

### Props

`label`、`isLabelHidden`、`description`、`isOptional`、`isRequired`、`isDisabled`、
`disabledMessage`、`value` / `defaultValue`、`changeAction`、`isLoading`、`min`、`max`、
`dateConstraints`、`hasSeconds`、`hourFormat`、`timeIncrement`、`timeOptionInterval`、
`hasClear`、`placeholder`、`calendar`、`timePlaceholder`、`timeLabel`、`size`、`status`、
`onEntryErrorChange`、`entryErrorBehavior`、`width`、`labelTooltip`、`numberOfMonths`、
`weekStartsOn`、`nativePicker`、`presentation`。

### Events

- `update:value(value)` / `change(value)`：值为 `YYYY-MM-DDTHH:MM(:SS)` 或 `undefined`。
- `entry-error-change(error | null)`：日期键入/原生日期被拒绝（`unreadable` / `outOfRange`）。

## DOM 契约

- Field 外壳（`statusVariant="detached"`）；行：`<div class="astryx-date-time-input
  astryx-date-time-input__row" data-size data-status data-disabled>`。
- **typed 表面**：日期段（切换按钮 + `<input role="combobox">` + alert live region +
  clear/Spinner）+ 时间段（时钟图标 + `<input aria-label="{label} time">`）；关闭态
  弹层哨兵 `<template>`（开启时间列表时第二个）。
- **native 表面**：同一 row（额外 `astryx-date-time-input__row--native`）与两段外壳；
  日期段内 `<input type="date">`、时间段内 `<input type="time" step="60">`，各自带
  日历/时钟 toggle 按钮、`aria-hidden` overlay 文本与 alert live region；无 popover、
  无 `role="combobox"`。
- **sheet 表面**：关闭态两个只读 `<input role="combobox" inputmode="none">`（显示
  文本与 typed 表面一致）+ BottomSheet（`<dialog>` 关闭时仍挂载）；打开后
  SegmentedControl 切换 Date/Time 面板（日期面板 = 周名行 + 日历 + Save date；
  时间面板 = 时/分/秒/AM-PM 选择 + Save）。
- 主题 target：`astryx-date-time-input`、`astryx-date-time-input-date-segment`、
  `astryx-date-time-input-time-segment`、`astryx-date-time-input-toggle-icon`、
  `astryx-date-time-input-clock-icon`、`astryx-date-time-input-time-listbox`/`-time-option`；
  `astryx-input-status-icon`。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 原因 | 影响 |
| --- | --- | --- |
| `nativeDateSegments` 引擎探测 | 官方用 CSS 伪元素实测（Chromium/iOS/Firefox 分支），Vue 版以指针类型近似 | 聚焦时 overlay 是否让位给可编辑 mm/dd/yyyy 段的判定在罕见混合设备上可能不同；不影响 SSR/DOM |
| 触摸表面的月滚动/年月轮盘 | 官方复用 DateInput 目录私有的 MonthScroller/MonthYearWheels/Wheel（跨目录禁止 import 私有文件） | `TouchDateTimeField` 用已完成的 `../Calendar` + 原生 `<select>` 年/月/时间作为最小等价实现；打开态 DOM 未进 parity:dom |
| 官方 wheel 物理/弹簧/`TimeWheels` | 手势与动画子系统 | 时间选择为原生选择控件；无数值惯性/吸附动画 |
| useTypedDate/useTypedTime 完整状态机 | 共享 hooks 未移植 | 键入→解析→提交/保留文本 + Invalid 播报；无 `entryErrorBehavior` 两种时机区分、无 hidden form value |
| 非 Gregorian 历法（已实现） | 官方依赖 Temporal；本仓库 `i18n/calendarMath.ts` 纯 TS 实现 16 种 ECMA-402 历法 | 日期段文本按历法格式化（年号/闰月）；typed 键入解析接 `calendarDateParser`；非 Gregorian 聚焦显示 `e.g., …` 提示；native 日期段保持 Gregorian |
| `disabledMessage` 可见 tooltip | Tooltip 命令式 API 未移植 | 改为隐藏描述文本（AT 可发现） |
| `changeAction` 乐观更新 | 无 React `useTransition` | promise pending 近似 |
| SegmentedControl 跟随焦点/面板切换聚焦计时器 | 触摸交互细节 | 面板切换正常，但不自动把焦点移到时间面板 |

## 示例

```vue
<DateTimeInput
  label="Meeting time"
  v-model:value="meetingAt"
  :min="'2026-01-01T09:00'"
  :max="'2026-01-31T17:00'"
  hour-format="24h"
  has-clear />
```

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DateTimeInput
node scripts/parity/parity-dom.mjs DateTimeInput
node scripts/parity/parity-css.mjs DateTimeInput
node scripts/audit-contract.mjs
```

实测：test ✅ 28 / parity:dom ✅ 34 fixtures / parity:css 63 keys ✅
（0 ❌ / 0 ⚠️，含 nativePickerSegmentStyles 与触摸表面声明）/ typecheck ✅（本目录）/
audit-contract ✅。

## 一致性

# DateTimeInput 一致性报告

- 官方来源：`packages/core/src/DateTimeInput/DateTimeInput.tsx`（2235 行）
  + `NativeDateSegment.tsx`（379 行）+ `NativeTimeSegment.tsx`（399 行）
  + `nativePickerSegmentStyles.ts`（136 行）+ `TouchDateTimeField.tsx`（1498 行）
  + `DateTimeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/DateTimeInput/`
- 结论：DOM ✅（34 fixtures）/ 样式 ✅（63 style keys，0 ❌ / 0 ⚠️）/ 行为 ✅
  （三个表面：desktop typed / native OS picker / touch bottom-sheet；36 vitest cases）
- 覆盖：fixtures 34 条 — empty、value、placeholder/timePlaceholder/timeLabel 自定义、
  size sm/md/lg、hasSeconds、hourFormat 12h/24h、description、isLabelHidden、
  required、optional、disabled、status error/warning/success、loading、min/max、
  timeIncrement、timeOptionInterval 15/60、numberOfMonths、weekStartsOn、width、
  presentation='popover'；**表面**：presentation='native'（含空值/hasSeconds/status/size）、
  nativePicker='always'、presentation='bottom-sheet'（关闭态）。
  行为：受控/非受控、清除、键入日期/时间提交与拒绝、`entry-error-change`、
  方向键步进（含 min/max 约束）、日历弹层选择/Escape、预设时间列表打开与选择、
  native 日期/时间提交与合并、native 超范围拒绝、sheet 关闭态只读。

## 表面切换（官方 `resolvePickerPresentation` + `useCalendarPresentation`）

| policy | 细指针 | 粗指针 |
| --- | --- | --- |
| `adaptive-native`（默认） | desktop typed | native OS picker |
| `popover` | desktop typed | desktop typed |
| `bottom-sheet` | sheet | sheet |
| `native` | native | native |
| `adaptive-bottom-sheet` | desktop typed | sheet |

废弃 `nativePicker` 映射：`touch`→adaptive-native、`always`→native、
`never`→adaptive-bottom-sheet；`presentation` 优先。SSR 的 `useMediaQuery` 返回
false → 服务端始终渲染 desktop typed surface（与官方一致）。

## 已登记偏差 / 缺口（GAP 依赖见 docs/09）

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `nativeDateSegments` 引擎探测以指针近似 | 官方用 CSS 伪元素实测区分可编辑段/picker-only | 聚焦时 overlay 是否让位在罕见混合设备上可能不同；不影响 SSR/DOM |
| 触摸表面复用 `../Calendar` + 原生 `<select>` 年/月/时间 | 官方触摸表面用 DateInput 目录私有的 MonthScroller/MonthYearWheels/Wheel，跨组件目录禁止 import 私有文件 | `TouchDateTimeField` 的日期/时间选择为最小等价实现；打开态 DOM 未进 parity:dom |
| 官方 wheel 物理/弹簧/`TimeWheels`/SegmentedControl 聚焦计时 | 手势与动画子系统 | 时间选择为原生选择控件；面板切换不自动移焦 |
| useTypedDate/useTypedTime 状态机简化 | 官方共享 hooks（819 + 341 行）未移植 | 键入→解析→提交/保留文本 + Invalid 播报；`entryErrorBehavior` 两种时机、hidden form value 未实现 |
| 非 Gregorian 历法（已实现，已实现） | 官方依赖 Temporal；本仓库用 `i18n/calendarMath.ts` 纯 TS 实现 16 种 ECMA-402 历法 | 日期段文本走 `formatCalendarDateText`（年号/闰月/relatedYear）；typed 键入解析走 `calendarDateParser`（任意历法/locale）；非 Gregorian 空字段聚焦显示 `e.g., …` 提示；native 日期段按 `<input type="date">` 规范保持 Gregorian，策略层回退 Astryx 表面 |
| `disabledMessage` 可见 tooltip | Tooltip 命令式 API 未移植 | 改为隐藏描述文本 + `aria-describedby` |
| `changeAction` 乐观更新 | 无 React `useTransition` | promise pending 近似 |
| 软键盘（**TEMP-PENDING（W10-A04：键盘抽象已移植，触摸表面待接线）**） |

## L3 说明（63/63 ✅）

`parity:css` 的 63 个 style key 覆盖官方 DateTimeInput 目录下**全部** StyleX 声明：
`DateTimeInput.tsx`（desktop typed + nativeMode 的 nativeRow）、
`NativeDateSegment` / `NativeTimeSegment` + `nativePickerSegmentStyles`、
`TouchDateTimeField`（触摸表面）。此前的「内部占位类」已删除，全部声明改由真实
模板元素/修饰类渲染（native 两段共用 `astryx-date-time-input__native-*` 系列，
触摸表面用 `astryx-date-time-input__touch-*` 系列）。0 ❌ / 0 ⚠️ / 0 多余属性。

## 未覆盖 / 后续

- **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange`
  （函数不可 JSON 序列化）、`disabledMessage`、调用方 `aria-label`/`aria-labelledby`
  （id 连线由单测覆盖）、触摸表面**打开态**（内容为最小等价实现，关闭态已进 fixtures）。
- 原生/触摸表面的平台差异（iOS picker 关闭时写值、Android 浏览器 `showPicker`
  限制）按官方注释实现，未做真机验证。
- 非 Gregorian 历法已实现（见偏差表）；非 en locale 的 UI 文案仍走本地英文 shim（i18n 批次接线）。
- 触摸表面的软键盘接线（`useMobileKeyboard` / `keepFieldAboveKeyboard`）：共享抽象已落地，
  见 `docs/parity/composables.md` §4；本组件在后续表单批次接入。

---

## RTL（Wave 9）

- `TouchDateTimeField.vue` 的月份 chevron 对齐官方 `rtlStyles.mirror`
  （`.astryx-date-time-input__touch-arrow-icon:is([dir='rtl'] *) { transform: scaleX(-1) }`）。
- DateInput/MonthScroller 的 context direction 滚动/键盘换算由 `DateInput` 的
  `MonthScroller.vue` 提供，DateTimeInput 触摸表面复用同一组件（见 `DateInput` parity 文档）。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。