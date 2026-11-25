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

可点击步骤复用共享按压叠层。触摸释放时，叠层按主题退出时长和曲线从完整按压色渐隐至透明。减少动态效果时，渐隐最长 200ms。横向分离布局继续保留 Vue 现有触摸反馈，官方 0.7.17 的对应按钮仅绑定叠层样式。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| i18n 文案 | ✅ 已接线（2026-11-25）：共享 `useComponentTranslator` + `generated-english/Stepper`（原目录内 `translations.ts` 已删除） | — |
| 步骤注册 `onMounted` + `watch`（官方 `useLayoutEffect`） | docs/02 §4 映射 | 紧凑切换在首帧后微任务内完成；SSR 输出一致 |
| Step 无独立 parity:dom 单元 | Step 依赖 context 且 fixtures 无法构造组件子节点 | 由 SSR 组合用例覆盖（见上） |

## 未覆盖 / 后续

- i18n provider 接入（替换 `translations.ts`，其余无改动）；
- 紧凑 summary 控件的 tooltip 浮层行为依赖 Button/Tooltip 子系统（Vue 版已传 `tooltip` prop）；
- 真实浏览器布局测量：jsdom 无布局，单测用可配置 `clientWidth` + MockResizeObserver 模拟；
  `parity:dom` 的 SSR 用例不覆盖紧凑分支（官方 SSR 同样不出现）。
