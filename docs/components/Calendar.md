# Calendar

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Form Controls / Calendar · 官方源码 `Calendar`（3131 行）

Calendar lets the user pick a date or date range from a month grid. Use it in booking flows, scheduling UIs, date filters, or anywhere the user needs to see surrounding dates for context.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `mode` | `'single' \| 'range'` |  | `'single'` | Selection mode. |
| `value` | `ISODateString \| DateRange \| null` |  | `` | Controlled selected value. Use null for no selection; omit value or pass undefined for uncontrolled mode. |
| `defaultValue` | `ISODateString \| DateRange` |  | `` | Uncontrolled default value. |
| `onChange` | `Function` |  | `` | Selection callback. |
| `numberOfMonths` | `1 \| 2` |  | `1` | Number of months to display. |
| `min` | `ISODateString` |  | `` | Minimum selectable date. |
| `max` | `ISODateString` |  | `` | Maximum selectable date. |
| `dateConstraints` | `Array<(date: Date) => boolean>` |  | `` | Custom constraint functions. |
| `maxRangeSpan` | `number` |  | `` | Range mode: max days a range may span, both endpoints counted (7 = a 7-day window). Caps the window from the picked start; before a start is picked every day stays selectable. |
| `minRangeSpan` | `number` |  | `` | Range mode: min days a range must span, both endpoints counted (2 forbids a single-day range). Clicking the start again commits a one-day range when allowed, or cancels the in-progress selection when the minimum is longer. Default 1. |
| `focusDate` | `ISODateString` |  | `` | Controlled visible month. Unset, the calendar opens on the selected date, else on today clamped into the min/max window. |
| `onFocusDateChange` | `(focusDate: ISODateString) => void` |  | `` | Navigation callback. |
| `handleRef` | `React.Ref<CalendarHandle>` |  | `` | Imperative handle for calendar navigation, including navigateTo(). |
| `hasOutsideDays` | `boolean` |  | `true` | Show days from adjacent months. |
| `hasWeekNumbers` | `boolean` |  | `false` | Show ISO 8601 week numbers. They are ISO 8601 week numbers in every calendar system. |
| `hasVariableRowCount` | `boolean` |  | `false` | Give each month only the rows it needs. The default fixed 6-row grid keeps the same height from month to month; a variable row count trades that fixed height for a more compact grid. |
| `weekStartsOn` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 'sun' \| 'mon' \| 'tue' \| 'wed' \| 'thu' \| 'fri' \| 'sat'` |  | `0` | First day of week. Accepts a number (0=Sunday) or a three-letter day name (e.g. "mon"). |
| `calendar` | `'gregory' \| 'iso8601' \| 'buddhist' \| 'roc' \| 'japanese' \| 'persian' \| 'indian' \| 'hebrew' \| 'chinese' \| 'dangi' \| 'coptic' \| 'ethiopic' \| 'ethioaa' \| 'islamic-civil' \| 'islamic-tbla' \| 'islamic-umalqura'` |  | `the InternationalizationProvider calendar, else gregory` | Calendar system the grid shows, such as 'persian', 'hebrew', or 'islamic-umalqura'. It sets the months, their names, and month and year navigation. value, min, max, focusDate, and every callback stay Gregorian ISO dates. Calendars other than gregory, iso8601, buddhist, roc, and japanese need Temporal; where the runtime lacks it, load a polyfill such as temporal-polyfill/full/global on the server and in the browser, or the grid shows Gregorian months. Month starts in the Chinese and Dangi calendars come from the runtime's Temporal, and some polyfills start a few months one day apart from native Temporal; when server and browser markup must match, use one implementation on both sides, such as installImplementation() from temporal-polyfill/full/shim, which replaces a native Temporal. |

**关键词**：`calendar`、`datepicker`、`date picker`、`rangepicker`、`date range`、`monthview`、`daypicker`

## Vue 用法

# Calendar（日历）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Calendar/)
> `Calendar.tsx`（1519 行）+ `styles.ts`（329）+ `hooks/`（607）+ `dayCellUtils.ts`（301）+
> `getInitialFocusDate.ts`（179）+ `getWeekdayHeaderNames.ts`（88）+ `weekdayHeaderNames.generated.ts` +
> `utils.ts` + `index.ts` + `Calendar.doc.mjs`。合计约 3131 行。
> 一致性报告：[docs/parity/Calendar.md](../../../../../docs/parity/Calendar.md)。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Calendar.vue` | 组件根：受控/非受控值、月份状态、月导航、范围选择、播报、`navigateTo` 句柄、根/头部/月份容器样式 |
| `CalendarMonthGrid.vue` | 官方私有 `MonthGrid`：`role=grid` 网格、周行、roving tabindex + 方向键/Home/End/PageUp/PageDown、待聚焦（焦点保持） |
| `CalendarDayCell.vue` | 官方私有 `DayCell`：`role=gridcell` + 日按钮、范围/预览背景、选中/今日/禁用状态 |
| `Calendar.types.ts` | 官方导出的全部类型（Props union、CalendarHandle、ISODateString、DayOfWeek、DateRange、PlainDate、CalendarSystem、CalendarDay、hooks 的 Options/Return） |
| `Calendar.utils.ts` | 官方 `utils/plainDate.ts` 的 Calendar 子集 + 日期格式化（UTC 固定时区，DST 免疫） |
| `Calendar.calendarSystem.ts` | 官方 `utils/calendarSystem.ts` 的转出面：实现在 `i18n/calendarSystem.ts`（16 种 ECMA-402 历法，纯 TS，无 Temporal）+ `resolveShownCalendar` |
| `Calendar.getInitialFocusDate.ts` | 打开月份选择（focusDate > value > today 钳制到 min/max） |
| `Calendar.dayCellUtils.ts` | 日格子状态/范围圆角/邻居连续性纯函数 |
| `Calendar.getWeekdayHeaderNames.ts` + `weekdayHeaderNames.generated.ts` | CLDR 星期表头（官方生成文件原样拷贝） |
| （i18n） | 直接使用 `src/i18n` 的 `useComponentTranslator()` + `registerEnglishFallback(generated-english/Calendar/Calendar.generated)` + `useLocale()`；不再有本地 `Calendar.i18n.ts` 英文 shim。 |
| `useCalendarDays.ts` / `useCalendarConstraints.ts` / `useCalendarNavigation.ts` | 官方同名 hooks 的 Vue composable 形态（`MaybeRefOrGetter` 入参） |
| `Calendar.fixtures.ts` | parity:dom 输入，21 条 |
| `Calendar.test.ts` | 28 用例：SSR 结构/受控非受控/键盘/范围/今日/约束/纯函数 |
| `index.ts` | 导出 `Calendar` + hooks + 工具别名 + 类型（对齐官方 `index.ts` 导出集合） |

