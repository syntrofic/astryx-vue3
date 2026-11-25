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
| `value` / `defaultValue` | 单选接受 ISO 日期字符串，`mode="range"` 接受日期范围。提供 `value` 即受控，支持用 `null` 清空。 |
| `onChange(value[, valueAsDate])` | 同名监听器与 `@change` 共用派发入口。单选派发 ISO 日期及 `Date`，范围派发一个日期范围。 |
| `focusDate` / `onFocusDateChange` | 同名 props；两者同时提供即「可见月份受控」（官方同款判定）。事件形态 `@focus-date-change` |
| `v-model` 支持 | `v-model:value` / `v-model:focus-date`（`update:value` / `update:focusDate`） |
| `ref` | 模板 `ref`（暴露根元素） |
| `handleRef` / `CalendarHandle.navigateTo` | 模板引用暴露 `el` 和 `navigateTo`。也可通过 `handleRef` 接收导航句柄。 |
| `ref` | `containerRef` 接收根元素，模板引用的 `el` 也指向该元素。 |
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
| `useGridFocus` | 月份网格使用共享组合函数，按所属文档或 Shadow DOM 读取焦点。 |
| `handleRef` | 接受 Vue ref、回调或带 `current` 的对象。替换引用或卸载时清空旧句柄。 |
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
