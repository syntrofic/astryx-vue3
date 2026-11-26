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
| 键盘实现 | CalendarMonthGrid 使用共享 `useGridFocus` 和跨文档焦点读取 | 已接入共享组合函数 | 在日历网格内部保持单个 Tab 停靠点 |
| `content: ''` | parity:css ⚠️（见上） | parity 工具对官方空字符串无法等价 | 无视觉差异 |
| `handleRef` | Vue 支持回调、Vue ref 和带 `current` 的对象，并提供模板引用 | 根元素通过模板引用的 `el` 取得 | `navigateTo` 使用当前受控月份配置 |
| `focusDate` 受控判定 | 需要同时传 `focusDate` + `onFocusDateChange`（与官方条件完全相同） | 官方 `isControlledFocus = focusDate !== undefined && onFocusDateChange !== undefined` | 无 |

## 未覆盖 / 后续

- Calendar 和三个日期表面共用 `useToday`。服务端和水合首帧返回空值，跨本地午夜后的首次更新重新读取日期。日期相同则保留对象身份。跨午夜和时区切换待浏览器验证。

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

## props API 差异（审计残留说明）

- **`containerRef`（Vue 适配）**：官方 `ref?: React.Ref<HTMLDivElement>` 转发容器
  `<div>`；React ref 无法作 Vue prop，故投影为具名 `containerRef` prop。
- **联合分支（v-model 扁平化）**：官方 single/range 为判别联合；Vue 消费方用
  `v-model:value` 等事件形态，各分支的值/回调放宽为可选，判别字段结构不变。
