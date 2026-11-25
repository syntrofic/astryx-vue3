# Slider

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Slider · 官方源码 `Slider`（3312 行）

A draggable control for selecting a numeric value or range within defined bounds. Supports single value and range selection, tick marks, custom value formatting, and vertical orientation. Use it when users need to explore a continuous range, such as volume, price, or percentage. Under a finger, on any touch device, it tracks as UISlider does: only the thumb takes a drag, through a target larger than it, the value follows the finger’s travel rather than jumping to it, a release coasts on before `onChangeEnd`, a swipe from the track scrolls the page, and a tap on the track or a mark sets the value when the finger lifts (the thumb springs there). A mouse drag on a thumb tracks the same way, past the same 10 px in any direction, with no lift or coast; a mouse press on the track moves the thumb there, and only a primary click presses. A pen drags as a finger does, claiming only along the track, and its drag ends at the release with no coast. A wheel or a trackpad scroll over the slider goes to whatever scrolls under it.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text (always rendered for accessibility). |
| `value` | `number \| [number, number]` | ✅ | `` | Current value: a `number` for single thumb mode or `[number, number]` for range mode. |
| `onChange` | `(value: number) => void \| (value: [number, number]) => void` |  | `` | Callback fired on value change during drag. |
| `onChangeEnd` | `(value: number) => void \| (value: [number, number]) => void` |  | `` | Callback fired when drag ends. |
| `min` | `number` |  | `0` | Minimum value. |
| `max` | `number` |  | `100` | Maximum value. |
| `step` | `number` |  | `1` | Step increment. |
| `orientation` | `'horizontal' \| 'vertical'` |  | `'horizontal'` | Orientation of the slider. |
| `formatValue` | `(value: number) => string` |  | `` | Custom value formatting function used for display and `aria-valuetext`. |
| `valueDisplay` | `'tooltip' \| 'text' \| 'none'` |  | `'tooltip'` | How the current value is displayed. |
| `marks` | `Array<{ value: number; label?: string }>` |  | `` | Tick marks at specified positions with optional labels. Unfilled marks use the track color; marks inside the filled region (at or behind the thumb, or between the thumbs in range mode) use the fill color. |
| `minStepsBetweenThumbs` | `number` |  | `0` | Minimum number of steps between thumbs in range mode; prevents thumbs from overlapping. |
| `isDisabled` | `boolean` |  | `false` | Whether the slider is disabled. |
| `htmlName` | `string` |  | `` | The HTML name attribute for form submissions. Renders hidden inputs carrying the current value (two entries in range mode). |
| `disabledMessage` | `string` |  | `` | Explains why the slider is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the thumb focusable via aria-disabled (value changes stay blocked). Use this instead of wrapping a disabled Slider in Tooltip. Disabled controls swallow the hover events an external Tooltip needs. |
| `isOptional` | `boolean` |  | `false` | Whether the field is optional. |
| `isRequired` | `boolean` |  | `false` | Whether the field is required. |
| `isLabelHidden` | `boolean` |  | `false` | Whether to visually hide the label. |
| `description` | `string` |  | `` | Description text rendered below the label. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Status indicator object (`{ type, message }`) for validation feedback. |
| `labelTooltip` | `string` |  | `` | Tooltip text for an info icon displayed next to the label. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`slider`、`range`、`slidebar`、`trackbar`、`scrubber`、`knob`、`thumb`、`rangeslider`

## Vue 用法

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
- **指针**：鼠标可按压轨道/thumb 并拖动（pointer capture + `lostpointercapture` 结束），
  按住 mark 时吸附到 mark 值。触控/笔的 UISlider 手势为最小等价实现（见 parity 文档）。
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

1. **触控手势**（`sliderTouchController.ts`，1286 行）未移植：UISlider 的 10px pan
   阈值、抬起后的惯性/spring、按下 paint 的时序、触摸目标的 gesture host 行为为最小
   等价实现；桌面鼠标拖动与键盘完整可用。**TEMP-PENDING**。
2. **值 tooltip 表面 hover 保持**：官方 Tooltip 在浮层表面 `cancelHide`；Vue 版受控
   Tooltip 未向 Slider 暴露该事件，指针从 thumb 移到浮层表面后仍按 100ms 桥接收起
   （值 tooltip 为纯文本、不可交互，影响极小）。其余状态机已与官方对齐（2026-11-25）。
3. **重合 thumb 的拖动交接**（官方 FR6 的双向交接规则）简化为「按下方向选 thumb」。
4. **输入模态追踪**为组件级 document 监听（官方为 document 级共享单例，支持 iframe
   第二文档）；单文档行为一致。
