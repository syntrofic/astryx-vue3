# DateInput 一致性报告

- 官方来源：`src/DateInput/DateInput.tsx`（1251 行）+ `useTypedDate.ts`（819）+ `NativeDateField.tsx`（776）+ `TouchDateField.tsx`（1487）+ `MonthScroller.tsx`（1027）+ `PickerWheel.tsx`（1078）+ `Wheel.tsx`（710）+ `MonthYearWheels.tsx`（171）+ `useCalendarPresentation.ts`（64）+ `monthGeometry.ts`/`wheelOptions.ts`/`nativeDateSegments.ts` + `tokens.stylex.ts`（101）+ `src/utils/dateParser.ts`（239）/`plainDate.ts`（729）/`calendarDateParser.ts`（1385）/`dateTypes.ts`（66）/`inputPresentation.ts`（163）+ `DateInput.doc.mjs`（目录合计 9795 行）
- Vue 实现：`packages/core/src/components/DateInput/`
- 结论：
  - **DOM ✅**：`parity:dom` 42/42 fixtures 通过 —— typed pointer surface 33 条 + `presentation='native'` / `nativePicker='always'` / 空值 / error 状态 / size 5 条 + `presentation='bottom-sheet'` 关闭态 1 条 + `statusVariant='tooltip'`（有 message）/ `disabledMessage` / `hasClear` 有值 3 条，与官方 SSR 逐节点一致（Field 外壳、`.astryx-date-input` data-*、切换按钮/图标 target、combobox / `<input type="date">` 两套输入、overlay 文本、clear/status/loading、**状态 tooltip 按钮与禁用原因 tooltip 的 aria 连线**、BottomSheet 关闭态 `<dialog>` 挂载）。
  - **样式 ✅**：`parity:css` keys 89 · ✅ 85 · ⚠️ 3 · ❌ 0 · n/a(登记) 1 · 多余属性 0 · `@layer astryx-base` ✅。三个 ⚠️ 是 ADR-4 已批准的「动态值 → CSS 变量 + 类规则」模式（`dynamic.spacer` / `dynamic.pane` / `rowAt`）；1 个 n/a 登记见下。**57 ❌ → 0 ❌**。
  - **行为 ✅**：键入/解析/校验、草稿提交、清除、弹层开关/选择、Escape/ArrowDown 打开、月份导航、min/max/dateConstraints 禁用日、受控/非受控与 optimistic busy；native 表面（`<input type="date">` uncontrolled、iOS picker 安全同步、overlay 文本、超范围拒绝 → error 状态、Enter/blur 提交）；sheet 表面（只读 combobox、BottomSheet、月滚动吸附、年月轮盘、Save/Done）已实现并有单测覆盖。