## DOM 契约

```html
<div class="astryx-calendar" data-mode="single">
  <div class="astryx-calendar__header">
    <button class="astryx-button astryx-calendar-nav" data-nav="prev" data-variant="ghost"
            data-size="md" data-elevation="none" data-astryx-edge-comp="" data-astryx-pressable=""
            aria-label="Previous month">…</button>
    <span class="astryx-calendar__month-label">March 2026</span>
    <button … data-nav="next" aria-label="Next month">…</button>
  </div>
  <div class="astryx-calendar__months"          <!-- 月份未知时：aria-hidden="true" inert -->
    <div class="astryx-calendar__month-grid">
      <div role="grid" aria-label="March 2026" [aria-multiselectable="true"]>
        <div role="row">
          <div role="columnheader">…Sun…</div> ×7       <!-- 周数列开启时多一个 VisuallyHidden "week" -->
        </div>
        <div role="row">
          <div role="rowheader">11</div>                 <!-- hasWeekNumbers -->
          <div role="gridcell" [aria-selected="true"]>
            <div class="astryx-calendar-range" [data-start="start"] [data-end="end"] />
            <div class="astryx-calendar-range-preview" [data-start] [data-end] />
            <button class="astryx-calendar-day"
                    data-date="2026-03-10" aria-label="Tuesday, March 10, 2026"
                    [aria-disabled="true"] [aria-current="date"] tabindex="0|-1"
                    [data-selected="selected"] [data-today="today"] [data-in-range="in-range"]
                    [data-disabled="disabled"] [data-marker="today-only|today-in-range"]
                    data-astryx-pressable="">10</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

主题面（`themeProps` 逐字符一致）：
- 根 `.astryx-calendar` + `data-mode`；
- 导航按钮 `.astryx-button.astryx-calendar-nav` + `data-nav`（禁用时 `data-disabled="disabled"`）；
- 日按钮 `.astryx-calendar-day` + `data-selected` / `data-today` / `data-disabled` / `data-in-range` / `data-marker`；
- 范围背景 `.astryx-calendar-range` + `data-start` / `data-end`；
- 预览背景 `.astryx-calendar-range-preview` + `data-start` / `data-end`。

内部元素只使用 `astryx-calendar__*` / `astryx-calendar__*--*` 内部类（L2 归一化忽略）。

## Vue API 映射（与官方 props 同名同义）

| 官方 | Vue 形态 |
| --- | --- |
| `mode` / `numberOfMonths` / `min` / `max` / `dateConstraints` / `maxRangeSpan` / `minRangeSpan` / `hasOutsideDays` / `hasWeekNumbers` / `hasVariableRowCount` / `weekStartsOn` / `calendar` / `xstyle` | 同名 props |
| `value` / `defaultValue` | 同名 props（`value` 提供即受控，含 `null`） |
| `onChange(value[, valueAsDate])` | ① 同名 prop（React 迁移兼容）；② `@change` 事件；两者都通过 `emit('change', …)` 通道触发（不会重复调用） |
| `focusDate` / `onFocusDateChange` | 同名 props；两者同时提供即「可见月份受控」（官方同款判定）。事件形态 `@focus-date-change` |
| `v-model` 支持 | `v-model:value` / `v-model:focus-date`（`update:value` / `update:focusDate`） |
| `ref` | 模板 `ref`（暴露根元素） |
| `handleRef` / `CalendarHandle.navigateTo` | 模板 `ref` + `defineExpose({navigateTo})`：`calendarRef.value.navigateTo('2026-07-04')`；`handleRef` prop 仅为兼容而接收 |
| `children` | 无（Calendar 无内容插槽） |

## 键盘 / 无障碍（逐条对齐官方）

| 按键 | 行为 |
| --- | --- |
| `ArrowLeft/Right/Up/Down` | 在 7 列几何上移动到相邻可聚焦日（禁用/占位格跳过；`aria-disabled` 的日不可聚焦） |
| 行首/行尾越界 | 跨月导航：目标日解析后按最小位移切月，焦点落在目标日（`pendingFocus`） |
| `Home` / `End` | 当前周行首个/最后一个可聚焦日 |
| `Ctrl/Cmd + Home` / `End` | 网格首个/最后一个可聚焦日 |
| `PageUp` / `PageDown` | 上/下一个月；`Shift` 时上/下一年（保持日，越界钳制到当月最后一天） |
| `Escape` | 取消进行中的范围选择（range 模式） |
| `Enter` / `Space` | 原生 button 激活 = 选择日期 |

- grid：`role="grid"` + `aria-label`（月份标签）；range 模式 `aria-multiselectable="true"`；
- 表头：`role="columnheader"`（7 个；周数列开启时 +1 个含 `VisuallyHidden` 的 "week" 列）；
- 单元格：`role="gridcell"` + `aria-selected`（单日选中 / 范围内）；
- 日按钮：`aria-label`（含 selected / range start / range end / in range 后缀，本地化文案）、
  `aria-disabled`、`aria-current="date"`、roving `tabindex`；
- 月切换时通过共享 live region 播报新的月份标签；范围选择开始/取消/完成也走同一 polite 通道。

## 行为要点

- **打开月份**：`focusDate` > 选中值所在月 > today（钳制进 min/max；`numberOfMonths=2` 时最后一屏落在 max 的月份）。SSR/水合期 `today` 未知 → 渲染 stand-in 月份（1970-01）网格，容器 `aria-hidden` + `inert` 且不可见，水合完成后切到真实月份（与官方一致，无布局跳动）。
- **焦点保持**：键盘跨月/PageUp/PageDown 后，由目标月份网格接管 `pendingFocus`：把目标日提升为唯一 tab stop 并 `focus()`；若目标日被禁用则取当月第一个可用日；受控父级拒绝切月时 pending 目标在下次非目标焦点移动/失焦时丢弃。
- **范围选择**：第一次点击开始（播报 start），第二次点击提交 `{start,end}`（自动排序）；再次点击起点时，`minRangeSpan>1` 取消选择，否则提交单日范围；悬停显示预览背景（含邻居不连续时的端帽圆角）。
- **roving tabindex**：种子优先「可见且可用的选中日 > today > 当月第一个可用日」；挂载/聚焦/单元格变化后修复，保证网格始终只有一个 Tab stop。

## 已知偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| i18n 运行时 | ✅ 已接线（Wave 9）：`useComponentTranslator()` + `registerEnglishFallback(generated-english/Calendar)` + `useLocale()`；文案、月份标签、星期头、日格 aria-label 随 Provider locale 变化。 |
| 历法系统 | 官方 16 种 ECMA-402 历法全部支持（`gregory` / `iso8601` / `buddhist` / `roc` / `japanese` / `persian` / `indian` / `hebrew` / `chinese` / `dangi` / `coptic` / `ethiopic` / `ethioaa` / `islamic-civil` / `islamic-tbla` / `islamic-umalqura`）。官方依赖运行时 `Temporal`；本仓库无 Temporal，由 `i18n/calendarMath.ts`（纯 TS、零依赖）实现换算，`i18n/calendarMath.test.ts` 以宿主 `Intl`（ICU）逐日交叉验证。未知标识仍回退 gregory + warnOnce。 |
| `useGridFocus` | 官方共享 hook 未在 `composables/` 移植；Calendar 在 `CalendarMonthGrid.vue` 内逐行移植了其 Calendar 用到的逻辑（含 RTL 方向懒解析）。待 composables 提供 `useGridFocus` 后替换。 |
| `handleRef` | React `Ref<CalendarHandle>` → Vue 模板 ref + `defineExpose({navigateTo})`（同文件 README 有示例）。 |
| 共享样式模块 | `focusOutline.stylex` / `interactionOverlay.stylex` / `rtlStyles` 的声明内联进 SFC（Vue 无法跨模块复用 StyleX atom）；parity:css 的 `content` ⚠️ 见 parity 文档。 |

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Calendar} from '@syntrofic/core/Calendar';
import type {ISODateString, DateRange} from '@syntrofic/core/Calendar';

const date = ref<ISODateString | null>('2026-03-15');
const focus = ref<ISODateString>('2026-03-01');
const range = ref<DateRange | null>(null);
</script>

<template>
  <!-- 受控单日 -->
  <Calendar v-model:value="date" v-model:focus-date="focus" :min="'2026-03-01'" :max="'2026-03-31'" />

  <!-- 范围模式 -->
  <Calendar mode="range" v-model:value="range" :number-of-months="2" has-week-numbers />

  <!-- 命令式导航 -->
  <Calendar ref="calendar" />
</template>
```

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Calendar
node scripts/parity/parity-css.mjs Calendar
node scripts/parity/parity-dom.mjs Calendar
node scripts/audit-contract.mjs
```

结果：**vitest 28/28 ✅**；**parity:dom 21/21 ✅**；**parity:css 38 keys · ✅38 · ⚠️0 · ❌0 · 多余属性 0**（2026-11-24 复跑；早期 `content` 的 ⚠️ 已由 parity 口径更新消除）。

## 一致性

# Calendar 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Calendar/`：`Calendar.tsx`（1519 行）+
  `styles.ts`（329）+ `hooks/useCalendarConstraints.ts`(166) / `hooks/useCalendarDays.ts`(188) /
  `hooks/useCalendarNavigation.ts`(224) + `dayCellUtils.ts`(301) + `getInitialFocusDate.ts`(179) +
  `getWeekdayHeaderNames.ts`(88) + `weekdayHeaderNames.generated.ts` + `utils.ts` + `index.ts` +
  `Calendar.doc.mjs`（合计约 3131 行，含 hooks 文档）
