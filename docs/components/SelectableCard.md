# Selectable Card

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Container / Card · 官方源码 `SelectableCard`（653 行）

A card that toggles between selected and unselected states with an accent border. For navigation use ClickableCard.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessibility label. |
| `isSelected` | `boolean` | ✅ | `` | Controlled selection state. |
| `onChange` | `(isSelected: boolean) => void` | ✅ | `` | Called when toggled. |
| `isDisabled` | `boolean` |  | `false` | Disables the card. |
| `children` | `ReactNode` |  | `` | Card content. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `4` | Inner padding. |
| `variant` | `'default' \| 'transparent' \| 'muted' \| 'blue' \| 'cyan' \| 'gray' \| 'green' \| 'orange' \| 'pink' \| 'purple' \| 'red' \| 'teal' \| 'yellow'` |  | `'default'` | Background color variant. |
| `elevation` | `'none' \| 'low' \| 'med' \| 'high'` |  | `'none'` | Resting shadow depth. The selection ring composes on top, so a selected card keeps its shadow. |
| `width` | `SizeValue` |  | `` | Card width. |
| `height` | `SizeValue` |  | `` | Card height. |
| `maxWidth` | `SizeValue` |  | `` | Maximum card width. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`card`、`selectable`、`toggle`、`checkbox`、`radio`、`selection`

## Vue 用法

# SelectableCard（可选择卡片）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/SelectableCard/)
> `src/SelectableCard/SelectableCard.tsx`（615 行）+ `selectableCardInput.ts`（34 行）
> + `SelectableCard.doc.mjs` + `index.ts`。
> 一致性报告：[`docs/parity/SelectableCard.md`](../../../../../docs/parity/SelectableCard.md)。

在选中/未选中之间切换的卡片：视觉复用 Card，选中态通过 Card 的 `--_card-ring` 阴影槽位
画内嵌环（零布局抖动）并同步改边框色；隐藏的原生 `<input type="checkbox">` 承担
可访问角色、名称与选中状态。

## 文件

| 文件 | 内容 |
| --- | --- |
| `SelectableCard.vue` | SFC：Card 组合 + 隐藏 input + 选中/交互样式 |
| `SelectableCard.types.ts` | `SelectableCardProps`（对齐官方 `.d.ts`） |
| `SelectableCard.fixtures.ts` | parity:dom 输入，39 条 fixtures |
| `SelectableCard.test.ts` | 24 个用例：SSR 状态 / 切换事件 / 键盘 / radio / 浮层捕获 / 样式契约 |
| `selectableContainer.ts` | 官方 `useClickableContainer` 的容器规则子集（TEMP-PENDING） |
| `selectableCardInput.ts` | 内部：组内 radio 注入上下文（官方 internal context 的 Vue 等价物） |
| `pressOverlay.css` | 官方 `interactionOverlayStyles.pressedAlpha`（触摸按压强度 + 释放动画） |
| `index.ts` | 导出组件与类型（对应官方 `index.ts` 的导出集合） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label: string`（必填） | `label` | 隐藏 input 的 `aria-label` |
| `isSelected: boolean`（受控，必填） | `isSelected` | 反射为 `data-selected="true"\|"false"`（**始终输出**） |
| `onChange: (isSelected) => void`（必填） | `@change` / `:on-change` | `emit('change', isSelected)`；另提供 `update:isSelected` 支持 `v-model:is-selected` |
| `onClick?` / `onMouseUp?` / `onPointerDown?` | 同名 prop | 与内部处理器链式调用（官方顺序）；嵌套交互元素上的点击同样会调用调用方 `onClick`（官方 `composedOnClick` 语义） |
| `onClickCapture?` | 同名 prop | 捕获阶段兼容路径（见 §交互语义） |
| `isDisabled?: boolean`（默认 false） | `isDisabled` | 保留 tab 停点 + `aria-disabled`，阻止切换 |
| `padding/variant/elevation/width/height/maxWidth` | 同名 | 透传给 Card |
| `children: ReactNode` | **默认插槽** | 可包含嵌套交互元素 |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式（ADR-5） |
| `className` / `style` / `id` / 其余原生事件 | attrs 透传 | 合并到 Card 根 div（ADR-5） |

> **事件 prop 命名（Vue ↔ React）**：官方原生回调 `onClick` / `onMouseUp` / `onPointerDown`
> 在 Vue 版声明为**同名 prop**（官方组件消费后组合调用）。推荐写法：`@click`、
> `:on-mouse-up`、`:on-pointer-down`（React 迁移写法 `:onMouseUp` 亦可）；`onClickCapture`
> 用 `@click.capture`（编译为同名 prop）。直接写原生 `@mouseup` / `@pointerdown` 会作为
> 原生监听透传，不与内部处理器组合。

### 事件 / v-model

```vue
<!-- 受控：官方风格（onChange 属性在 Vue 中即 change 事件监听） -->
<SelectableCard label="Option A" :is-selected="selected" :on-change="fn" />

