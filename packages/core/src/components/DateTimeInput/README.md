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

SSR 使用细指针默认值，水合后再按指针更新适应型策略。显式 `native` 和 `bottom-sheet` 仍渲染指定表面。

## 文件

| 文件 | 内容 |
| --- | --- |
| `DateTimeInput.vue` | 入口 SFC：表面切换（`useCalendarPresentation` + `resolvePickerPresentation`），转发 props/attrs/emits；官方 `nativeMode`（legacy/forced/adaptive）来源 |
| `DateTimeInputPointerField.vue` | 桌面 typed 表面（原主实现） |
| `DateTimeInputNativeField.vue` | 原生 OS picker 表面（Field 壳 + 两段原生控件 + 清除/Spinner；无 popover） |
| `NativeDateSegment.vue` / `NativeTimeSegment.vue` | 官方 Native*Segment 的等价实现（uncontrolled、原生事件、拒绝状态、overlay、aria） |
| `TouchDateTimeField.vue` | 触摸表面，日期复用月份滚动器和年月轮盘，时间复用 TimeInput 的 `TimeWheels` |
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
| `ref` → 日期输入 | 组件的 `el` 指向当期日期输入，同时公开 `focus()` 与 `blur()` |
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
| 原生分段 | 复用 DateInput 的浏览器探测 | 混合设备、拒绝事件和原生焦点仍待核对 |
| 底部弹层 | 复用 `MonthScroller`、`MonthYearWheels` 和 `TimeWheels` | 打开态、轮盘切换和触摸边界待浏览器对照 |
| 键入草稿 | 日期复用 `useTypedDateField`，时间表面区分立即和提交校验 | 时间重复拒绝播报与原生键盘时序仍待对照 |
| 非 Gregorian 历法（已实现） | 官方依赖 Temporal；本仓库 `i18n/calendarMath.ts` 纯 TS 实现 16 种 ECMA-402 历法 | 日期段文本按历法格式化（年号/闰月）；typed 键入解析接 `calendarDateParser`；非 Gregorian 聚焦显示 `e.g., …` 提示；native 日期段保持 Gregorian |
| `changeAction` | 三表面共用响应式乐观值和忙碌状态 | Vue 使用 Promise 结算状态，覆盖并发提交和失败后的清理 |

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