- Vue 实现：`packages/core/src/components/Calendar/`（`Calendar.vue` / `CalendarMonthGrid.vue` /
  `CalendarDayCell.vue` / `.types.ts` / `Calendar.utils.ts` / `Calendar.calendarSystem.ts`（薄封装，
  实现在 `packages/core/src/i18n/calendarSystem.ts`）/ `Calendar.getInitialFocusDate.ts` /
  `Calendar.dayCellUtils.ts` / `Calendar.getWeekdayHeaderNames.ts` / `weekdayHeaderNames.generated.ts` /
  `useCalendarDays.ts` / `useCalendarConstraints.ts` / `useCalendarNavigation.ts` / `.fixtures.ts` /
  `.test.ts` / `index.ts` / `README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**；16 种 ECMA-402 历法（含 persian/hebrew/chinese/dangi/hijri 系）
  全部实现（`i18n/calendarMath.ts`，纯 TS、不依赖 Temporal）；共享 `useGridFocus` 仍按
  代码复用方式登记（无行为差异）

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs Calendar`：**fixtures ✅ 21 / ❌ 0**（组件 1/1）
- `node scripts/parity/parity-css.mjs Calendar`：**keys 38 · ✅ 37 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - ⚠️ `dayCellStyles.day` 的 `content`：官方 spec 归一为空字符串 `""`，我们声明的 `content: ''`
    原始值仍带引号，parity 工具对「官方空值」无法等价匹配（BottomSheet 等组件同样登记过该工具限制；
    声明本身与官方同值：`content: ''` ≡ `content: ""`）。
