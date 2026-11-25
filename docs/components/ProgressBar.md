# Progress Bar

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Feedback & Status / ProgressBar · 官方源码 `ProgressBar`（989 行）

A horizontal bar showing the completion progress of a task. Use it for operations where the duration is known, or as an animated indicator when progress can't be calculated. Supports semantic color variants, value labels, and custom formatting. Under a finger a new value animates as on iOS: linearly, in proportion to how far it moves (a full track takes one second at the theme's default tempo), and the fill keeps a minimum visible length above zero.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | accessible label |
| `value` | `number` |  | `0` | Current value (ignored when indeterminate). |
| `max` | `number` |  | `100` | Maximum value. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hide the label (remains accessible). |
| `hasValueLabel` | `boolean` |  | `false` | Show formatted value text (ignored when indeterminate). |
| `formatValueLabel` | `(value: number, max: number) => string` |  | `` | Custom value label formatter; defaults to a percentage string. |
| `variant` | `'accent' \| 'success' \| 'warning' \| 'error' \| 'neutral'` |  | `'accent'` | Semantic color variant. |
| `isIndeterminate` | `boolean` |  | `false` | Animated loading indicator for unknown progress. Under reduced motion it pulses in place instead of sliding. |
| `marks` | `ReadonlyArray<{value: number; label: string}>` |  | `` | Fixed target marks drawn on the track at values in the same 0..max scale as value (e.g. a goal line). They stay visible whether progress is below or past them, and take their color from what they sit on: a mark inside the filled area uses the color that reads on the fill (on-accent on an accent fill, the surface color on the others), a mark still out on the bare track uses the primary text color (the secondary one on a disabled bar, whose track and fill dim). Each mark requires a label: it is the mark's accessible name and the text revealed via a tooltip on hover/focus. Ignored when indeterminate. |
| `isDisabled` | `boolean` |  | `false` | Visually disabled state: grays out the fill and text. Use for canceled or inactive operations. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`progressbar`、`progress`、`loader`、`loading`、`linear`、`determinate`、`indeterminate`、`meter`、`linearprogress`

## Vue 用法

# ProgressBar（进度条）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/ProgressBar/ProgressBar.tsx)
> `src/ProgressBar/ProgressBar.tsx`（989 行）+ `ProgressBarTouch.ts` + `ProgressBarMarkTooltip.tsx` + `index.ts`。
> 一致性报告：[docs/parity/ProgressBar.md](../../../../../docs/parity/ProgressBar.md)。

determinate / indeterminate 进度条 + 可选数值标签 + 轨道目标标记（marks）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `ProgressBar.vue` | SFC + `<style>` |
| `ProgressBar.types.ts` | `ProgressBarVariantMap` / `ProgressBarVariant` / `ProgressBarMark` / `ProgressBarProps` |
| `ProgressBar.fixtures.ts` | 23 条 fixtures |
| `ProgressBar.test.ts` | 24 个用例（aria / 夹紧 / 不确定 / marks / 禁用 / 响应式 / 样式契约） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `value?: number`（默认 0） | `value` | 非有限值 → 0；夹紧到 0..max |
| `max?: number`（默认 100） | `max` | 非有限值 → 0；max=0 时百分比 0 |
| `label: string`（必填） | `label` | 可见标签或 VisuallyHidden |
| `isLabelHidden?: boolean` | `isLabelHidden` | 官方否则分支用 VisuallyHidden（id 仍连 aria-labelledby） |
| `hasValueLabel?: boolean` | `hasValueLabel` | 确定模式显示百分比 |
| `formatValueLabel?` | `formatValueLabel` | 默认 `Math.round((value/max)*100)%` |
| `variant?: 'accent'|'success'|'warning'|'neutral'|'error'`（默认 accent） | `variant` | 反射 `data-variant`（填充用 fillVariant，禁用时 `disabled`） |
| `isIndeterminate?: boolean` | `isIndeterminate` | 无 aria-valuenow/min/max/valuetext；slide / 脉冲动画 |
| `marks?: ReadonlyArray<{value,label}>` | `marks` | 标记在 progressbar 之外、可聚焦；`data-placement` fill/track |
| `isDisabled?: boolean` | `isDisabled` | 填充 `data-variant="disabled"` + 轨道/文字降档 |
| `data-testid` | attrs 透传 | — |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |

## DOM / ARIA 契约

```html
<div class="astryx-progress-bar" data-variant="accent">
  <div class="astryx-progress-bar__header">
    <span id="…">Upload</span>
  </div>
  <div class="astryx-progress-bar__track-container">
    <div role="progressbar" aria-valuenow="75" aria-valuemin="0" aria-valuemax="100"
         aria-labelledby="…" aria-valuetext="75%" class="astryx-progress-bar-track">
      <div class="astryx-progress-bar-fill" data-variant="accent"
           style="--_progress-bar-fill:75%;--_progress-bar-move:0ms;…"></div>
    </div>
    <span role="img" aria-label="Goal" tabindex="0" class="astryx-progress-bar-mark"
          data-variant="accent" data-placement="track" style="inset-inline-start:80%"></span>
  </div>
</div>
```

- determinate：填充宽度经内联 `--_progress-bar-fill` + `transform` 滑动（compositor 动画，不直接内联 width）；
- indeterminate：40% 宽 slide keyframes；reduced-motion 下 100% 宽 + 原地脉冲；
- aria-valuenow/min/max/valuetext 仅在 determinate 输出；label 通过 `aria-labelledby` 连线（含 VisuallyHidden 分支）；
- marks 在 `role="progressbar"` 之外（可独立聚焦），`data-placement` 反映填充内/裸轨道。

## 已登记偏差

1. `useProgressBarTouch` 的触摸测量（marks 在粗指针下的最小填充长度、track 宽度测量）未移植：
   保留官方 SSR 初值的触摸变量（`--_progress-bar-move/curve/flip/min`），值变化时更新 `move/flip`；
2. marks 的 Tooltip 包装（官方 lazy `ProgressBarMarkTooltip`）未接入：SSR DOM 与官方 fallback 一致（裸 mark），
   悬停 tooltip 行为待接入；
