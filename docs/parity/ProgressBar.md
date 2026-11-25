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
| 标记 Tooltip 加载时机 | 固定版延迟加载控制器，Vue 静态导入 | 标记均可悬停和独立聚焦，初次加载时机待浏览器复验 |
| 内部类 `astryx-progress-bar__*` | ADR-1 | 不承诺稳定；主题契约在 `.astryx-progress-bar` / `-track` / `-fill` / `-mark` + data-* |

## 未覆盖 / 后续

- 粗指针下有标记时使用共享 resize observer 测量轨道，再按 16px 最小填充长度决定标记位于填充内还是裸轨道。位移与脉冲读取共享 motion 表，等待浏览器复验。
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
