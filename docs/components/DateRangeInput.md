# Date Range Input

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / DateInput · 官方源码 `DateRangeInput`（1010 行）

DateRangeInput lets users select a start and end date from a dual-month calendar popover. Use it for filtering data by time period, report generation, analytics dashboards, and booking flows.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hide the label. |
| `description` | `string` |  | `` | Helper text displayed below the label. |
| `isOptional` | `boolean` |  | `false` | Show an "(optional)" indicator. |
| `isRequired` | `boolean` |  | `false` | Mark the field as required. |
| `isDisabled` | `boolean` |  | `false` | Disable the trigger and picker. The trigger stays focusable and exposes `aria-disabled`; opening is blocked. |
| `disabledMessage` | `string` |  | `` | Explains why the input is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and describes the trigger (activation stays blocked). Use this instead of wrapping a disabled DateRangeInput in Tooltip. |
| `value` | `DateRange \| null` | ✅ | `` | Selected date range or null. Import the `DateRange` type from `@astryxdesign/core/DateRangeInput`; it is `{start: ISODateString, end: ISODateString}`. Do NOT redeclare your own DateRange type; use the exported one so TypeScript structurally matches. |
| `onChange` | `(value: DateRange \| null) => void` | ✅ | `` | Callback when the range changes. Called with null on clear. |
| `changeAction` | `(value: DateRange \| null) => void \| Promise<void>` |  | `` | Async action fired after onChange. Drives optimistic UI updates via useTransition. |
| `isLoading` | `boolean` |  | `false` | Whether the input is in a loading state. Disables interaction and shows a spinner. |
| `min` | `ISODateString` |  | `` | Minimum selectable date. `ISODateString` is a template literal type (`\`${number}${number}${number}${number}-${number}${number}-${number}${number}\``). Pass a string literal like `"2026-01-28"`, not a runtime string variable. Import it from `@astryxdesign/core/Calendar` or use `as ISODateString` if computing the value dynamically. |
| `max` | `ISODateString` |  | `` | Maximum selectable date. Same template literal type as `min`: use a YYYY-MM-DD string literal or cast with `as ISODateString`. |
| `dateConstraints` | `Array<(date: Date) => boolean>` |  | `` | Custom constraint functions to disable specific dates. |
| `maxRangeSpan` | `number` |  | `` | Maximum days a selected range may span, counting both endpoints (`7` = a 7-day window, start + 6). Once a start is picked, days beyond this distance are disabled so the range cannot stretch past the cap. Rolling window relative to the start; for fixed calendar bounds use `min`/`max`. Constrains selection only; it never rewrites a `value` already wider than the cap (flag that with `status`). |
| `minRangeSpan` | `number` |  | `` | Minimum days a selected range must span, counting both endpoints (`2` forbids a single-day range). Once a start is picked, days closer than this are disabled. Clicking the start again commits a one-day range when allowed, or cancels the in-progress selection when the minimum is longer. Defaults to 1 (same-day start and end allowed). |
| `presets` | `Array<DateRangePreset>` |  | `` | Preset ranges shown as quick-select options beside the calendar, or above it when the two do not fit side by side. A preset is disabled when either endpoint violates min, max, or dateConstraints, or when its span violates minRangeSpan or maxRangeSpan. |
| `hasClear` | `boolean` |  | `true` | Shows a clear button when a range is selected. |
| `placeholder` | `string` |  | `'Select date range'` | Placeholder text when no range is selected. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size of the trigger. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Status indicator for error, warning, or success states. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip hides the message box and surfaces it in a tooltip on the status icon. |
| `labelTooltip` | `string` |  | `` | Tooltip text via info icon at label end. |
| `numberOfMonths` | `1 \| 2` |  | `2` | Number of months in the calendar. |
| `weekStartsOn` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 'sun' \| 'mon' \| 'tue' \| 'wed' \| 'thu' \| 'fri' \| 'sat'` |  | `0` | First day of week in the calendar. A number (0 = Sunday to 6 = Saturday) or a three-letter day name. |
| `calendar` | `'gregory' \| 'iso8601' \| 'buddhist' \| 'roc' \| 'japanese' \| 'persian' \| 'indian' \| 'hebrew' \| 'chinese' \| 'dangi' \| 'coptic' \| 'ethiopic' \| 'ethioaa' \| 'islamic-civil' \| 'islamic-tbla' \| 'islamic-umalqura'` |  | `the InternationalizationProvider's calendar, else 'gregory'` | The calendar the trigger text and the popover calendar show, such as persian, hebrew, or buddhist. value, onChange, min, max, and presets stay Gregorian ISO dates. The field has no typed entry. Calendars other than gregory, iso8601, buddhist, roc, and japanese need Temporal, native or a polyfill the application loads; without it the field shows Gregorian dates and warns in development. Month starts in the Chinese and Dangi calendars come from the runtime's Temporal; when you render on the server, load the same Temporal implementation on the server and in the browser. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the Field box around the label, control, and status. containerClassName and containerStyle take a class name and inline styles for the same box. No effect (development warning) where no Field box renders: inside InputGroup (style the group) and in a horizontal-labels FormLayout. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the bordered element that holds the text, icons, and end controls, never the native input. controlClassName and controlStyle take a class name and inline styles for the same box. Replaces root xstyle, className, and style, which this component does not accept. |

