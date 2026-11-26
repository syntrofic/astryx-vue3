# DateTimeInput 一致性报告

- 官方来源：`packages/core/src/DateTimeInput/DateTimeInput.tsx`（2235 行）
  + `NativeDateSegment.tsx`（379 行）+ `NativeTimeSegment.tsx`（399 行）
  + `nativePickerSegmentStyles.ts`（136 行）+ `TouchDateTimeField.tsx`（1498 行）
  + `DateTimeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/DateTimeInput/`
- 历史验收：34 个 DOM fixtures、63 个样式声明键和 36 个用例通过。该记录早于下面的触摸轮盘、校验和焦点更新。
- 覆盖：fixtures 34 条 — empty、value、placeholder/timePlaceholder/timeLabel 自定义、
  size sm/md/lg、hasSeconds、hourFormat 12h/24h、description、isLabelHidden、
  required、optional、disabled、status error/warning/success、loading、min/max、
  timeIncrement、timeOptionInterval 15/60、numberOfMonths、weekStartsOn、width、
  presentation='popover'；**表面**：presentation='native'（含空值/hasSeconds/status/size）、
  nativePicker='always'、presentation='bottom-sheet'（关闭态）。
  行为：受控/非受控、清除、键入日期/时间提交与拒绝、`entry-error-change`、
  方向键步进（含 min/max 约束）、日历弹层选择/Escape、预设时间列表打开与选择、
  native 日期/时间提交与合并、native 超范围拒绝、sheet 关闭态只读、
  sheet Date/Time 面板切换（`inert` / `aria-hidden` 同步）与小时滚轮提交。

## 表面切换（官方 `resolvePickerPresentation` + `useCalendarPresentation`）

| policy | 细指针 | 粗指针 |
| --- | --- | --- |
| `adaptive-native`（默认） | desktop typed | native OS picker |
| `popover` | desktop typed | desktop typed |
| `bottom-sheet` | sheet | sheet |
| `native` | native | native |
| `adaptive-bottom-sheet` | desktop typed | sheet |

废弃 `nativePicker` 映射：`touch`→adaptive-native、`always`→native、
`never`→adaptive-bottom-sheet；`presentation` 优先。SSR 先采用细指针默认值，显式 `native` 和 `bottom-sheet` 仍按指定表面渲染。

## 已登记偏差 / 缺口（GAP 依赖见 docs/09）

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 原生与混合表面 | 日期和时间段共享浏览器可编辑分段探测。显式 `native` 交给系统选择器，自适应原生和旧版 always 在带秒数、指定步长或预设选项时保留文本时间。日期拒绝优先展示，同时出现的时间拒绝由时间 alert 播报 | 混合设备、原生选择器和实际读屏待核对 |
| 触摸表面 | `MonthScroller` 和 `MonthYearWheels` 复用 DateInput 的月序、历法和可选范围。时间使用共享 `TimeWheels`，粗指针使用惯性、弹簧和循环分钟列，细指针按独立列选择 | 日期位于 min/max 当天时，时间轮盘按该日界限限制，选择其他日期时重新夹取时间。细指针月轮盘只移动浏览月份 |
| 键入、提交和表单值 | 日期使用共享 typed-date，时间与 TimeInput 共享 `useTypedTime` 和本地化解析。时间列表保持文本输入焦点，仅键盘和键入高亮滚动选项 | 支持 FormLayout 默认、完整输入与 blur/Enter 两种报错时机。保留无法解析的日期草稿时，用隐藏域提交上次有效日期文本。重复拒绝、同帧替换和实际读屏等待核验 |
| 非 Gregorian 历法 | `i18n/calendarMath.ts` 实现 ECMA-402 历法，日期段按历法解析和格式化 | native 日期段遵守 `<input type="date">` 的 Gregorian 契约，策略层回退 Astryx 表面 |
| `changeAction` | 三表面共用已提交值、乐观草稿和忙碌状态 | 防止较早结束的请求覆盖较新的值，原生和触摸表面等待动作期间可继续编辑 |
| 焦点 | 保存日期后将焦点交给时间分段，清除后归还日期段，面板切换同步 `inert` / `aria-hidden` | 原生选择器和软键盘关闭的浏览器时序待对照 |

## L3 说明（63/63 ✅）

`parity:css` 的 63 个 style key 覆盖官方 DateTimeInput 目录下**全部** StyleX 声明：
`DateTimeInput.tsx`（desktop typed + nativeMode 的 nativeRow）、
`NativeDateSegment` / `NativeTimeSegment` + `nativePickerSegmentStyles`、
`TouchDateTimeField`（触摸表面）。此前的「内部占位类」已删除，全部声明改由真实
模板元素/修饰类渲染（native 两段共用 `astryx-date-time-input__native-*` 系列，
触摸表面用 `astryx-date-time-input__touch-*` 系列）。0 ❌ / 0 ⚠️ / 0 多余属性。

## 未覆盖 / 后续

- **L2 未覆盖**：`hasClear`、函数型日期约束和回调、`disabledMessage`、调用方 `aria-label` / `aria-labelledby`，以及触摸表面打开态。
- 原生/触摸表面的平台差异（iOS picker 关闭时写值、Android 浏览器 `showPicker`
  限制）按官方注释实现，未做真机验证。
- 粗指针滚轮跨列转动、受控值变化和本地化读屏尚未在浏览器对照。软键盘视口调整和原生关闭时序见 `docs/parity/composables.md` §4。

---

## 日期和时间浮层

日期段复用共享 Popover 的自动聚焦、关闭按钮和焦点回退。日期草稿提交沿用固定版的 Enter 默认行为。时间列表在指针点击结束后打开，以字段和图层事件路径判断外部按压。列表关闭时清除高亮并卸载选项。触摸和读屏行为待浏览器验收。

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

本轮仅核对源码。