- `node_modules/.bin/vitest run packages/core/src/components/Calendar`：**48/48 ✅**
- `node scripts/audit-contract.mjs`：Calendar 目录无阻塞项（README / parity 文档 / 6 件套齐备）

## 覆盖

fixtures 21 条：`default`（月份未知 stand-in 分支）/ `focus-date` / `single-value` /
`single-default-value` / `range-value` / `range-default-value` / `disabled-nav-bounds`（min/max 同时禁用
prev/next 与越界日）/ `min-max-window` / `week-numbers`（列头 + rowheader）/ `no-outside-days`（空占位格）/
`week-starts-monday` / `week-starts-saturday` / `variable-rows`（2 月 4 行）/ `two-months` /
`two-months-range`（跨月范围）/ `two-months-clamped`（`numberOfMonths=3` clamp 到 1）/
`unknown-calendar-fallback`（未知标识 → gregory + warnOnce，两实现一致）/ `buddhist-calendar` /
`japanese-calendar`（和历 era 标签）/ `roc-calendar`（民国年）/ `iso8601-calendar`
（Gregorian-aligned 年份偏移与标签格式）。

> 非 Gregorian 历法的渲染不进 parity:dom：官方实现依赖 `Temporal`，本运行时没有 Temporal 时官方
> 回退 gregory，**无法**与本仓库的原生实现逐节点对照（本仓库不再回退）。该路径改由单测
> 以宿主 `Intl.DateTimeFormat`（ICU）为对照验证，见「历法系统」一节。

