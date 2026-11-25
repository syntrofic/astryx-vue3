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
