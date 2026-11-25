# Step

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Navigation / Stepper · 官方源码 `Stepper`（2704 行）

Individual step within a Stepper. Renders a progress-bar segment, an indicator, and a label with optional description. Progress (completed/active/not-started) is derived from the parent Stepper's activeStep and this step's step index.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `step` | `number` | ✅ | `` | Zero-based index of this step. Used to derive progress (completed/active/not-started) relative to the parent activeStep. |
| `label` | `string` | ✅ | `` | Step label text. Kept to a single line and ellipsized when the step is narrower than the label, so a row of horizontal steps stays the same height and the track under them stays straight. The full string is still read out as part of the step, so a truncated label costs nothing in the accessible name — but short labels survive narrow layouts better. |
| `description` | `string` |  | `` | Optional description shown below the label for additional context. |
| `children` | `ReactNode` |  | `` | Content rendered below the label and description. Useful in vertical steppers for form fields or detailed step content. In a compact horizontal Stepper, the content remains mounted to preserve local state while it is hidden with the expanded step details. |
| `status` | `'accent' \| 'success' \| 'warning' \| 'error'` |  | `` | Semantic color for the step. Controls color only and maps to the global Astryx semantic tokens. Leave unset for the progress-derived default coloring. |
| `indicator` | `'auto' \| 'number' \| 'none' \| ReactNode` |  | `'auto'` | What to show as the step indicator. 'auto' shows a number until completed then a check, 'number' always shows a numbered badge, 'none' hides it, or pass any ReactNode (e.g. an Icon) for a fully custom indicator. |
| `isDisabled` | `boolean` |  | `false` | Disables interaction and dims the step indicator and label. |
| `isOptional` | `boolean` |  | `false` | Marks the step as optional, appending an "Optional" affordance after the label. |
| `endContent` | `ReactNode` |  | `` | Trailing content rendered at the end of the label row. |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `` | Controls vertical padding of the step. Falls back to the stepper-level density when unset. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# Step 一致性报告

- 官方来源：`packages/core/src/Stepper/Step.tsx`（1925 行）+ `Step.doc.mjs`（99 行）
  + `StepStatus.ts`（26 行）+ `stepper.stylex.ts`（19 行，Step 的 `<li>` marker）
- Vue 实现：`packages/core/src/components/Stepper/Step.vue`（+ 内部件 `StepIndicator.vue` /
  `StepLabelRow.vue`），public 导出见同目录 `index.ts`
- 结论：**DOM ✅ / 样式 ✅（见下方 ⚠️ 说明）/ 行为 ✅**
- 覆盖：Step 无独立 `Step.fixtures.ts`（原因见「未覆盖」）；由 `Stepper.test.ts` 的
  SSR 组合用例（Step 真实 DOM）+ 客户端交互用例覆盖，共 31 例，其中 Step 相关 20+ 例
- 验收命令与结果（2026-11-24）：
  - `node_modules/.bin/vitest run packages/core/src/components/Stepper` → **31/31 ✅**
  - `node scripts/parity/parity-css.mjs Stepper` → keys 83 · ✅73 · ⚠️10 · ❌0
    （Step 的 75 个 style key 全部纳入该 spec；10 个 ⚠️ 的解释见 `docs/parity/Stepper.md`）
  - 全仓 typecheck 当前被并行代理的 `CommandPalette.types.ts` 语法错误阻塞（非本人范围）；
    仅 Stepper 目录的 `vue-tsc --noEmit` → 0 error

## DOM 一致性（逐节点对照官方 Step.tsx 四种布局）

### 1. 垂直（separated，默认）

```html
<li class="astryx-step astryx-step--vertical" data-progress="completed">
  <!-- 4px 进度条段：主题目标 astryx-step-bar；填充由进度推导 -->
  <div aria-hidden="true" class="astryx-step-bar astryx-step__bar astryx-step__bar--vertical
       astryx-step__connector astryx-step__connector-timing astryx-step__connector--fill-v"></div>
  <div class="astryx-step__vertical-body">
    <!-- 无可点击步骤：div；有 onStepClick：button（仅包标签区） -->
    <div class="astryx-step__density--balanced astryx-step__density-inline">
      <div class="astryx-step__icon-label-row">
        <div aria-hidden="true" class="astryx-step-indicator …" data-progress="completed">…</div>
        <span class="astryx-step-label astryx-step__label" data-progress="completed">Cart</span>
        <span class="astryx-visually-hidden__clip">completed</span>
      </div>
      <div id="astryx-step-description-v-0"
           class="astryx-step__description-row astryx-step__description-row--with-indicator">
        <span class="astryx-step-description astryx-step__description" data-progress="completed">…</span>
      </div>
    </div>
    <div class="astryx-step__content astryx-step__content--indent">children</div>
  </div>
</li>
```

### 2. 水平（separated）

