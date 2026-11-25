# DateRangeInput 一致性报告

- 官方来源：`packages/core/src/DateRangeInput/DateRangeInput.tsx`（992 行）+ `DateRangeInput.doc.mjs`
- Vue 实现：`packages/core/src/components/DateRangeInput/`
- 历史验收：DOM 22 fixtures、样式 15 style keys、行为 20 vitest cases。本轮源码调整后未重跑。
- 覆盖：fixtures 22 条 — empty、placeholder、value（跨年/同年）、size sm/md/lg、
  description、isLabelHidden、required、optional、disabled、status error/warning/success、
  statusVariant='detached'、loading、min/max、range-spans、numberOfMonths、
  weekStartsOn、width。行为：受控/非受控、清除、预设区间（active/disabled/span 校验）、
  弹层开合与 Escape、日历两次点击提交区间、maxRangeSpan 禁用远端日期。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 弹层与焦点 | 复用官方同源 `usePopover` 和 Calendar 区间模式 | 支持关闭按钮、Escape、外部点击和焦点归还；公开组件 ref 可访问主触发按钮。官方 v0.7.17 只提供这一种弹层，日期区间没有原生日期段或独立触摸表面 |
| 国际化历法 | 触发按钮与 Calendar 共用 `useCalendarSystem` | 显式 calendar 优先，随后取 Provider，最终回退 Gregorian。非 Gregorian 历法由共享 calendarSystem 处理 |
| 禁用与状态提示 | 按钮保持可聚焦，禁用原因绑定字段容器。tooltip 状态使用共用的可聚焦状态按钮 | 主触发器引用状态提示或禁用原因的浮层 ID |
| 日期约束 | 预设经共享 Calendar 约束校验起止日期，并检查区间跨度 | 不合法的预设保持可聚焦但禁止选择 |
| `changeAction` 的 useOptimistic/useTransition | promise pending 表达 busy，开始时通过共享 live region 播报 | 异步更新期间禁用交互 |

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
