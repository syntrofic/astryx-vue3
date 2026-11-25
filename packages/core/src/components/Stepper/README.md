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
| `children`（Step 列表） | `children` 或默认插槽 | `<Stepper><Step …/></Stepper>` |
| `orientation`（默认 `horizontal`） | 同名 prop | 反射 `data-orientation` |
| `onStepClick(index)` | **prop `onStepClick`** + `@step-click` 事件 | 两者都派发；禁用步骤不激活，紧凑控件跳过禁用步骤 |
| `label`（默认本地化 `Progress`） | prop `label` | 输出到 `<ol aria-label>` |
| `density`（默认 `balanced`） | 同名 prop | 通过上下文下发，Step 可覆盖 |
| `indicatorPosition`（默认 `separated`） | 同名 prop | 反射 `data-indicator-position` |
| `horizontalOptions`（默认 `{minimumStepWidth:112, collapsedVariant:'withLabelAndControls'}`） | 同名对象 prop | 见下方「紧凑布局」 |
| `xstyle` | 普通 CSS 属性对象/数组 | ADR-5 全局偏差；水平布局作用于 frame，垂直作用于 `<ol>` |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | **attrs 透传** | 水平布局作用于 frame；其余（含 `id`/`data-testid`）作用于 `<ol>`（与官方一致） |
| `ref` → `<ol>` | `defineExpose({el})` | 水平布局同样指向 `<ol>` |
| Step `indicator`（预设或 ReactNode） | 预设 / VNode prop 或 `indicator` 插槽 | 插槽或非字符串 prop 提供自定义节点 |
| Step `endContent`（ReactNode） | `endContent` 或 `end-content` 插槽 | 标签行末尾 |
| Step `children` → | `children` 或默认插槽 | 紧凑水平布局下 `hidden` 隐藏但不卸载 |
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
| Step 不单独作为 parity:dom 单元 | 官方 Step 脱离 Stepper context 会 throw，harness 无法构造必需上下文；且 fixtures 无法构造组件子节点 | Step 的真实 DOM 由 `Stepper.test.ts` 的 SSR 组合用例覆盖（31 例），parity:dom 覆盖容器 8 条 |
| 步骤注册用 `onMounted` + `watch`（官方 `useLayoutEffect`） | docs/02 §4 映射表 | 紧凑布局的首次切换到首帧后微任务内完成，SSR 一致 |
| `xstyle` 为普通 CSS 对象、`className`/`style` 走 attrs | ADR-5 全局偏差 | 语义等价 |

## 未覆盖 / 后续

- i18n provider 接入（替换 `translations.ts`）；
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