**关键词**：`daterangepicker`、`daterange`、`range`、`calendar`、`filter`、`analytics`、`period`、`schedule`

## Vue 用法

# DateRangeInput — 日期范围选择

- 官方来源：`src/DateRangeInput/DateRangeInput.tsx`（992 行）+ `DateRangeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/DateRangeInput/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `value` + `onChange`（完全受控） | `value` prop + `@change` / `@update:value`；额外 `defaultValue` 支持非受控（`v-model:value`） |
| `FieldInputBaseProps`（`container*` / `control*`） | 同名 props，经 `useFieldInputStyling` 落到 Field 盒 / 控件盒 |
| `children` | 无（无内容型子节点） |
| `ref` → trigger button | 不转发（Vue 用模板 ref；需要时可经 `expose` 扩展） |

### Props

`label`、`isLabelHidden`、`description`、`isOptional`、`isRequired`、`isDisabled`、
`disabledMessage`、`value` / `defaultValue`、`changeAction`、`isLoading`、`min`、`max`、
`dateConstraints`、`maxRangeSpan`、`minRangeSpan`、`presets`、`hasClear`、`placeholder`、
`size`（`sm`/`md`/`lg`）、`status`、`statusVariant`、`width`、`labelTooltip`、
`numberOfMonths`（1/2）、`calendar`、`weekStartsOn`。

### Events

- `update:value(value)` / `change(value)`：范围变化（清除时 `null`）。
- `v-model:value` 可用；受控时组件自己不写内部状态（ADR-5）。

## DOM 契约

- Field 外壳（官方同款）：`<div class="astryx-field">` + label + 控件槽 + 状态框。
- 控件盒：`<div class="astryx-date-range-input" data-size data-status data-disabled>`
  （内部 `inputWrapperStyles` 类与 Field 共享）。
- 顺序：日历切换按钮（`tabindex="-1"`，`aria-label` Open/Close calendar，图标带
  `data-state="collapsed|expanded"` 的 `astryx-date-range-input-toggle-icon`）→
  范围触发器 `<button id type="button" aria-expanded aria-haspopup="dialog">` →
  清除按钮（`hasClear` 且非空）→ VisuallyHidden（调用方 `aria-labelledby` 时）→
  Spinner（busy）→ 状态图标（非 detached）→ 关闭态惰性 `<template>` 弹层哨兵。
- 弹层（打开后客户端渲染）：预设区间 `role="group"` + 日历，`role="dialog"`。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 原因 | 影响 |
| --- | --- | --- |
| Popover 用 `Layer` 组合 | `Popover` 组件已移植，但官方 `usePopover` hook 未作为公开 API 移植（TEMP-PENDING） | 打开/关闭、Escape、外部点击、焦点陷阱可用；无 usePopover 的测量/退出动画/触摸 bottom sheet |
| 非 Gregorian 对齐日历（persian/hebrew/…） | ✅ 已实现 | 显示格式化走 `i18n/calendarSystem.ts`（16 种 ECMA-402 历法，纯 TS 无 Temporal）；`calendar` prop 直接生效，Range 文本/可访问名按历法格式化 |
| `disabledMessage` 可见 tooltip | **TEMP-PENDING 接线**（`Tooltip` 已移植） | 改为 VisuallyHidden 文本 + `aria-describedby`（AT 可发现，无悬停气泡） |
| `statusVariant="tooltip"` | 同上（Tooltip 已移植，未接线） | 图标非交互 + 隐藏消息描述（无 focusable info-tip 按钮） |
| `changeAction` 的乐观更新 | 无 React `useTransition` | 以 promise pending 近似（`isBusy` 期间控件不可交互） |
| 官方 Calendar 的 `useCalendarConstraints` 共享 hook | Calendar **已移植**；共享 hook 未单独导出 | 弹层复用 `Calendar` 组件；约束在 `DateRangeInput.dateUtils.ts` 内实现同语义子集 |
| 弹层表面的 3 个 CSS 变量 | **代码偏差（待修，已登记 docs/09）** | `--color-surface-raised` / `--radius-overlay` / `--shadow-overlay` 在官方 0.7.17 中不存在 → 背景/圆角/阴影静默失效；见 [09-known-gaps.md](../../../../../docs/09-known-gaps.md) |

## 示例

```vue
<DateRangeInput
  label="Reporting period"
  v-model:value="range"
  :min="'2026-01-01'"
  :max="'2026-12-31'"
  :max-range-span="31"
  :presets="[
    {label: 'Last 7 days', getRange: () => ({start: '2026-11-18', end: '2026-11-24'})},
  ]" />