`进度条段 → [button/div 标签区] → 内容槽 → 摘要 Teleport 槽`；水平紧凑时 `[button/div]` 替换为
`VisuallyHidden(label) + VisuallyHidden(status) + [VisuallyHidden(unavailable)]`，内容槽保留并加
`hidden`。宽度充足时按钮包装标签行（官方把点击目标与标签放一起）。

### 3. on-track 垂直

`li > [button|div] > [indicatorCol(lead 段, indicator, rail 段), body(标签行, 描述)]`
+ 有内容槽时 `contentWrap(绝对定位的连接段, 内容)`。首段/尾段分别带
`astryx-step__ot-hidden-first` / `--ot-hidden-last`（结构上按 `<li>:first-child/:last-child` 隐藏）。

### 4. on-track 水平

`li > [button|div] > [trackRow(lead 段, indicator, rail 段), labelWrap]`；紧凑时 labelWrap 不渲染，
`li` 直接携带隐藏标签文本；内容槽与摘要槽在 li 末尾。

### 逐项验证（单测断言）

| 契约 | 状态 |
| --- | --- |
| 根 `li.astryx-step` + `data-progress`（in-progress 时 `data-selected="selected"`，`aria-current="step"`） | ✅ |
| `data-status` / `data-disabled` 在 indicator / label / step 上按官方调用点反射 | ✅ |
| 主题目标类：`astryx-step` / `astryx-step-indicator` / `astryx-step-label` / `astryx-step-description` / `astryx-step-bar` / `astryx-step-connector` | ✅ |
| 进度指示器四分支：auto（数字→对勾→当前环）/ number / none / 自定义插槽 | ✅ |
| 语义 status 字形（success/warning/error）+ 隐藏状态文本（completed / warning / error） | ✅ |
| 已完成步骤的隐藏文本 "completed"；当前步不播报状态（靠 aria-current） | ✅ |
| 可点击步骤 aria-label（`Go to step N: Label` / `Go to step N: Label, status`） | ✅ |
| 禁用步骤保留 button、`aria-disabled="true"`、可聚焦、不激活 | ✅ |
| 描述 id + `aria-describedby`；有指示器时描述行缩进 (`--with-indicator`) | ✅ |
| isOptional → `• Optional` | ✅ |
| 内容槽在 button 之外；紧凑时 `hidden` 不卸载 | ✅ |
| on-track 首尾段隐藏类、内容槽连接段（垂直） | ✅ |
| 连接线填充时序：仅前进一步有 duration/delay，其余 0 | ✅ |
| 四种布局根修饰类与 aria-hidden 契约 | ✅ |

## 样式一致性

Step 的 75 个 style key 由 `docs/specs/css/Stepper.json`（`src/Stepper/Step.tsx`）纳入
`parity:css Stepper`：**0 ❌**，10 ⚠️ 全部为 ADR-4 动态值或抽取器归一化伪差，
逐条解释见 [Stepper.md](./Stepper.md)「样式一致性」一节。

要点：
- 指示器 16px 盒子 = `--spacing-4`；数字徽标 `--font-size-xs` / `--font-weight-semibold` /
  `--radius-full` + forced-colors 轮廓；
- 进度条厚度/间距 = `--spacing-1`；连接段 `clip-path` 用官方 CONNECTOR_GAP 表达式
  `max(0px, min(var(--step-connector-gap, 0px), var(--spacing-2)))`；
- 填充动画：`::before` + `scaleX/scaleY`、`transform-origin` 物理锚点、RTL `:is([dir="rtl"] *)` 翻转、
  `prefers-reduced-motion` 下 duration/delay 归零；
- 标签单行省略（`white-space: nowrap; overflow: hidden; text-overflow: ellipsis`）、
  当前步加粗、未开始/禁用色；描述 `display: block` + 固定 16px 行高（官方注释同款）。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| i18n 文案 | ✅ 已接线（2026-11-25）：共享 `useComponentTranslator` + `generated-english/Stepper/Step`（原目录内 `translations.ts` 已删除） | — |
| 按压 overlay 无释放渐隐动画 | 共享 press 动画未移植 | 触摸释放淡出缺失 |
| 自定义指示器 = `indicator` 插槽（官方 ReactNode） | ADR-5 ReactNode → 插槽 | 语义等价 |
| 内部件 `StepIndicator.vue` / `StepLabelRow.vue` | 官方在 Step.tsx 内联构建，Vue 模板复用需要；均不渲染包裹节点 | DOM 层级不变 |

## 未覆盖 / 后续

- **没有 `Step.fixtures.ts`**：官方 Step 脱离 Stepper context 会 throw（parity harness 无法注入
  provider），且 fixtures 的元素 schema 无法构造 `<Step>` 组件子节点。因此 Step 不作为独立
  parity:dom 单元（与 TabList/Tab 同款处理）；真实 DOM 由 `Stepper.test.ts` 的 SSR 组合用例覆盖。
  官方 `Step.doc.mjs` 的 playground 也要求 Stepper wrapper，可佐证该限制。
- i18n provider 接入；
- 触摸按压释放动画；
- 真实浏览器像素级视觉核对（parity:visual 未启用）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。