5. **i18n**：英文兜底文案内联（`Minimum value` / `Maximum value` / `Required`），待
   `InternationalizationProvider` 移植后改为 `useComponentTranslator()`。
6. **Vue 增补**：`defaultValue` 非受控、`update:value`（官方 React 版没有）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Slider/Slider.test.ts   # 79 cases
node scripts/parity/parity-dom.mjs Slider    # 36 fixtures ✅
node scripts/parity/parity-css.mjs Slider    # keys 46 · ✅46 · ⚠️0 · ❌0
```

## 一致性

# Slider 一致性报告

- 官方来源：`packages/core/src/Slider/Slider.tsx`（1930 行）+ `Slider.doc.mjs` +
  `useSliderTouch.ts` / `sliderTouchController.ts`（1286 行，触控手势子系统）
- Vue 实现：`packages/core/src/components/Slider/`
- 结论：DOM ✅（36/36 fixtures 归一化一致）/ 样式 ✅（46 keys：46 ✅、0 ⚠️、0 ❌）
  / 行为 ✅（键盘、受控/非受控、指针拖动、值 tooltip 延迟/按住保持/外部关闭；
  触控手势为最小等价实现，已登记）
- 覆盖：fixtures 36 条 —— 单值（默认 tooltip / text / none / min / max / step / 非整数 step）、
  description、isLabelHidden、isRequired、isOptional、三种 status、禁用、禁用原因、
  marks（带标签 / 无标签）、htmlName（单值/范围/禁用）、调用方 aria-labelledby、
  data-testid + id、范围（默认 / 两端同值 / minStepsBetweenThumbs / description+required /
  text / 禁用 / marks / htmlName）、垂直（+ marks）、width（数值 / 字符串）

## parity:dom（L2）

`fixtures 36 / ❌ 0`。关键对齐点：

- 根：`Field` 外壳（label span / description / status / width 由 Field 渲染）→
  `.astryx-slider[data-orientation][data-disabled]` → 可选隐藏 input →
  `.astryx-slider-control[data-orientation][data-disabled]`。
- 范围模式：control 额外 `role="group"` + `aria-labelledby="<label id>[ <caller ids>]"`；
  两个 thumb `aria-label="Minimum value"/"Maximum value"`，`aria-valuemin/max` 按
  `minStepsBetweenThumbs * step` 收紧；单值模式 thumb 自己拿 `aria-labelledby`
  （label id + 调用方 aria-labelledby）与调用方 base props。
- 稳定类与 data-* 反射逐字符一致：`astryx-slider` / `astryx-slider-control` /
  `astryx-slider-track` / `astryx-slider-thumb` + `data-orientation` + `data-disabled="disabled"`。
- 动态值形态镜像官方编译产物（ADR-4）：
  - 行程进度/填充端点：**内联自定义属性**（`--_slider-progress`、`--_slider-fill-start/end`）；
  - 垂直轨道与填充裁剪层：官方 `rtlStyles.centerInline('0px')` 编译成「类 + 内联变量」，
    Vue 同形态内联 `--x-transform: translate(-50%, 0px)` + 类规则；
  - mark 位置：**内联属性** `inset-inline-start: calc(25% + 5px)` / `bottom: ...`；
  - 触摸目标 inset：仅在粗指针（客户端）内联，SSR 与官方同为无内联。
- 值 tooltip（默认 `valueDisplay="tooltip"`）：每个 thumb 先渲染一个
  `aria-hidden` 的值锚点 `span`（`--_slider-progress`），thumb 之后是官方 useTooltip +
  Layer 的惰性 `<template></template>` 哨兵；thumb 的 `aria-describedby` 指向该层 id
  （关闭态为悬空引用，与官方 SSR 逐字符一致）。
- `disabledMessage`：aria-describedby 指向禁用原因 tooltip 层（`_R_0H5_`），值 tooltip
  被抑制；`isRequired` 追加 VisuallyHidden "Required" 的 id；`description` / `status`
  的 describedby 顺序与官方一致。

### 悬空 layer id 的处理（与官方逐字符对齐）

官方 layer id = `useId()`（React 19 SSR）。Slider 自身 body 内的 useId 顺序是
generatedId → label → description → statusMessage → required → （useTooltip 的）禁用原因
tooltip，Vue 版用 `useSliderIds()` 生成同形 `_R_<root>H<n>_`（同 `Layer/layerId.ts`、
`Selector/hooks.ts` 的既有做法）。

值 tooltip 的层 id 来自**嵌套组件** `SliderValueTooltip`，React 19 给它的是组件树编码的
tree-id（实测 `_R_69d_` / `_R_a9d_`，与 prop 分支无关），无法用 useId 复现；而关闭态
`aria-describedby` 是悬空引用，L2 只能逐字符比较。Vue 版按 Typeahead `_R_2ddH1_` 的
先例：根实例（root `0`）使用官方实测值，其它实例用带 root 前缀的等价形状保持唯一。
id 不透明，不影响运行时与可访问性；打开后 Layer 使用同一 id。

## parity:css（L3）

`keys 46 · ✅ 46 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅`

无 ⚠️ / ❌：46 个 style key 声明级一致（含 `translate` 的 `:dir(rtl)` 双值、
`(pointer: coarse)` 的 min-block/inline-size 与 24px、`color-mix` hover、
`prefers-reduced-motion` 的 0、`sliderRowMarkLabels` 的两档 padding-block-end、
`thumbHit` 的 `::before` 空内容）。此前登记的 `thumbHit` `content` 比较面差异
（官方 `""` vs 声明 `''`）在当前校验器口径下不再触发 ⚠️；实际渲染语义相同。
`focusOutlineStyles`（键盘焦点环）与 `rtlStyles.centerInline` 的声明属于官方
importedStyleModules，按 L3 规则作为共享模块声明允许内联。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | 触控/笔手势（`sliderTouchController.ts` 1286 行）| **TEMP-PENDING（W10-A11：手势内核已落地，`sliderTouchController` 待接线）**；Vue 版做最小等价实现（thumb 拖动、轨道 tap-on-lift 直接设值、无 10px pan 阈值、无抬起后的惯性/spring）|
| 2 | 值 tooltip 状态机 | ✅ **已收口（2026-11-25，w16-slider-tt）**：官方语义为 `useTooltip({delay: 0, focusTrigger: 'always'})` + 拖拽期间受控 `isOpen`。Vue 版 Tooltip 的受控/非受控在 setup 时固定（无法表达「拖拽时受控、其余非受控」的动态切换，且受控模式旁路 Tooltip 自身 hover/focus 计时器），因此状态机落在 Slider：受控 `isOpen` + 同一组计时值（显示 delay 0、隐藏 100ms hover 桥接），覆盖 hover 立即显示 / 离开延迟隐藏 / focus 显示与移出关闭 / 拖拽强制显示（另一 thumb 强制关闭）/ 释放后延迟隐藏 / 外部按下与 Escape 立即关闭 | 与官方行为一致；仅 tooltip 表面 hover 桥接（Layer surface `cancelHide`）未复刻（见「未覆盖」） |
| 2a | `labelTooltip`（FieldLabel → InfoTip） | ✅ **已接线（2026-11-25）**：`Slider` 透传 `labelTooltip` 给 `Field`，`FieldLabel` 渲染 `InfoTip`（sibling `<Tooltip>`），按钮输出 `aria-describedby` |
| 3 | 重合 thumb 的拖动交接 | 官方 FR6 在首次移动方向 / 指针越过兄弟 thumb 时双向交接拖动与焦点；Vue 版只在按下时按方向选 thumb | 两个 thumb 完全重合时，鼠标拖动不会在越过兄弟后自动交接（键盘与常规拖动不受影响） |
| 4 | 输入模态追踪 | 官方是 document 级共享单例（支持同源 iframe / PiP 第二文档）；Vue 版是组件级 document 监听 | 单文档行为一致；第二文档场景需各自挂载 |
| 5 | 值 tooltip 关闭态层 id | 见上文「悬空 layer id 的处理」：嵌套 tree-id 无法用 useId 复现 | id 不透明；Parity 已对齐，运行时引用正确 |
| 6 | i18n | `InternationalizationProvider` 属 Tier 0 未移植子系统 | 英文兜底文案内联（`Minimum value` / `Maximum value` / `Required`，与官方 en 目录逐字一致）；非英文 locale 暂不生效 |
| 7 | Vue 增补 `defaultValue` / `update:value` | 官方 Slider 是受控-only（无 useControllableState）；Vue 习惯 v-model | 纯增补，不影响官方用法与 SSR DOM（fixtures 全部走受控 `value`） |

## 未覆盖 / 后续

- `formatValue` 是函数，不可 JSON 序列化，不进 L2 fixtures；由单测覆盖
  （`aria-valuetext` 与文本展示）。
- `labelTooltip` 分支由 `Field`/`FieldLabel` 渲染，其 InfoTip 层 id 是嵌套 tree-id
  （实测 `_R_j_`），关闭态为悬空引用，无法在 L2 逐字符对齐；该分支不进 fixtures，
  由 Field 的测试与 README 覆盖（Slider 只负责透传）。
- 触控手势（#1）待 `sliderTouchController` 完整移植后替换；替换时以本报告的
  DOM/aria 与状态机单测作为回归基线。
- 值 tooltip 表面 hover 保持：官方 Tooltip 在浮层表面 `cancelHide`（WCAG 1.4.13
  hoverable），Vue 版受控 Tooltip 不给 Slider 暴露该事件，因此指针从 thumb 移到
  浮层表面后仍按 100ms 桥接收起。值 tooltip 为纯文本、不可交互，影响极小；
  若后续 Tooltip 暴露 `cancelHide`/`scheduleHide` 或支持动态受控，可去掉该余量。
- `motion/uikit/slider` 的实测常量（`thumbHitTarget: 48` 已用于触摸目标 inset；
  `trackingGain` / `releaseSpring` 随触控子系统一起待移植）。

## P4 接线（2026-11-25，w14-wiring）

- `labelTooltip` 路径确认接线：`Slider` → `Field` → `FieldLabel`（`InfoTip` 组合共享
  `Tooltip`）。新增 2 例单测（有/无 `labelTooltip` 的 InfoTip 渲染与 `aria-describedby`）；
  Slider 71 例通过。

## 值 tooltip 状态机（2026-11-25，w16-slider-tt）

官方对应：`SliderValueTooltip` = `useTooltip({placement, delay: 0, focusTrigger: 'always',
isOpen})`，其中 `isOpen = draggingThumb === null ? undefined : draggingThumb === thumbIndex`
（Slider.tsx L1646-1663）。

Vue 实现（`Slider.vue`「值 tooltip 状态机」小节）：受控 `Tooltip :is-open` +
Slider 内状态机，状态与迁移：

| 状态 / 事件 | 迁移 | 官方对应 |
| --- | --- | --- |
| hover 进入 | `delay 0` → 立即显示（`scheduleValueTooltipShow`） | `useTooltip` 的 `handleMouseEnter` + delay 0 |
| hover 离开 | `hideDelay 0` → 100ms `HOVER_BRIDGE_DELAY` 后隐藏 | `useTooltip` 的 `scheduleHide` |
| focus 到达 | 立即显示（`showValueTooltipNow`） | `focusTrigger: 'always'` 的 focus 路径 |
| focus 移出 | 100ms 后隐藏 | `handleFocusOut` → `scheduleHide` |
| 拖拽开始 | `isOpen = true`，另一个 thumb `isOpen = false` | `isOpen={draggingThumb === thumbIndex}` |
| 拖拽中指针离开 thumb | 保持显示（不调度隐藏） | 受控 `isOpen=true` 抑制 `scheduleHide` |
| 拖拽释放 | 悬停中保持；否则 100ms 后隐藏 | `isOpen` 交回 `undefined`，hover/focus 规则接管 |
| 外部按下 / Escape | 立即关闭（document capture 收口） | Tooltip 的 Layer 关闭栈；受控态需调用方收口 |
| valueDisplay 切走 / 卸载 | 清计时器 + 收回浮层 | useTooltip 卸载清理 |

**为什么状态机在 Slider 而不是直接用 Tooltip 的 delay/hideDelay**：Vue `Tooltip.vue` 在
setup 时按 `isOpen !== undefined` 决定受控分支并把它固定下来；官方在同一实例上从
`undefined` 切到 `true/false`（拖拽），Vue 版无法用 props 表达该动态切换。同时受控
分支会旁路 `useTooltip` 的 hover/focus 计时器，`delay`/`hideDelay` 传入也不生效。
Slider 因此用受控 `isOpen` + 与官方逐值相同的计时常量（0 / 100ms 桥接）实现同一状态机；
Tooltip 侧仍保留官方参数（`:delay="0"` / `:hide-delay="0"` / `focus-trigger="always"`）
作为契约记录。未改共享 `Tooltip` 组件。

单测：`Slider.test.ts` 的「值 tooltip 状态机（delay / hold / 关闭）」8 例，覆盖
hover 打开/桥接隐藏、focus/blur、拖拽保持、释放延迟、悬停保持、外部按下、Escape、
范围双 thumb 强制关闭与官方参数断言。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。