<!-- 受控：Vue 惯用 v-model -->
<SelectableCard label="Option A" v-model:is-selected="selected" />
```

## DOM 契约（与官方逐字符一致）

```html
<div class="astryx-card … astryx-selectable-card" data-variant="default"
     data-elevation="none" data-astryx-pressable data-selected="true">
  <input type="checkbox" aria-label="Option A" checked class="astryx-selectable-card__sr-only" />
  <slot />
</div>
```

- 卡片表面是普通 `<div>`，**没有** role / tabIndex；角色/名称/`checked` 由视觉隐藏的
  原生 checkbox 承担（Space 原生切换 + Enter 额外接线）；
- 选中态：Card 的 `box-shadow` 第二个槽位 `--_card-ring` 画 `inset 0 0 0 2px <ring>`，
  同时 `border-color` 同步变化；环色**按 `data-variant` 选择**（官方 `selectedStyleForVariant`
  的 switch 等价实现）：default/transparent/muted → `--color-accent`，调色板变体 →
  `--color-border-<name>`，主题追加的未知变体 → `--selectable-card-ring-color`（默认 accent）；
- 禁用时：根元素不展开 pressable 标记、不挂 onClick/onMouseUp；input 带
  `aria-disabled="true"`；Enter/Space 被吞掉；
- 组内 radio（官方 Lab 的 `SelectableCardGroup`）：input 变 `type="radio"` 并带
  `name`/`value`（组外一律 checkbox）。当前包内无 provider，默认 checkbox
  （`selectableCardInput.ts` 已准备好提供方接口）。

## 交互语义

- 点击卡片表面 → `requestChange()`：checkbox → 取反；radio → 只选中不取消；
- 点击嵌套交互元素不切换（容器规则）；文本选区内点击不切换；
- Enter 在隐藏 input 上切换；Space 交由原生（避免双触发）；IME composing 时忽略；
- `onClickCapture` 兼容路径：卡片内打开的浮层（`[data-astryx-layer-root]`）里的点击会被
  浮层根在冒泡前拦住；官方在捕获阶段把该点击交给消费方 `onClick`。Vue 版按同语义组合
  （内部处理器在前、消费方捕获处理器在后），浮层内点击**不会**切换选中；
- 挂载后把 `data-pressable-container="true"` 写到根元素（官方 effect 行为；SSR 不输出）。

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
const selected = ref(false);
</script>

<template>
  <SelectableCard label="Option A" v-model:is-selected="selected" variant="blue">
    <p>Option A</p>
  </SelectableCard>

  <!-- 多选组：外部用 Set 管理每张卡的 isSelected -->
  <SelectableCard
    label="Option B"
    :is-selected="picked.has('b')"
    :on-change="(next) => toggle('b', next)" />
</template>
```

## 已登记偏差

1. **`onChange` → 事件**：官方受控回调按 ADR-5 映射为 `emit('change', isSelected)`（并提供
   `update:isSelected`）。React 迁移写法 `:onChange` 仍可用；函数身份/调用时机一致。
2. **`useClickableContainer` 的组件内副本**（`selectableContainer.ts`）：同 ClickableCard，
   TEMP-PENDING；`isLayerSurface` 以「最近的 `data-astryx-layer-root`」近似。
