# Stepper

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Navigation / Stepper · 官方源码 `Stepper`（2704 行）

Steppers display progress through a sequence of logical and numbered steps. Use them for multi-step workflows like forms, onboarding flows, or checkout processes where users need to see their position and the steps ahead. Rendered as an ordered list (not a navigation landmark).

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`stepper`、`steps`、`wizard`、`workflow`、`progress`、`multi-step`、`form wizard`、`onboarding`

## Vue 用法

# Stepper / Step（多步骤进度）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Stepper/)
> `Stepper.tsx`（582 行）+ `Step.tsx`（1925 行）+ `StepperContext.ts`（131）+ `StepStatus.ts`（26）
> + `stepper.stylex.ts`（19）+ `index.ts`（21）＝ **2704 行**（含 `Stepper.doc.mjs` / `Step.doc.mjs`）。
> 一致性报告：[docs/parity/Stepper.md](../../../../../docs/parity/Stepper.md)、
> [docs/parity/Step.md](../../../../../docs/parity/Step.md)。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Stepper.vue` | 容器 SFC：语义 `<ol>`（水平时外包 `.astryx-stepper-frame`）、宽度测量、紧凑 summary、步骤注册表、上下文 provide |
| `Step.vue` | 单步 SFC：分离 / on-track × 水平 / 垂直四套布局、进度条段、标签/描述/内容槽、连接线填充动画时序 |
| `StepIndicator.vue` | 包内 SFC：指示器（数字徽标 / 对勾 / 当前环 / 语义字形 / 自定义插槽），不导出 |
| `StepLabelRow.vue` | 包内 SFC：标签行（`step-label` 主题目标 + 隐藏状态文本 + Optional + endContent），不导出 |
| `Stepper.types.ts` | `StepperProps` / `StepperHorizontalOptions` / `StepperCollapsedVariant` / `StepProps` / `StepIndicatorPreset` / `StepStatus` / 上下文类型 |
| `StepperContext.ts` | `StepperContext` / `StepperInternalContext` InjectionKey + `useStepperContext` |
| `translations.ts` | 已删除（2026-11-25 接入共享 `useComponentTranslator` + `generated-english/Stepper`） |
| `Stepper.fixtures.ts` | parity:dom 输入，8 条容器级 fixtures |
| `Stepper.test.ts` | 31 个用例：SSR 结构 + 全分支 + 交互 + 紧凑布局 |
| `index.ts` | 导出官方 `index.ts` 的公开集合（`Stepper`/`Step`/`useStepperContext` + 类型） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `activeStep: number`（必填） | 同名 prop | 零基索引，受控值：导航后由调用方更新 |
| `children`（Step 列表） | **默认插槽** | `<Stepper><Step …/></Stepper>` |
| `orientation`（默认 `horizontal`） | 同名 prop | 反射 `data-orientation` |
| `onStepClick(index)` | **prop `onStepClick`** + `@step-click` 事件 | 两者都派发；禁用步骤不激活，紧凑控件跳过禁用步骤 |
| `label`（默认本地化 `Progress`） | prop `label` | 输出到 `<ol aria-label>` |
| `density`（默认 `balanced`） | 同名 prop | 通过上下文下发，Step 可覆盖 |
| `indicatorPosition`（默认 `separated`） | 同名 prop | 反射 `data-indicator-position` |
| `horizontalOptions`（默认 `{minimumStepWidth:112, collapsedVariant:'withLabelAndControls'}`） | 同名对象 prop | 见下方「紧凑布局」 |
| `xstyle` | 普通 CSS 属性对象/数组 | ADR-5 全局偏差；水平布局作用于 frame，垂直作用于 `<ol>` |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | **attrs 透传** | 水平布局作用于 frame；其余（含 `id`/`data-testid`）作用于 `<ol>`（与官方一致） |
| `ref` → `<ol>` | `defineExpose({el})` | 水平布局同样指向 `<ol>` |
| Step `indicator`（预设或 ReactNode） | 预设 prop + **`indicator` 插槽** | 插槽存在即视为自定义节点（官方 `typeof !== 'string'`） |
| Step `endContent`（ReactNode） | **`end-content` 插槽** | 标签行末尾 |
| Step `children` → | **默认插槽** | 内容槽；紧凑水平布局下 `hidden` 隐藏但不卸载 |
| `useStepperContext()` | 同名导出 | 不在 Stepper 内抛出，与官方错误文案一致 |

### 紧凑水平布局（官方行为，逐条对齐）

- 水平 Stepper 用 `ResizeObserver` 实测 `<ol>` 宽度；`宽度 / 已注册步骤数 < minimumStepWidth` 时进入紧凑布局；
- 紧凑时每个步骤的标签与点击目标离开 DOM，列表保留完整可访问的有序序列（隐藏文本、`aria-current`）；
- `collapsedVariant`：
  - `withLabelAndControls`（默认）：当前步骤标签 + 上一步/下一步控件（仅设置 `onStepClick` 时渲染控件；控件是真实可聚焦按钮，跳过禁用步骤）；
  - `withLabel`：只有当前步骤标签；
  - `hiddenLabel`：整行摘要不渲染，只剩裸轨道；
- 当前步骤的摘要经 `<Teleport>` 渲染进列表之外的 summary 槽（官方 `createPortal`）；
- 步骤内容槽保持挂载、以 `hidden` 隐藏，保留本地状态。

## DOM 契约（与官方 SSR 逐节点一致）

```html
<!-- 水平：frame 承载公开布局样式，<ol> 保留主题目标/ref/attrs -->
<div class="astryx-stepper-frame">
  <ol class="astryx-stepper astryx-stepper--horizontal"
      aria-label="Progress"
      data-orientation="horizontal" data-indicator-position="separated">
    <li class="astryx-step astryx-step--horizontal"
        data-progress="completed">
      <div class="astryx-step-bar astryx-step__bar …" aria-hidden="true"></div>
      <div class="astryx-step__icon-label-row">
        <div aria-hidden="true" class="astryx-step-indicator …"
             data-progress="completed">…</div>
        <span class="astryx-step-label …" data-progress="completed">Cart</span>
        <span class="astryx-visually-hidden__clip">completed</span>
      </div>
    </li>
    <li class="astryx-step astryx-step--horizontal"
        data-progress="in-progress" data-selected="selected" aria-current="step">…</li>
    <li class="astryx-step astryx-step--horizontal" data-progress="not-started">…</li>
  </ol>
