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
### 0.7.23 的数值和禁用说明

默认 `valueDisplay="tooltip"` 为每个滑块渲染独立定位锚点、值描述和浮层标记。
`useSliderIds()` 使用 Vue `useId()` 为两个滑块分别分配可水合的 ID。
`aria-describedby` 先引用服务端输出的隐藏文本。首次打开后，同一个 ID 由
`role="tooltip"` 的首个内容元素接替。关闭时内容仍在 DOM 中。
指针命中和触摸位移通过内容节点找到所属浮层，范围包含浮层内边距。

有禁用原因时，滑块引用禁用说明，省略数值提示。描述、状态、必填提示和禁用原因
按各自出现的条件依次加入 `aria-describedby`。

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
| 2 | 值提示状态机 | Slider 管理受控开关、聚焦、悬停和拖拽。在滑块与浮层之间保留 100ms 的移动时间。 | 真实触摸手感仍需真机复核 |
| 2a | `labelTooltip` | 通过 FieldLabel 的 InfoTip 展示帮助 | 说明按钮引用提示内容，显示时另用 `aria-controls` 指向浮层。 |
| 3 | 重合 thumb 的拖动交接 | 鼠标从重合点按下后按首次有效移动选择 thumb，越过另一个 thumb 时转交拖动、焦点和值提示 | 宽刻度标签、RTL 和真实指针捕获待核验 |
| 4 | 输入模态追踪 | 使用共享的 `useInteractionModalityTracking`，监听绑定到控件所属文档 | iframe 与 PiP 的真实焦点待核验 |
| 5 | 数值提示 ID | 每个滑块有独立的描述 ID | 同一 ID 在首次显示前后始终指向描述节点。 |
| 6 | i18n | `Minimum value`、`Maximum value` 和 `Required` 通过 `useComponentTranslator()` 读取 Provider 语言 | 英文兜底来自生成的 Slider 目录 |
| 7 | Vue 增补 `defaultValue` / `update:value` | 官方 Slider 是受控-only（无 useControllableState）；Vue 习惯 v-model | 纯增补，不影响官方用法与 SSR DOM（fixtures 全部走受控 `value`） |

## 未覆盖 / 后续

- `formatValue` 是函数，不可 JSON 序列化，不进 L2 fixtures；由单测覆盖
  （`aria-valuetext` 与文本展示）。
- `labelTooltip` 由 `Field`、`FieldLabel` 和 `InfoTip` 组合渲染，Slider 的透传由单测覆盖。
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

0.7.23 中 `useTooltip` 会跟踪受控值的变化。Slider 仍由自身管理受控显示状态，
以协调两个滑块的拖拽交接、悬停桥接和焦点。显示延迟为 0，移出后保留 100ms。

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
