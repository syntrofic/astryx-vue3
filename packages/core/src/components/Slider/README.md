# Slider

Astryx `Slider` 的 Vue 3 版本。

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Slider/Slider.tsx`（1930 行）+
  `Slider.doc.mjs` + `useSliderTouch.ts` / `sliderTouchController.ts`（触控手势子系统）
- 官方导出：`Slider`、`SliderProps`、`SliderBaseProps`、`SliderSingleProps`、`SliderRangeProps`

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Slider} from '@syntrofic/core/Slider';
const volume = ref(50);
const price = ref<[number, number]>([20, 80]);
</script>

<template>
  <!-- 单值（受控；v-model:value 等价于 :value + @update:value） -->
  <Slider label="Volume" v-model:value="volume" :on-change="v => console.log(v)" />

  <!-- 范围值 -->
  <Slider label="Price range" v-model:value="price" :min="0" :max="100" />

  <!-- 非受控（Vue 增补）：未提供 value 时用 defaultValue -->
  <Slider label="Opacity" :default-value="0.5" :min="0" :max="1" :step="0.1" />

  <!-- 文本值 / 刻度 / 垂直 / 禁用原因 -->
  <Slider label="Zoom" :value="40" value-display="text" :marks="[{value: 0, label: '0%'}, {value: 100, label: '100%'}]" />
  <Slider label="Level" :value="30" orientation="vertical" />
  <Slider label="Volume" :value="50" is-disabled disabled-message="Sharing your screen locks volume" />
</template>
```

## API 映射（官方 → Vue）

| 官方（React） | Vue | 说明 |
| --- | --- | --- |
| `value: number \| [number, number]` | 同名 prop（可选） | 提供即受控；`v-model:value` 可用 |
| `onChange(value)` | `@change="v => ..."` + `update:value` | 载荷同官方（number 或 `[number, number]`） |
| `onChangeEnd(value)` | `@change-end="v => ..."` | 拖动结束 / 键盘操作后触发 |
| — | `defaultValue`（Vue 增补） | 非受控初始值；官方是受控-only（见偏差） |
| `label` / `description` / `isLabelHidden` | 同名 prop | 由 `Field` 渲染（官方同） |
| `isDisabled` / `disabledMessage` | 同名 prop | 禁用原因 tooltip + `aria-disabled` |
| `isRequired` / `isOptional` / `status` / `width` / `labelTooltip` | 同名 prop | 透传给 `Field` |
| `min` / `max` / `step` / `orientation` | 同名 prop | 默认 0 / 100 / 1 / horizontal |
| `formatValue` | 同名 prop（函数） | 同时决定展示文本与 `aria-valuetext` |
| `valueDisplay: 'tooltip' \| 'text' \| 'none'` | 同名 prop（默认 `tooltip`） | 值展示方式 |
| `marks: Array<{value, label?}>` | 同名 prop | 刻度 + 可选标签 |
| `htmlName` | 同名 prop | 隐藏 input（范围模式两个） |
| `containerXstyle/containerClassName/containerStyle` | 同名 prop | 作用 Field 盒（无 Field 盒时忽略） |
| `controlXstyle/controlClassName/controlStyle` | 同名 prop | 作用视觉控件盒 |
| `id` / `aria-*` / `data-*` / 原生事件 | Vue attrs | 单值落到 thumb，范围模式落到 `role="group"` 容器 |
| `ref`（HTMLDivElement） | `defineExpose({el, focus, blur})` | 单值为 thumb，范围模式为 group 容器 |

`xstyle` / `className` / `style` 与官方一样**被禁止**（Field-composed 输入契约）；
字段样式走 `container*`，控件样式走 `control*`。

## 行为要点

- **单值 / 范围**：范围模式渲染 `role="group"` 容器 + 两个 `role="slider"` thumb，
  各自 `aria-label="Minimum value" / "Maximum value"`，组名来自 Field 标签
  （`aria-labelledby`）。`minStepsBetweenThumbs` 同时收紧移动钳制与
  `aria-valuemin/max`（低位 thumb 的 max = 高位 - gap，高位 thumb 的 min = 低位 + gap）。
- **受控 / 非受控**：`value` 提供即受控（只发事件，展示仍来自 prop）；
  `defaultValue` 提供即非受控（内部维护状态并同步 `update:value`）。
- **键盘**：`ArrowLeft/Right`（水平方向随 RTL 翻转语义）、`ArrowUp/Down`、`PageUp/PageDown`
  （±10 步）、`Home`/`End`（直接到边界，不吸附 step）；每次按键后触发 `changeEnd`，
  并 `preventDefault`。纯修饰键（Shift 等）不会恢复键盘焦点环。
- **焦点环**：`:focus-visible` 只画在键盘触发的焦点上（document 级输入模态追踪），
  禁用的 thumb 仍保留 Tab 停靠点与焦点环（`aria-disabled`，不触发值变更）。
- **指针**：鼠标点按轨道立即设值，命中刻度时使用刻度值。thumb 拖动及触摸/笔轨道点按由官方控制器处理，手指松开后沿释放曲线落定。
- **值 tooltip**：默认 `valueDisplay="tooltip"`，每个 thumb 有一个值锚点 `span` +
  惰性 `<template>` 哨兵（官方 useTooltip + Layer）；tooltip 内容使用官方反色表面 DOM。
  有 `disabledMessage` 时值 tooltip 让位给禁用原因 tooltip。
  **显隐状态机**（官方 `SliderValueTooltip`：`delay: 0` / `hideDelay: 0` /
  `focusTrigger: 'always'` + 拖拽期间受控 `isOpen`）：
  - hover 立即显示，离开后 100ms hover 桥接再隐藏（WCAG 1.4.13）；
  - focus 立即显示，焦点移出后按 hideDelay 隐藏；
  - 拖拽期间强制显示（另一个 thumb 强制关闭），指针移出 thumb 也不收起；
  - 释放后悬停中保持，未悬停则延迟隐藏；
  - 外部按下 / Escape 立即关闭。
  实现位置：`Slider.vue` 的「值 tooltip 状态机」小节（受控 `Tooltip :is-open` +
  与官方逐值相同的计时值）；原因见 `docs/parity/Slider.md` 偏差 #2。

## 依赖组件

`Field`（label/description/status/宽度）、`Tooltip`（值 tooltip / 禁用原因 tooltip 的
Layer 浮层）、`VisuallyHidden`（Required 文案）。与官方复用的组件一致。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

逐条见 `docs/parity/Slider.md`。摘要：

1. **触控仲裁**：官方控制器已接入。浏览器原生滚动接管、触笔和触摸惯性尚待真机验证。
2. **指针与值提示**：thumb 通过共享手势和官方控制器处理拖动、触摸轨道点按、释放惯性与联动填充。独立位置锚点在拖动期间保持原位，提示浮层跟随 thumb 移动，浮层 hover 延长显示。Vue 在 nextTick 归还 DOM 样式。
3. **重合 thumb**：鼠标轨道和共享控制器均处理方向选择与双向交接，交接时一并转移焦点和值提示。
4. **输入模态追踪**：使用所属文档的共享监听，iframe 和 PiP 中的真实焦点行为待核验。
5. **i18n**：`Minimum value`、`Maximum value` 和 `Required` 使用共享 translator。
6. **Vue 增补**：`defaultValue` 非受控、`update:value`（官方 React 版没有）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Slider/Slider.test.ts   # 79 cases
node scripts/parity/parity-dom.mjs Slider    # 36 fixtures ✅
node scripts/parity/parity-css.mjs Slider    # keys 46 · ✅46 · ⚠️0 · ❌0
```