单测额外覆盖（历法相关）：16 种历法各一条「月标签 = 日历月中间日的 Intl 独立格式化」+ 网格
42 格 / 月首月末 / outside 日 / 星期起点 / 本月格数 = 历法月长；persian 下一月导航 = 历法月步进；
iso8601 走 gregory 标签。其余单测覆盖：SSR role 结构（grid/gridcell/columnheader/rowheader、aria-label、aria-multiselectable、
aria-selected、aria-current、aria-disabled）、受控/非受控 value 与 defaultValue、受控/非受控 focusDate、
`navigateTo` 句柄、方向键/Home/End/Ctrl+Home/End/PageUp/PageDown 与跨月焦点保持、禁用日跳过、
范围选择（正向/反向/取消/Escape）、`dateConstraints`、`getInitialFocusDate`/`computeDayCellState`/ISO 周数纯函数。

## DOM 结构对照（逐节点复刻）

```
div.astryx-calendar[data-mode]
├─ div.astryx-calendar__header
│  ├─ Button(themeProps calendar-nav, nav=prev, disabled)  aria-label="Previous month"
│  ├─ span.astryx-calendar__month-label  {monthYearLabel}
│  └─ Button(…nav=next…)                                    aria-label="Next month"
└─ div.astryx-calendar__months[aria-hidden][inert]          ← 月份未知时
   └─ div.astryx-calendar__month-grid ×N
      └─ div[role=grid][aria-label=月份][aria-multiselectable] .astryx-calendar__days-grid
         ├─ div[role=row] → columnheader ×7 [+ VisuallyHidden "week" 列头]
         └─ div[role=row] ×rows → [rowheader 周数] + gridcell ×7
            ├─ div.astryx-calendar-range[data-start][data-end]          （isInRange）
            ├─ div.astryx-calendar-range-preview[data-start][data-end]  （isInPreview）
            └─ button.astryx-calendar-day[data-date][aria-label][aria-disabled]
               [aria-current][tabindex][data-selected][data-today]
               [data-in-range][data-disabled][data-marker][data-astryx-pressable]
```

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| 全文案 / locale | ✅ 已接线（Wave 9）：`useComponentTranslator()` + `registerEnglishFallback(generated-english/Calendar)` + `useLocale()`；`Calendar.i18n.ts` 本地 shim 已删除 | — | 月份标签、日格 aria-label、星期头随 Provider locale 格式化 |
| `calendar` prop | 16 种 ECMA-402 历法全部可用（不再回退 gregory） | 官方依赖 `Temporal`，本运行时无 Temporal → 由 `i18n/calendarMath.ts` 自行实现换算 | 能力超出「无 Temporal 的官方」；parity:dom 只对照 Gregorian-aligned + 未知标识回退（见上） |
| 键盘实现 | `useGridFocus` 未在共享 composables 中抽取，CalendarMonthGrid 内逐行移植其 Calendar 用法 | 共享 hook 缺位（代码复用债，G15；行为无差异） | 无行为差异（仅代码复用方式） |
| `content: ''` | parity:css ⚠️（见上） | parity 工具对官方空字符串无法等价 | 无视觉差异 |
| `handleRef` | React `Ref<CalendarHandle>` → Vue 模板 ref + `defineExpose({navigateTo})` | Vue 无 ref prop | API 形态不同，能力等价 |
| `focusDate` 受控判定 | 需要同时传 `focusDate` + `onFocusDateChange`（与官方条件完全相同） | 官方 `isControlledFocus = focusDate !== undefined && onFocusDateChange !== undefined` | 无 |
| `today` 跨午夜 | 官方 `useToday` 依赖每次渲染重算（`useMemo` 以 ISO 为键）；Vue 版在 hydration 结束后固定当日 | Vue `computed` 以 hydration 标志为依赖，跨午夜不自动重算 | 长开页面跨午夜时「今日标记」可能滞后一天；刷新/重挂载后恢复。非 SSR/水合差异 |

