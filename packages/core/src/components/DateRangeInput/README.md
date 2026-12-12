# DateRangeInput — 日期范围选择

- 官方来源：`src/DateRangeInput/DateRangeInput.tsx`（992 行）+ `DateRangeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/DateRangeInput/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `value` + `onChange`（完全受控） | `value` prop + `@change` / `@update:value`；额外 `defaultValue` 支持非受控（`v-model:value`） |
| `FieldInputBaseProps`（`container*` / `control*`） | 同名 props，经 `useFieldInputStyling` 落到 Field 盒 / 控件盒 |
| `children` | 无（无内容型子节点） |
| `ref` → trigger button | 模板 ref 暴露 `el`、`focus()` 和 `blur()` |

### 0.7.23 的展示方式

`presentation` 默认取 `popover`。传 `bottom-sheet` 可用底部面板编辑草稿并确认，`adaptive-bottom-sheet` 在触摸输入时使用底部面板。首次使用时加载面板资源。面板沿用双月 Calendar，未实现新版虚拟月份列表和固定星期标题。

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
| 弹层与焦点 | 复用共享 `usePopover` | 官方 v0.7.17 只提供区间日历弹层 |
| 非 Gregorian 对齐日历（persian/hebrew/…） | ✅ 已实现 | 显示格式化走 `i18n/calendarSystem.ts`（16 种 ECMA-402 历法，纯 TS 无 Temporal）；`calendar` prop 直接生效，Range 文本/可访问名按历法格式化 |
| 禁用与状态提示 | 原因 Tooltip 及共享状态按钮 | 触发器引用相关提示的 ID |
| `changeAction` 的乐观更新 | 无 React `useTransition` | 以 promise pending 近似（`isBusy` 期间控件不可交互） |
| 官方 Calendar 的 `useCalendarConstraints` 共享 hook | Calendar **已移植**；共享 hook 未单独导出 | 弹层复用 `Calendar` 组件；约束在 `DateRangeInput.dateUtils.ts` 内实现同语义子集 |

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
