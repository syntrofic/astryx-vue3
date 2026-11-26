# Slider 一致性报告

- 官方来源：`packages/core/src/Slider/Slider.tsx`（1930 行）+ `Slider.doc.mjs` +
  `useSliderTouch.ts` / `sliderTouchController.ts`（1286 行，触控手势子系统）
- Vue 实现：`packages/core/src/components/Slider/`
- 结论：DOM ✅（36/36 fixtures 归一化一致）/ 样式 ✅（46 keys：46 ✅、0 ⚠️、0 ❌）
  / 行为 ✅（键盘、受控/非受控、指针拖动、值 tooltip 延迟/按住保持/外部关闭；
  本批接线见下方触控条目，尚未运行验证）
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
| 1 | 触控/笔手势（`sliderTouchController.ts`） | 已接入官方纯控制器和共享手势宿主。支持 10px 拖动阈值、延迟按压、轨道触摸点按、当前值惯性和 thumb/fill 的联动。Vue 在下一次 DOM 提交后归还动画样式并发出结束值。 |
| 2 | 值 tooltip 状态机 | ✅ **已收口（2026-11-25，w16-slider-tt）**：官方语义为 `useTooltip({delay: 0, focusTrigger: 'always'})` + 拖拽期间受控 `isOpen`。Vue 版 Tooltip 的受控/非受控在 setup 时固定（无法表达「拖拽时受控、其余非受控」的动态切换，且受控模式旁路 Tooltip 自身 hover/focus 计时器），因此状态机落在 Slider：受控 `isOpen` + 同一组计时值（显示 delay 0、隐藏 100ms hover 桥接），覆盖 hover 立即显示 / 离开延迟隐藏 / focus 显示与移出关闭 / 拖拽强制显示（另一 thumb 强制关闭）/ 释放后延迟隐藏 / 外部按下与 Escape 立即关闭 | 已补浮层 hover 桥接、焦点模态门控与独立位置锚点；真实输入与浮层定位待浏览器验证 |
| 2a | `labelTooltip`（FieldLabel → InfoTip） | ✅ **已接线（2026-11-25）**：`Slider` 透传 `labelTooltip` 给 `Field`，`FieldLabel` 渲染 `InfoTip`（sibling `<Tooltip>`），按钮输出 `aria-describedby` |
| 3 | 重合 thumb 的拖动交接 | 鼠标从重合点按下后按首次有效移动选择 thumb，越过另一个 thumb 时转交拖动、焦点和值提示 | 宽刻度标签、RTL 和真实指针捕获待核验 |
| 4 | 输入模态追踪 | 使用共享的 `useInteractionModalityTracking`，监听绑定到控件所属文档 | iframe 与 PiP 的真实焦点待核验 |
| 5 | 值 tooltip 关闭态层 id | 见上文「悬空 layer id 的处理」：嵌套 tree-id 无法用 useId 复现 | id 不透明；Parity 已对齐，运行时引用正确 |
| 6 | i18n | `Minimum value`、`Maximum value` 和 `Required` 通过 `useComponentTranslator()` 读取 Provider 语言 | 英文兜底来自生成的 Slider 目录 |
| 7 | Vue 增补 `defaultValue` / `update:value` | 官方 Slider 是受控-only（无 useControllableState）；Vue 习惯 v-model | 纯增补，不影响官方用法与 SSR DOM（fixtures 全部走受控 `value`） |

## 未覆盖 / 后续

- `formatValue` 是函数，不可 JSON 序列化，不进 L2 fixtures；由单测覆盖
  （`aria-valuetext` 与文本展示）。
- `labelTooltip` 分支由 `Field`/`FieldLabel` 渲染，其 InfoTip 层 id 是嵌套 tree-id
  （实测 `_R_j_`），关闭态为悬空引用，无法在 L2 逐字符对齐；该分支不进 fixtures，
  由 Field 的测试与 README 覆盖（Slider 只负责透传）。
- 本轮未运行验证。共享宿主通过 Pointer Events 接收触摸输入，移动端原生滚动仲裁和触摸惯性尚待真机验证。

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
| focus 到达 | 键盘或按压中的 thumb 立即显示 | `focusTrigger: 'always'` 的 focus 路径 |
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

## props API 差异（审计残留说明）

- **联合分支**：`SliderComponentProps` 已改为「单值 | 范围」的扁平判别联合
  （`value?: number | [number,number]` 各归其位）并含 `defaultValue`，与官方
  `SliderProps` 分支结构一致。
- **`onChange` / `onChangeEnd` 回调 prop**：官方为必填回调；Vue 版作为可选 prop
  保留，消费方也可用 `@change` / `@change-end` 监听——`emit('change'|'changeEnd')`
  经 vnode props 找到并调用传入的 `onX`（与 prop 同义，无重复调用），故不再手动
  `props.onChange?.()`。