## 未覆盖 / 后续

- **非 Gregorian 历法的官方 SSR 对照**：官方无 Temporal 时回退 gregory，parity:dom 无法对照；
  已用 `i18n/calendarMath.test.ts`（81 例）以 Intl/ICU 为对照覆盖（见「历法系统」）。
- **RTL 镜像**：CSS（`:is([dir="rtl"] *) { transform: scaleX(-1) }`）与方向键懒解析已实现，
  但未在 y2k/rtl 文档流下跑自动化用例。
- `useCalendarDays` / `useCalendarConstraints` / `useCalendarNavigation` 只做了类型/签名级对齐与
  组件内使用，未单独写 composable 单测（组件键盘/导航用例已覆盖其逻辑）。
- `InternationalizationProvider` 接入后需重跑 parity:dom（locale/calendar 来源改为 context）。
- 月份标签播报依赖共享 `useAnnounce`（已移植）；模态内播报路由属 composables 子系统范围。

---

## 历法系统（16 种 ECMA-402，已实现）

官方 `calendar` prop 接受 16 种 ECMA-402 历法，但实现依赖运行时 `Temporal`；本仓库运行时
`typeof Temporal === 'undefined'`，因此按官方语义**自己实现**了 Gregorian ISO ↔ 历法年月日的
双向换算（纯 TS、零依赖、不 polyfill Temporal）：

| 层 | 文件 | 职责 |
| --- | --- | --- |
| 元数据 | `i18n/calendarTypes.ts` | `CalendarSystem` 16 值、`CALENDAR_SYSTEMS`、Gregorian / Gregorian-aligned 判定 |
| 引擎 | `i18n/calendarMath.ts` | 转换 + 月长/年长 + monthCode + 按字段构造日期（reject/constrain） |
| 数据 | `i18n/calendarData.lunar.ts` / `i18n/calendarData.umalqura.ts` | chinese/dangi 月长表（1700–2300 相关年）、Umm al-Qura 月长表（1300–1600 AH） |
| 官方 API 等价物 | `i18n/calendarSystem.ts` | 官方 `utils/calendarSystem.ts` 全量函数（`calendarMonthOf` / `calendarAddMonths` / `formatCalendarDate` / `formatCalendarMonthLabel` …） |
| Provider 解析 | `i18n/useCalendarSystem.ts` | 自身 prop → Provider calendar → gregory；未知标识 warnOnce 回退 |

算法来源（逐历法）：

- `gregory` / `iso8601`：标准公历 ↔ 整数 JDN（1970-01-01 = 2440588）。
- `buddhist` / `roc` / `japanese`：月日 = Gregorian，年号偏移（BE +543、民国 −1911）；
  japanese 的年纪元由明治/大正/昭和/平成/令和的固定起始日推导。