</div>
```

- 稳定类与主题目标（逐字符）：`astryx-stepper`、`astryx-stepper-frame`、`astryx-stepper-summary`、
  `astryx-step`、`astryx-step-indicator`、`astryx-step-label`、`astryx-step-description`、
  `astryx-step-bar`、`astryx-step-connector`；
- `data-*` 反射：`data-orientation` / `data-indicator-position`（根，始终输出）；
  `data-progress` / `data-status` / `data-selected` / `data-disabled`（step / indicator / label / description，按官方调用点）；
- 当前步骤：`aria-current="step"`（在 `{...rest}` 之后输出，调用方无法覆盖，官方注释同义）；
- `--step-connector-gap`：根声明 `inherit`，frame 声明 `0px`（官方同款），连接段 `clip-path` 使用官方 CONNECTOR_GAP 表达式。

## 样式映射

- 83 个官方 style key 逐条转写（`docs/specs/css/Stepper.json`）；`parity:css` **0 ❌**，10 ⚠️ 全部为
  ADR-4 动态值（「类 + CSS 变量」形态）或抽取器对 `content: ""` / 动态对象值的归一化伪差，见 parity 文档；
- 连接线填充：段自身是未填充轨道（`--color-border`），accent 填充是 `::before` 的 `scaleX/scaleY`
  动画；仅「前进恰好一步」给 duration/delay，其余为 0（官方 CONNECTOR FILL 语义）；
- 动态值（密度、缩进、连接段长度/位置、填充时长）一律「类规则 + 内联 CSS 变量」，变量名可读化为
  `--astryx-step-*`（ADR-4）；
- RTL：方向图标 `scaleX(-1)`、水平填充 `transform-origin` 物理翻转、`clip-path` 物理翻转，逐条照抄官方。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| i18n 文案 | ✅ 已接线（2026-11-25，共享 translator + generated-english/Stepper；原 `translations.ts` 已删除） | — |接线后替换 |
| 触摸按压 overlay 简化（无释放渐隐动画） | 共享 press 模型的 keyframes/`@property` 动画未移植，使用共享 `usePressFeedback` + hover/active/press 颜色 | 鼠标 hover/active 一致；触摸释放的淡出动画缺失（不影响结构/a11y） |
| Step 不单独作为 parity:dom 单元 | 官方 Step 脱离 Stepper context 会 throw，harness 无法构造必需上下文；且 fixtures 无法构造组件子节点 | Step 的真实 DOM 由 `Stepper.test.ts` 的 SSR 组合用例覆盖（31 例），parity:dom 覆盖容器 8 条 |
| 步骤注册用 `onMounted` + `watch`（官方 `useLayoutEffect`） | docs/02 §4 映射表 | 紧凑布局的首次切换到首帧后微任务内完成，SSR 一致 |
| `xstyle` 为普通 CSS 对象、`className`/`style` 走 attrs | ADR-5 全局偏差 | 语义等价 |

## 未覆盖 / 后续

- i18n provider 接入（替换 `translations.ts`）；
- 触摸按压释放的渐隐动画（共享 press 模型就绪后复用）；
- 紧凑布局的 summary 控件 `tooltip` 依赖 Tooltip/Button 子系统（Vue 版已传 `tooltip` prop，实际浮层行为随 Button 子系统）；
- 真实浏览器布局测量（jsdom 无布局，测试用可控 `clientWidth` + MockResizeObserver 模拟）。

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Stepper, Step} from '@syntrofic/core/Stepper';

const activeStep = ref(1);
</script>

<template>
  <Stepper :active-step="activeStep" @step-click="activeStep = $event">
    <Step :step="0" label="Cart" description="Review your items" />
    <Step :step="1" label="Shipping" />
    <Step :step="2" label="Payment" is-optional />
  </Stepper>

  <Stepper :active-step="activeStep" orientation="vertical">
    <Step :step="0" label="Account" />
    <Step :step="1" label="Profile" status="success" />
    <Step :step="2" label="Review" is-disabled />
  </Stepper>

  <Stepper :active-step="activeStep" indicator-position="on-track">
    <Step :step="0" label="Cart" />
    <Step :step="1" label="Shipping" />
  </Stepper>
</template>
```

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Stepper   # 31/31 ✅
node scripts/parity/parity-css.mjs Stepper                          # keys 83 · ✅73 · ⚠️10 · ❌0
node scripts/parity/parity-dom.mjs Stepper                          # 8/8 ✅
node scripts/audit-contract.mjs                                     # 6 件套齐全
```

## 一致性

# Stepper 一致性报告

- 官方来源：`packages/core/src/Stepper/Stepper.tsx`（582 行）+ `StepperContext.ts`（131 行）
  + `Stepper.doc.mjs`；目录合计 2704 行（含 Step.tsx 1925 / StepStatus 26 / stepper.stylex 19 / index 21）
- Vue 实现：`packages/core/src/components/Stepper/`（`Stepper.vue` + `Step.vue` +
  内部件 `StepIndicator.vue` / `StepLabelRow.vue` + `StepperContext.ts` / `translations.ts`）
- 结论：**DOM ✅ / 样式 ✅（10 ⚠️ 均为 ADR-4 动态值或抽取器归一化伪差，见下）/ 行为 ✅**
- 覆盖：`Stepper.fixtures.ts` 8 条（水平/垂直 × separated/on-track、自定义 label、density、
  horizontalOptions、消费方 attrs）；`Stepper.test.ts` 31 个用例（含 Step 的 SSR 组合覆盖）
- 验收命令与结果（2026-11-24）：
  - `node_modules/.bin/vitest run packages/core/src/components/Stepper` → **31/31 ✅**
  - `node scripts/parity/parity-dom.mjs Stepper` → fixtures ✅ 8 / ❌ 0
  - `node scripts/parity/parity-css.mjs Stepper` → keys 83 · ✅ 73 · ⚠️ 10 · ❌ 0 ·
    多余属性 0 · `@layer astryx-base` ✅
  - `node scripts/audit-contract.mjs` → 6 件套齐全
  - `/tmp/tsconfig.stepper.json`（仅 Stepper 目录）`vue-tsc --noEmit` → 0 error
    （全仓 typecheck 当前被并行代理的 `CommandPalette.types.ts` 语法错误阻塞，非本人范围）

## DOM 一致性

### 容器（parity:dom 的 8 条 fixtures 全部 ✅）

官方 SSR 与 Vue SSR 归一化后逐节点一致，覆盖：

| fixture | 覆盖点 |
| --- | --- |
| `default-horizontal` | frame > `<ol aria-label="Progress" data-orientation data-indicator-position>` |
| `vertical` | 无 frame，`<ol>` 同时是根元素 |
| `horizontal-ontrack` / `vertical-ontrack` | `data-indicator-position="on-track"` + 对应修饰类 |
| `custom-label` | `aria-label` 来自 `label` prop |
| `density-spacious` | density 只进 context，不改变容器 DOM（官方同款） |
| `horizontal-options-no-compact-ssr` | SSR（rootWidth/stepCount=0）不渲染紧凑 summary |
| `consumer-attrs` | `id` / `data-testid` / `aria-describedby` / `class` / `style` 的落点：水平时 class/style 在 frame，其余在 `<ol>` |

### Step（无独立 parity 单元，原因见「未覆盖」）

官方 Step 依赖 `StepperInternalContext`，脱离 Stepper 会 throw；parity harness 的 fixtures
只能构造原生元素、不能构造组件子节点，因此 Step 无法作为独立 parity 单元。其真实 DOM 由
`Stepper.test.ts` 的 SSR 组合用例逐节点覆盖（官方源码逐行核对）：

```html
<!-- 水平分离布局，activeStep=1 -->
<div class="astryx-stepper-frame">
  <ol class="astryx-stepper astryx-stepper--horizontal" aria-label="Progress"
      data-orientation="horizontal" data-indicator-position="separated">
    <li class="astryx-step astryx-step--horizontal" data-progress="completed">
      <div aria-hidden="true" class="astryx-step-bar astryx-step__bar …"></div>
      <div class="astryx-step__icon-label-row">
        <div aria-hidden="true" class="astryx-step-indicator …" data-progress="completed">
          <svg …>对勾圆</svg>
        </div> <span class="astryx-step-label astryx-step__label" data-progress="completed">Cart</span>
        <span class="astryx-visually-hidden__clip">completed</span>
      </div>
    </li>
    <li class="astryx-step astryx-step--horizontal" data-progress="in-progress"
        data-selected="selected" aria-current="step">…</li>
    <li class="astryx-step astryx-step--horizontal" data-progress="not-started">
      …<div class="astryx-step-indicator__badge …">3</div>…
    </li>
  </ol>