3. **`pressOverlay.css` 独立文件**：`animation-name` 不在工具声明集 → 放独立 CSS
   （理由同 ClickableCard/README §偏差 2）。
4. **`content: ''` 的 parity:css ⚠️**：工具归一化差异（官方 `""` → 空串），CSS 语义相同。
5. **`data-selected` + 属性选择器实现选中环**：官方用运行时 switch 选 StyleX 类；Vue 版
   用 `[data-selected='true'][data-variant='…']` 选择器（`data-selected` 本就是官方反射契约），
   行为与优先级等价；选择器用 `.astryx-card.astryx-selectable-card`（0,3,0/0,4,0）压过
   Card 的 `[data-variant='default']` 边框规则，不依赖样式表顺序。
6. **类名 / `xstyle`**：ADR-1 / ADR-5 全局偏差（同其它组件）。
7. **`displayName`**：无 Vue 等价物（`defineOptions({name})` 对等）。

## 未覆盖 / 后续

- 组内 radio 的完整行为（官方 Lab `SelectableCardGroup` 未移植）：注入接口与 radio 分支
  已实现并单测；组件提供方待 Lab 批次。
- L5 视觉：选中环与海拔阴影的叠加、真实浏览器中的过渡曲线、触摸按压释放动画。
- 键盘：AT 下 checkbox/radio 的完整朗读与 Space 原生切换（单测覆盖处理器层）。
- `onClickCapture` 兼容路径在不 stopPropagation 的自定义浮层上的双调用（真实 Layer 会
  在冒泡前停止，官方注释亦说明这是「到下一个 minor 为止」的兼容路径）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/SelectableCard   # 24 passed
node scripts/parity/parity-dom.mjs SelectableCard                          # ✅ 39/39 fixtures
node scripts/parity/parity-css.mjs SelectableCard                          # keys 16 · ✅ 15 · ⚠️ 1 · ❌ 0
```

## 一致性

# SelectableCard 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/SelectableCard/SelectableCard.tsx`
  （615 行）+ `selectableCardInput.ts`（34 行）+ `SelectableCard.doc.mjs` + `index.ts`；
  行为源自 `src/hooks/useClickableContainer.ts`、`src/utils/{focusOutline.stylex,interactionOverlay,disabledInteraction}.ts`
- Vue 实现：`packages/core/src/components/SelectableCard/`
  （`SelectableCard.vue` / `SelectableCard.types.ts` / `SelectableCard.fixtures.ts` /
  `SelectableCard.test.ts` / `selectableContainer.ts` / `selectableCardInput.ts` /
  `pressOverlay.css` / `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：`content` 引号归一化差异）/ 行为 ✅**
- 覆盖：fixtures **39** 条；选中/未选中两个状态、13 个 variant × 两态（选中环色全分支）、
  禁用 × 两态、3 个 elevation、显式 padding、sizing、调用方 class/data-*、嵌套交互元素。
  组件单测 24 例（SSR 状态 + 切换事件 + 键盘 + 组内 radio + 浮层捕获 + attrs + 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs SelectableCard
#   SelectableCard（39 fixtures）→ fixtures ✅ 39 / ❌ 0

node scripts/parity/parity-css.mjs SelectableCard
#   keys 16 · ✅ 15 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/SelectableCard
#   24 passed
```

L3 数据源：`docs/specs/css/SelectableCard.json`；共享模块（`theme.json`、`utils.json`）
声明属性计入「允许的额外属性」（focus ring / interactionOverlay）。

## style key 明细（16 个）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `interactive`（ring 颜色变量 / position / cursor / transition） | 11 | ✅ |
| `overlay`（`::after` + `--_press-overlay` 各状态臂 + border-radius inherit） | 19 | ⚠️ 见下 |
| `disabled`（cursor default / opacity 0.5） | 2 | ✅ |
| `srOnly`（视觉隐藏 input） | 9 | ✅ |
| `selected`（accent 边框 + `--_card-ring`） | 2 | ✅ |
| `selectedBlue` / `selectedCyan` / `selectedGray` / `selectedGreen` / `selectedOrange` / `selectedPink` / `selectedPurple` / `selectedRed` / `selectedTeal` / `selectedYellow` | 各 2 | ✅ ×10 |
| `selectedUnknown`（`--selectable-card-ring-color` 主题杠杆） | 1 | ✅ |