- 覆盖：fixtures 42 条 —— default / value / 空 value、format 4 种、size 3 档、description、label hidden、optional、required、disabled、loading、status error（含无 message）/warning/success-detached/tooltip-no-message/**tooltip-message**、`disabledMessage`、placeholder、width number/percent、min/max、weekStartsOn、numberOfMonths=2、presentation=popover、id+name、aria-describedby、containerClassName/controlClassName、hasClear（无值/有值）；**表面**：presentation=native、nativePicker=always、native 空值、native+status、native+size、presentation=bottom-sheet（关闭态）。
- 已登记偏差：
  1. **原生分段编辑已接入引擎探测**。首次聚焦时测量原生日期伪元素的几何变化，未知结果回退到指针类型。
  2. **触摸表面的手势/物理**：MonthScroller 已接入横向手势接管、原生惯性、scrollend/静默窗口、停稳后二次采样、steer 以及减弱动效淡入淡出。PickerWheel 接入官方投影、减速、弹簧及 strip 动画，支持循环副本、旋钮触觉和减弱动效。精细指针 Wheel 使用实测行高、原生滚动停稳和鼠标拖动吸附。两种轮盘均接入 PageUp/PageDown。此次改动仅核对源码。
  3. **月滚动虚拟化**：按共享观察器读到的 scrollport 宽度设置 pane 偏移与 spacer，挂载中心两侧各最多三个月。支持 RTL、跨窗跳转、方向键以及 Home/End 单周导航。上游月份网格的实际键盘分支没有 PageUp/PageDown，轮盘上的分页键另行处理。本轮未运行自动验收。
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
  10. **错误报告和原生拒绝**：DateInput 与 DateTimeInput 的日期文本段复用共享 `useEntryErrorReport`，按实际提供的监听器决定调用方错误优先级。原生表面在 Enter 或失焦后显示拒绝，状态区与 alert 分工。文本条目回调只报告文本表面的拒绝。
  11. **`changeAction` optimistic busy**：用本地 pending 状态表达；`useOptimistic/useTransition` 调度语义不逐一复刻。
  12. **`useBusyAnnouncement`**：文本、原生和触摸表面使用共享的 Loading 播报，自动用例验证三种表面的忙碌标记和 live region。触摸弹层开启时从该弹层内播报，实际读屏待核验。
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

## 日历与焦点

字段和日历的外部按压使用 Layer 的共享监听，标签也算字段内部。关闭时若焦点落空，输入框才重新获得焦点。打开按钮在日历实际呈现后将焦点移入，输入框点击或方向键打开时保留原焦点。日历样式按所在文档或 ShadowRoot 注入，状态提示的 Escape 和触摸能力读取控件所属窗口。以上仅进行源码核对。

## RTL / 方向（Wave 9）

- **MonthScroller（触摸表面）方向传播**：对齐官方 `MonthScroller.tsx`——
  `const isRTL = useDirection() === 'rtl'`（读 **Provider context direction**，不是 DOM）；
  所有 row ↔ scrollLeft 换算经 `scrollOffsetForRow` / `rowAtScrollOffset`（RTL 下 scrollLeft
  为负值）；横向方向键互换（`forward = isRTL ? ArrowLeft : ArrowRight`）。
  行为测试：Provider `dir=rtl` 下 ArrowLeft = 后一天（`i18n/rtlWiring.test.ts`）。
- **触摸表面月份 chevron 镜像**：`TouchDateField.vue` 的 `.astryx-date-input__touch-month-arrow-icon`
  补 `[dir=rtl]` 下 `scaleX(-1)`（官方 `rtlStyles.mirror` 在独立 span 上）。
- 日期显示、输入解析、月份和日标签使用 Provider locale。公历自由文本回退使用共享 `parseDateInput`，界面字符串由 `useDateInputStrings` 读取消息目录。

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

## 运行时行为修复（2026-11-27，runtime parity）

本轮对照官方 `TouchDateField.tsx` / `NativeDateField.tsx` / `useCalendarPresentation.ts`
修复一批「SSR 一致但运行时才出现」的语义；既有 entry-error **恰好一次**语义未回退。

1. **sheet Reset**：官方 Reset 是 `fireChange(undefined)`（清空）+ 月份平滑回当前月，
   不是“提交今天/最近可接受日”。持久 `isDisabled` 整体拒绝 Reset；busy-only 时
   `fireChange` 自己拦住清空但月份仍可回滚。当前月被 min/max 排除时只清空、不滚动，
   不把边界月份冒充当月。清空本身不再经 `shownValue` watcher 触发“无值则回今天”。
2. **触摸 clear 焦点返还**：清除按钮点击后按官方延迟到下一 task
   `focus({preventScroll:true})`，避免按钮同帧卸载导致 iOS/touch 浏览器滚动跳顶；
   组件卸载前清理 timer。
3. **表面 props 路由**：`surfaceBindings()` 删除 `calendar` 与 `entryErrorBehavior`；
   resolved calendar 只显式传给 typed/touch，`entryErrorBehavior` 只传给 typed pointer。
   native/sheet 不再接收 typed entry-error 配置，也不会有漏到 DOM 的路径。
4. **calendar remount**：`<TouchDateField :key="calendar">` 对齐官方——月份 index 依赖历法，
   calendar 改变必须重建 sheet。
5. **native + 非 Gregorian warnOnce**：显式 `presentation="native"` 被非 Gregorian 否决时，
   按官方 key `presentation-native-calendar:DateInput:{calendar}` 开发期只警告一次。
6. **native uncontrolled/iOS picker**：发现 Vue runtime 对名为 `value` 的 dynamic prop
   **每次 patch 都写 DOM**（即使前后 vnode 值相同），原 `:value="initialNativeValue"`
   会在无关重渲染时覆盖用户未提交编辑。现改为：只有 SSR vnode 输出初始 `value`；
   客户端初始值与后续同步全部由 `syncNativeValue()` imperative 写入，且 focused
   （picker 打开）时不写。`blur` 仍先读 DOM 提交再调和。`commitEpoch` 按官方
   NativeDateField 在每次外部值变化时推进（与焦点无关）。
7. **native clear 与拒绝**：clear 不再直接 `clearRejection()`。调用方接受清除、
   值真正替换时拒绝才结束；受控调用方拒绝 clear 时，已展示的 out-of-range 拒绝保留。
8. **porting contract**：中断工作树里的 camel 事件 props（`:onClick` / `:onChange` /
   `:onSelect` / `:onVisibleMonthChange`）与 `useSize` 从 `SizeContext` 导入是正确修复，
   已保留；同时补回 `TouchDateField` 缺失的 `onMounted`，消除半成品编译/运行时状态。

新增/更新测试覆盖：Reset 清空+回当月、越界当月只清不滚、disabled Reset no-op、
触摸 clear 焦点返还、calendar remount、warnOnce 去重、native SSR 初始值、
无关重渲染不覆盖 DOM 编辑、focused 外部值不写回、受控 clear 保留拒绝。
`DateInput.test.ts` 当前 88 例通过。验证：`parity:dom DateInput` 42/42 ✅；
`parity:css DateInput` 85 ✅ / 3 ⚠️（均为已批准 ADR-4 动态变量）/ 0 ❌。
