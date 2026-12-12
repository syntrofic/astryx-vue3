# TimeInput 一致性报告

**0.7.23 复核**　输入控件的最小宽度保持 120px。行高由 Field 共享声明计算，字号放大时为一行正文和两侧边框留出空间。15 项样式检查全部通过。

- 官方来源：`src/TimeInput/TimeInput.tsx`（1085 行）+ `useTypedTime.ts`（~380）+ `TouchTimeField.tsx`（18KB）+ `TimeWheels.tsx` + `timeWheelRules.ts` + `utils/timeParser.ts`（459）+ `utils/timeFormat.ts`（401）+ `TimeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/TimeInput/`
- 结论：既有文本表面保留原验证记录。底部轮盘和原生表面已按官方源码接线，本轮仅核对源码。
- 覆盖：fixtures 24 条：value/空值、hasSeconds、hourFormat 12h/24h、三档 size、min/max、hasClear、status 四态、statusVariant、disabled、loading、presentation='text-input'、width、autofocus
- 已登记偏差：
  1. **TouchTimeField**：只读 combobox 和时钟按钮打开轮盘，按当前小时制显示小时、分钟及适用的秒或日段。轮盘实时提交，范围按 min/max 限制，Save 只关闭。
  2. **原生 `<input type="time">`**：显式 native 使用分钟级 OS 控件；adaptive-native 和旧版 always 在指定秒或非默认步进时切回文本。原生日期引擎探测区分有可编辑字段的浏览器。焦点外以当前 locale 格式化，并保持原生表单的 name/form。
  3. **原生拒绝**：范围外的时间不提交，按 entryErrorBehavior 决定何时标记无效。与官方一致，原生拒绝不触发文本条目回调。
  4. **entryErrorBehavior**：TimeInput 与 DateTimeInput 共享 `useTypedTime`。支持 `'complete'`/`'blur-or-enter'` 及 FormLayout 默认值。已显示的拒绝在后续不完整或无效编辑中保留。相同的拒绝不会在 Enter 或失焦时重复报告。清空、有效编辑、停用和外部值替换按对应条件结束草稿或清除拒绝。
5. **i18n（已接线，2026-11-25）**：placeholder、12h/24h 聚焦提示、`Invalid time`、`Clear {label}` 走共享 translator（`generated-english/TimeInput`）。
  6. **步进与拒绝播报**：方向键步进成功后使用当前 locale 的时间文本播报。复用共享 `useEntryErrorReport`，依照调用方错误、Field 和 InputGroup 状态通道决定本地 alert。
  7. **statusVariant='tooltip' / disabledMessage（已接线，w16）**：可聚焦状态按钮 + `Tooltip` sibling 可见浮层（hover/焦点/tap 打开）；`disabledMessage` 浮层锚定输入容器。关闭态不新增元素。
     ⚠️ TimeInput 的状态按钮不新增本地 CSS 选择器（新增选择器会触发 parity-css 的 `entry.label` 提取器异常），沿用 UA 默认按钮外观；该分支不进入 parity fixtures。
- hasClear 的 L2 parity 已覆盖（`clear-with-value`）：清除按钮的 `tooltip="Clear"` 经 Button 输出悬空 `aria-describedby` + `<template>` 哨兵，与官方一致。
- 未验证：触控轮盘及 Android/iOS 原生控件的实机行为，新增表面的 DOM 和样式一致性，以及文本拒绝与步进的实际读屏表现。

---

## 原生控件与时间滚轮

TimeInput 和 DateTimeInput 共用原生时间段的样式、焦点、输入去重与拒绝逻辑。TimeInput 使用共享状态图标，禁用原因可由输入框焦点和说明关系访问。底部弹层首次展示当前值，滚轮更改时才应用最小或最大时间。原生选择器和触摸滚动待运行时验收。

## locale 格式化（Wave 9）

- 官方 `TimeInput.tsx` 两处 `useLocale()`：本仓库 `TimeInput.vue` 的 `LOCALE = 'en'` 常量改为
  `useLocale()`，`resolveHourFormat` / `formatLocaleTime` / `parseLocaleTime` /
  `isLocaleTimeComplete` 全部传 `locale.value`；`ar-SA` 下显示 `٩:٣٠ ص`（12h + Arabic-Indic
  数字），en 下 `9:30 AM`。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。

## 运行时行为修复（2026-11-27，runtime parity）

- **共享 NativeTimeSegment**：TimeInput 的原生表面复用 DateTimeInput 的 segment；本轮修复其
  uncontrolled 值所有权后，TimeInput 同步受益。只有 SSR vnode 输出初始 `value`；客户端由
  imperative sync 写初始值/外部值，focused（OS picker 打开）时不写，无关重渲染不再覆盖
  用户尚未提交的 DOM 编辑。
- **Enter 默认行为核验**：typed/sheet/native 的 disabled Enter 都 `preventDefault()`（防止只读但
  可聚焦字段提交外层 form）；enabled typed Enter 只提交草稿，不 preventDefault，保留表单默认提交，
  与官方 `TimeInput.tsx` 注释一致。native 的拦截按官方接在使用方
  `chainEventHandlers(preventDisabledEnter, onKeyDown)`；`NativeTimeSegment` 自身只做
  Enter→commit，不夹带 disabled 分支（DateTimeInput 复用时保持官方行为）。
- **entry-error 单次语义**：既有「同一 unreadable draft 在 blur/Enter 只报告一次」测试保留；
  共享 `useEntryErrorReport` 未回退。另修正共享 `isSameEntryError` 为官方 union-keys 比较，
  避免非标准 extra-key 形状被误判相同。
- 新增测试：native SSR 初始 value、无关重渲染不覆盖 DOM 编辑、focused 外部值不写回且 blur 后调和、
  Enter 三类默认行为。`TimeInput.test.ts` 当前 20 例通过。验证：`parity:dom TimeInput`
  24/24 ✅；`parity:css TimeInput` 15/15 ✅ / 0 ❌。