```

## 验收

- `vitest run packages/core/src/components/DateRangeInput`：15 passed
- `parity:dom DateRangeInput`：22 fixtures ✅
- `parity:css DateRangeInput`：15 style keys ✅（0 ❌ / 0 ⚠️）

## 一致性

# DateRangeInput 一致性报告

- 官方来源：`packages/core/src/DateRangeInput/DateRangeInput.tsx`（992 行）+ `DateRangeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/DateRangeInput/`
- 结论：DOM ✅（22 fixtures）/ 样式 ✅（15 style keys）/ 行为 ✅（20 vitest cases）
- 覆盖：fixtures 22 条 — empty、placeholder、value（跨年/同年）、size sm/md/lg、
  description、isLabelHidden、required、optional、disabled、status error/warning/success、
  statusVariant='detached'、loading、min/max、range-spans、numberOfMonths、
  weekStartsOn、width。行为：受控/非受控、清除、预设区间（active/disabled/span 校验）、
  弹层开合与 Escape、日历两次点击提交区间、maxRangeSpan 禁用远端日期。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| Popover 用 `Layer` 组合代替官方 `usePopover` | `usePopover` 未作为公开 API 导出（G15：公开 API/共享模块；内部等价能力由 Popover/Layer 提供，无用户可见缺口） | 打开/关闭、Escape、外部点击、焦点陷阱可用；无 usePopover 的测量/退出动画/触摸 bottom sheet（后者归 W10-A03） |
| 非 Gregorian 对齐日历（persian/hebrew/…） | ✅ 已实现（已实现）：显示格式化走 `i18n/calendarSystem.ts` 的 16 种 ECMA-402 历法实现（纯 TS、无 Temporal） | 触发器/可访问名文本按 `calendar` 格式化；单测覆盖 persian/hebrew/umalqura/japanese/chinese |
| `disabledMessage` 可见 tooltip 未实现 | Tooltip 命令式 `renderTooltip` API 未移植 | 改为 VisuallyHidden 描述文本 + `aria-describedby`（AT 可发现；无悬停气泡） |
| `statusVariant='tooltip'` 交互 | 同上 | 状态图标非交互 + 隐藏消息描述；无 focusable info-tip 按钮 |
| `changeAction` 的 useOptimistic/useTransition | Vue 无对应渲染模型 | promise pending 近似：进行中 `isBusy` 禁用交互 |
| `useCalendarConstraints` / `useToday` / `formatCalendarDate` 共享 utils | 官方 `utils/plainDate`、`Calendar/hooks` 未移植 | `formatCalendarDate` / `calendarMonthOf` 已改用 `i18n/calendarSystem.ts` 的 16 历法实现；`useToday` / `useCalendarConstraints` 仍是目录内等价物（SSR today=null，与官方一致） |

## 未覆盖 / 后续

- **L2 未覆盖**：`hasClear`（默认 true）且 value 非 null（官方清除按钮内嵌
  Button+Tooltip，SSR 输出悬空 tooltip id，无法无损对齐）、`presets`/`dateConstraints`
  （函数不可 JSON 序列化）、`disabledMessage`、`statusVariant='tooltip'`、
  调用方 `aria-label`/`aria-labelledby`（id 连线由单测覆盖）。
- **L3 未覆盖**：`inputWrapperStyles` / `inputDisabledFocusStyles` / `focusOutlineStyles`
  来自共享模块（Field / utils），声明在对应组件目录，属「覆盖不足」预期。
- 已复用并行落地的 `../Calendar`（range 模式）与 `../../i18n`（translator + locale）；
  非 Gregorian 日历已由 `i18n/calendarSystem.ts` 补齐（16 种，见偏差表）。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。