### ⚠️ 明细：`overlay` 的 `content`

同 ClickableCard：官方 spec 值 `content: ""` 被工具归一化为空串，我们的声明取原始文本 `''`，
报「值不一致」。CSS 语义相同，属**工具归一化差异**（建议同 ClickableCard 报告中的工具修复）。

## 已登记偏差

1. **`onChange` → 事件**：官方 `onChange(isSelected)` 受控回调按 ADR-5 映射为
   `emit('change', isSelected)`，并额外提供 `update:isSelected`（支持 `v-model:is-selected`）。
   React 迁移写法 `:onChange` 在 Vue 中同样可用（声明 emits 后即事件监听属性）。
   载荷/调用时机与官方一致。
2. **`useClickableContainer` 组件内副本**（`selectableContainer.ts`）：共享 `composables/useClickableContainer.ts` 已落地；副本待切换（G15 代码复用债，无行为差异）。
   `isLayerSurface` 以 `data-astryx-layer-root` 近似（同 ClickableCard）。
3. **`pressOverlay.css` 独立文件**：理由同 ClickableCard（`animation-name` 不在工具声明集）。
4. **`content: ''` 的 ⚠️**：工具归一化差异（见上）。
5. **选中环用属性选择器而非运行时 switch**：官方 `selectedStyleForVariant(variant)` 在运行时
   选 StyleX 类；Vue 版用 `[data-selected='true'][data-variant='…']` 选择器（`data-selected`
   本就是官方反射契约），并用 `.astryx-card.astryx-selectable-card`（0,3,0/0,4,0）压过 Card 的
   `[data-variant='default']` 边框规则，不依赖样式表加载顺序。`selectedUnknown` 的
   `--selectable-card-ring-color` 杠杆逐字符保留。
6. **组内 radio 上下文**：官方 React context（`internal/selectable-card`）→ Vue
   `provide`/`inject`（`selectableCardInput.ts`，内部、不从 index 导出，保持官方公开导出集合）。
   当前包内无 SelectableCardGroup（Lab 未移植）→ 无 provider 时渲染 checkbox（官方同）。
7. **内部类**：`astryx-selectable-card--disabled` / `__sr-only`（归一化忽略）；稳定契约是
   `astryx-card` + `astryx-selectable-card` + `data-variant` / `data-elevation` /
   `data-selected` / `data-astryx-pressable`（逐字符一致，39 条 fixtures 验证）。
8. **`xstyle` 语义**：ADR-5 全局偏差；**`ref`**：`defineExpose({el})`。

## 未覆盖 / 后续

- **组内 radio 完整行为**：官方 Lab `SelectableCardGroup` 未移植；注入接口、radio 分支、
  只选中不取消的逻辑已实现并单测。组件提供方待 Lab 批次。
- **L5 视觉**：选中环与海拔阴影叠加、真实浏览器中的过渡曲线与触摸按压释放动画。
- **`onClickCapture` 兼容路径**：官方注释说明这是「到下一个 minor 为止」的兼容路径
  （浮层根在冒泡前停止点击）。单测用 `stopPropagation` 模拟真实 Layer；不 stopPropagation 的
  自定义浮层会出现消费方 `onClick` 双调用（捕获 + 冒泡），与官方注释场景一致。
- **AT / 键盘**：checkbox/radio 的朗读与 Space 原生切换需真实浏览器；单测覆盖处理器层
  （Space 不重复接线、Enter 额外切换、IME composing 忽略、禁用时吞键）。

## 备注（供 Lead / 工具链）

- 与 ClickableCard 同源的 `content` ⚠️ 与组件内 hook 副本策略一致，建议工具与共享 composables
  各修一处后统一迁移。
- fixtures 的 `onChange` 无法 JSON 序列化 → 受控回调由单测覆盖；fixtures 中 `isSelected`
  通过 props 直接受控（不需要父组件状态即可 SSR）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。