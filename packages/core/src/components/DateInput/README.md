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
| `MonthScroller.vue` / `MonthYearWheels.vue` / `Wheel.vue` / `PickerWheel.vue` | 月网格与日期轮盘。粗指针使用弹簧轮盘，精细指针使用原生滚动吸附。 |
| `DateInput.surface.ts` | 官方 `inputPresentation.ts` + `useCalendarPresentation.ts` 的纯函数等价物（可单测） |
| `DateInput.monthModel.ts` | 触摸表面的 历法月模型、6 行月网格、虚拟化几何与轮盘条目 |
| `DateInput.useTypedDate.ts` | 官方 `useTypedDate`/`useTypedDateField` 的 Vue 等价物：草稿文本、解析、拒绝种类、提交/重置、`onEntryErrorChange` |
| `DateInput.date.ts` | 官方 `utils/plainDate` + `dateParser` + `calendarDateParser`（Gregorian + en 子集） |
| `DateInput.types.ts` | `DateInputProps` + 官方 index.ts 的公开类型集合 |
| `DateInput.strings.ts` | 文案门面：`useDateInputStrings()`（`useComponentTranslator` + `generated-english/DateInput/*`；2026-11-25 替换旧 `DateInput.i18n.ts`） |
| `DateInputStatusIcon.vue` | 状态 affordance（官方 `useInputStatusIcon`）：attached 普通图标 / `tooltip` 变体可聚焦按钮 + 真实 Tooltip |
| `DateInputSurface.vue` / `DateInputClearButton.vue` | Field 表面和清除按钮，点击委托和 ARIA 工具由各输入共用 |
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
- native 表面首次聚焦时实测浏览器的日期字段伪元素。能编辑分段时，日期文字覆盖层为原生分段让位。
- 触摸月网格读取可用宽度来挂载中心两侧各三个月，按 RTL 映射偏移；方向键跨月与 Home/End 移动时恢复真实日期的焦点。滚动停稳后校正落点。
- 触摸轮盘使用拖动惯性、边界回弹、减弱动效以及循环副本。两种轮盘均支持方向键、分页键和 Home/End。
- 日历弹层复用 Calendar 并传 `calendar={typed.calendar}`；触摸表面月模型/标签已历法化
  （`DateInput.monthModel.ts` 的 `MonthModel` + `MonthLabels`）；
  TouchDateField 的日期网格由本目录 MonthScroller 渲染；
- **已清**：`statusVariant='tooltip'` 与 `disabledMessage` 已接入真实 Tooltip 表面；
  `hasClear` 的清除按钮复用 `Field/InputClearButton`（目标类/tooltip/aria 连线与官方一致）；
- `changeAction` 的 busy 语义使用本地 pending 状态。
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