- `persian`：ICU4C `persncal.cpp` 的 33 年周期 + leap-correction 表（1502 AP 起个别闰年移位）。
- `hebrew`：经典算术希伯来历（molad + 4 条 dehiyyot，与 ICU `hebrwcal.cpp` 的 `startOfYear` 同算法），
  闰年 13 月 / Adar I（monthCode `M05L`）。
- `coptic` / `ethiopic` / `ethioaa`：13 月历（12×30 + 5/6），4 年周期，epoch 1824665 / 1723856，
  ethioaa = Amete Mihret + 5500。
- `indian`：Saka 历（Chaitra 1 = 3/22，闰年 3/21；2–6 月 31 天、7–12 月 30 天）。
- `islamic-civil` / `islamic-tbla`：30 年周期表格历（epoch 星期五 1948440 / 星期四 1948439）。
- `islamic-umalqura`：ICU4C `islamcal.cpp` 的 Umm al-Qura 月长表 + 年首线性估计修正；表外回退 tabular。
- `chinese` / `dangi`：由 ICU 的 chinese/dangi 历法（经 Intl）导出 1700–2300「相关年」月长表；
  闰月 monthCode 为 `MxxL`；表外按 Intl 实时探测回退。

转换正确性证据（`packages/core/src/i18n/calendarMath.test.ts`，81 例全绿）：

- 已知日期对 29 组：每个历法 1970/2000/2024/闰年/月末边界（如 persian 1403-01-01 = 2024-03-20、
  hebrew 5784-01-01 = 2023-09-16、chinese 2023 闰二月 = 2023-03-22、umalqura 1445-09-10 = 2024-03-20）。
- 逐日交叉验证：每个历法 2023–2026 全量 1461 天 + 1900–2100 每 17 天采样，比较
  年/月(序号)/日/月码（hebrew 用 en 月名映射、chinese/dangi 用 `bis` 闰标记）与
  `Intl.DateTimeFormat(calendar)`；同时验证「字段 → Gregorian → 字段」往返。
- 年结构：1969–2031 逐日检查月首、月长（含 coptic 5/6 天第 13 月）、年长与 Intl 月边界一致。
- 边界：persian 闰年修正（1502/1503）、hebrew 闰年 13 月与 Adar I、chinese 闰月只在闰年可寻址、
  `reject`/`constrain` 语义、lunar 表外（1600/2450）Intl 回退、umalqura 表外 tabular 回退。

全量界面效果：

- Calendar：月网格月首/日数/月份名/星期起点/上下月导航全部按历法；自身 prop → Provider calendar 的解析顺序与官方 `useCalendarSystem` 一致（48/48 tests）。
- DateInput：显示值（`format` 四种）、键入解析（数字/月名/年号）、格式提示、`calendarDescription`
  （VisuallyHidden + aria-describedby）按历法；非 Gregorian 下 native picker 按官方
  `calendarPickerPresentation` 回退到 popover/sheet 表面。
- DateRangeInput / DateTimeInput：范围文本与日期段文本按历法格式化；DateTimeInput 键入解析
  走 `calendarDateParser`（含年号/闰月），native 日期段按规范保持 Gregorian。

---

## RTL / 方向（Wave 9）

- **locale 日期格式化接线**：删除 `Calendar.i18n.ts` 本地英文 shim，改用官方同款
  `useComponentTranslator()` + `registerEnglishFallback(generated-english/Calendar/Calendar.generated)`
  + 真实 `useLocale()`；月份标签、日格 `aria-label`、星期头随 Provider locale 格式化
  （`ar-SA` → `يناير ٢٠٢٦` / `الأحد، ٢٨ ديسمبر ٢٠٢٥`，与官方 SSR 逐节点一致）。
- **RTL 镜像**：上/下月 chevron 沿用 `calendarStyles.navIcon + rtlStyles.mirror` 的等价规则
  （`.astryx-calendar__nav-icon:is([dir='rtl'] *) { transform: scaleX(-1) }`）。
- **键盘**：日格导航用 DOM 计算方向（`getComputedStyle(element).direction`）惰性互换左右；
  `dir=rtl` 下 ArrowRight = 前一天（`i18n/rtlWiring.test.ts` 行为用例覆盖）。
- **Provider 方向传播**：Calendar 自身不读 context direction（官方同款——日期网格的
  逻辑位置由 CSS 逻辑属性 + DOM dir 决定），因此 `dir` 仍由使用方设在祖先元素上。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。