</div>
```

- `<ol>` + `<li>` 结构、`aria-label`（默认 "Progress"）、`aria-current="step"` 仅当前步 ✅
- `data-progress` / `data-status` / `data-selected` / `data-disabled` 按官方调用点反射 ✅
- 当前步标签 `data-selected="selected"` + 加粗；未开始 `data-progress="not-started"` 弱化色 ✅
- 指示器：completed → 16px 对勾圆、当前 → 环 + 点、not-started → 数字徽标；全部 `aria-hidden` ✅
- 隐藏状态文本（VisuallyHidden）：`completed` / `warning` / `error`（语义状态）；完成步也播报 `completed` ✅
- 可点击步骤：`<button type="button" aria-label="Go to step N: Label[, status]">`；
  禁用步骤保留 button + `aria-disabled="true"`（可聚焦，仅阻止激活）✅
- 描述：`id` + `aria-describedby` 连线；有指示器时描述行 `--with-indicator` 缩进 ✅
- Optional：`• Optional`；`endContent` 渲染在标签行末尾 ✅
- 内容槽在 button 之外（button 不能包含内容控件）；水平紧凑时内容 `hidden` 但保持挂载 ✅
- 四种布局（分离/on-track × 水平/垂直）的层级、连接段顺序、`aria-hidden` 均与官方一致 ✅

## 样式一致性（parity:css keys 83 · ✅73 · ⚠️10 · ❌0）

10 个 ⚠️ 逐条解释（无实现缺失，均为动态值形态或抽取器归一化差异）：

| style key | ⚠️ 原因 |
| --- | --- |
| `connectorTrack` | `content: ""`：官方 spec 归一化为空串、我们保留原始引号；两侧实际 CSS 相同（`content: ""`）。`transition-duration` 已对齐 |
| `connectorTiming` | 官方动态对象值被抽取器记成 `[object Object]`（spec 抽取缺陷）；时长/延迟经内联变量传入，属 ADR-4 已批准形态 |
| `contentIndent` | ADR-4：`padding-inline-start/end` 动态值 → 内联变量 + 类规则 |
| `densityInline` | ADR-4：`padding-inline` 动态值 |
| `otSegLeadV` | ADR-4：`height` 动态值（密度空间） |
| `otContentSegV` | ADR-4：`inset-inline-start` 动态值（预计算 calc 走内联变量） |
| `otRowPadV` | ADR-4：`padding-block/inline` 动态值 |
| `otRailBridgeV` | ADR-4：`margin-block` 动态值 |
| `otPadBlock` | ADR-4：`padding-block` 动态值 |
| `otMarginTop` | ADR-4：`margin-block-start` 动态值 |

其余 73 个 key（含 83 个 key 的绝大多数声明）值与官方逐条一致：进度条/连接段尺寸与圆角、
指示器 16px 盒子、数字徽标 13 条声明与 8 套颜色、标签排版、密度、按钮 reset、on-track 轨道
尺寸、`clip-path` CONNECTOR_GAP 表达式、summary 布局等。

## 行为一致性

| 行为 | 验证 |
| --- | --- |
| 点击步骤调用 `onStepClick(index)` 并派发 `@step-click` | 单测 ✅ |
| 禁用步骤不激活、保留 `aria-disabled` 与焦点 | 单测 ✅ |
| 前进恰好一步 → 连接段 duration = `--duration-medium`（按跨度切片）；多步跳转/后退 → `0s` | 单测断言 `--astryx-step-fill-duration` ✅ |
| 宽度 ÷ 步骤数 < `minimumStepWidth` → 紧凑布局：标签行离开列表、摘要行出现 | 单测（mock 宽度/ResizeObserver）✅ |
| 紧凑控件跳过禁用步骤、激活时重新解析目标 | 单测 ✅ |
| `collapsedVariant` 三种形态 | 单测 ✅ |
| 紧凑时内容槽 `hidden` 但不卸载 | 单测 ✅ |
| 无 Stepper 包裹时 `useStepperContext()` / Step 抛出官方文案 | 单测 ✅ |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| i18n 文案 | ✅ 已接线（2026-11-25）：共享 `useComponentTranslator` + `generated-english/Stepper`（原目录内 `translations.ts` 已删除） | — |
| 触摸按压 overlay 无释放渐隐动画 | 共享 press 模型动画（keyframes/`@property`）未移植；复用共享 `usePressFeedback` + hover/active/press 颜色 | 触摸释放的淡出缺失，结构与 a11y 不受影响 |
| 步骤注册 `onMounted` + `watch`（官方 `useLayoutEffect`） | docs/02 §4 映射 | 紧凑切换在首帧后微任务内完成；SSR 输出一致 |
| Step 无独立 parity:dom 单元 | Step 依赖 context 且 fixtures 无法构造组件子节点 | 由 SSR 组合用例覆盖（见上） |

## 未覆盖 / 后续

- i18n provider 接入（替换 `translations.ts`，其余无改动）；
- 触摸按压释放的渐隐动画（共享 press 模型补齐后复用）；
- 紧凑 summary 控件的 tooltip 浮层行为依赖 Button/Tooltip 子系统（Vue 版已传 `tooltip` prop）；
- 真实浏览器布局测量：jsdom 无布局，单测用可配置 `clientWidth` + MockResizeObserver 模拟；
  `parity:dom` 的 SSR 用例不覆盖紧凑分支（官方 SSR 同样不出现）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。