3. `resolveMotion` 的 motion 角色表未移植：使用官方表值（2000ms / 0.84 / 贝塞尔控制点）作常量；
4. 内部类 `astryx-progress-bar__*`（官方只有哈希类）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/ProgressBar  # 24/24 ✅
node scripts/parity/parity-dom.mjs ProgressBar                          # 23/23 ✅
node scripts/parity/parity-css.mjs ProgressBar                          # keys 29 · ✅29 · ❌0
```

## 一致性

# ProgressBar 一致性报告

- 官方来源：`packages/core/src/ProgressBar/ProgressBar.tsx`（989 行）+ `ProgressBarTouch.ts` + `ProgressBarMarkTooltip.tsx` + `index.ts`
- Vue 实现：`packages/core/src/components/ProgressBar/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（触摸测量与 marks tooltip 见未覆盖）**
- 覆盖：`ProgressBar.fixtures.ts` 23 条；determinate（默认/中间值/0/max/hasValueLabel/5 变体）、isLabelHidden 两分支、isDisabled、indeterminate 3 例、marks 5 例（fill/track/两端/禁用/过滤）、max=0、data-testid/className
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs ProgressBar` → fixtures ✅ 23 / ❌ 0
  - `node scripts/parity/parity-css.mjs ProgressBar` → keys 29 · ✅ 29 · ⚠️ 0 · ❌ 0
  - `node_modules/.bin/vitest run packages/core/src/components/ProgressBar` → 24/24 ✅

## DOM / ARIA 一致性

- `role="progressbar"` + `aria-valuenow/min/max/valuetext/labelledby` 逐项一致；indeterminate 下四个值属性**不输出** ✅
- 数值夹紧：value 250 → aria-valuenow=100；value -10 → 0；max=0 → valuemax=0 + valuetext "0%"；NaN/Infinity → 0 ✅
- 填充内联变量：determinate 5 个（fill/move/curve/flip/min，值 75% / 0ms / cubic-bezier(0, 0, 1, 1) / 0 / 16px）；
  indeterminate 3 个（pulse 2000ms / cubic-bezier(0.42, 0, 0.58, 1) / floor 0.84）✅
- marks：`role="img"` + `aria-label` + `tabindex="0"` + `inset-inline-start:%` + `data-variant` / `data-placement` ✅
- isLabelHidden：VisuallyHidden 渲染标签，id 与 aria-labelledby 连线；+hasValueLabel 时 header 仍渲染（标签视觉隐藏）✅

## 样式映射（逐条照抄官方 `stylex.create` + `variantStyles` + `mark*Styles`）

| 官方 key | 要点 |
| --- | --- |
| `container/header/label/valueLabel/visuallyHidden/trackContainer/track/trackDisabled` | 逐条照抄 |
| `fill` | 23 条声明：`width: 100%` + `transform: translateX(calc(var(--_progress-bar-fill, 0%) - 100%))`、will-change、transition-*、forced-colors 下改 width/无 transform；RTL `:dir(rtl)`、pointer:coarse 的 max/min+flip 表达式、reduced-motion 0 |
| `fillEmpty` / `fillDisabled` | coarse 下 0 进度透明；forced-colors 下 `outline-color: GrayText` |
| `indeterminateFill` | 40% → reduced-motion 100% + pulse；animation 时长/曲线/方向逐条 |
| `mark` | 绝对定位 50% + `var(--_progressbar-mark-width, 2px)` / `-height, 8px` + RTL 镜像 transform |
| keyframes | `indeterminateSlide`（-100% → 250%）、`indeterminateSlideRtl`（100% → -250%）、`indeterminatePulse`（1 → var(--_progress-bar-pulse-floor)）逐帧照抄 |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `useProgressBarTouch` 触摸测量未移植 | 依赖 `useTouchPresentation` + `observeResize` 共享测量子系统 | 粗指针下 marks 的 `drawnPercentage` 不做 16px 最小填充测量（SSR 初值与官方一致）；fill 移动时长/曲线按官方表值计算（值变化时更新 move/flip） |
| marks Tooltip 未接入 | 官方是 lazy Tooltip chunk | SSR DOM 与官方 Suspense fallback 一致；悬停/聚焦 tooltip 未显示 |
| motion 角色表未移植 | `motion/*` 子系统未移植 | 使用官方表常量（2000ms / 0.84 / 曲线点）；主题 tempo 变量仍作用于 CSS |
| 内部类 `astryx-progress-bar__*` | ADR-1 | 不承诺稳定；主题契约在 `.astryx-progress-bar` / `-track` / `-fill` / `-mark` + data-* |

## 未覆盖 / 后续

- marks tooltip、触摸拖动/点击改值、`formatValueLabel` 之外的数值动画细节。
---

## L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs ProgressBar` **23/23 ✅、最大差异率 0.000%**
  （修复前 3 条 `indeterminate*` ❌，9.984%）。
- 根因：不确定填充错误复用了确定模式的 `styles.fill` 基类
  （`transform: translateX(calc(var(--_progress-bar-fill, 0%) - 100%))`）。官方不确定分支只套
  `styles.indeterminateFill`，**没有**该 transform；在 L5 截图语义下（infinite 动画被
  cancel 到无动画态）官方填充停在 `translateX(0)`（左侧 40% 可见），而 Vue 被推到轨道左侧
  100% 之外（整条不可见）→ 差异区域恰为 40% 宽 × 8px。
- 修法：`indeterminateFillClasses` 移除 `astryx-progress-bar__fill` 基类，只保留
  `--indeterminate`（自带 height/width/radius/animation；variant 颜色来自稳定类
  `.astryx-progress-bar-fill[data-variant]`）。同时把 `styles.fillDisabled` 的
  forced-colors `outline-color: GrayText` 规则移到 indeterminate 的 CanvasText 之后，
  与官方 `stylex.props(indeterminateFill, variant, fillDisabled)` 的合并顺序一致。
- 影响面：仅不确定分支的 class 列表（内部类不参与 L2 比较）；DOM/声明集与 L5 其余 fixture 不变。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。