# Layer 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Layer/`（`useLayer.tsx` 2853 行 +
  useLayerDismissal / layerStack / layerAnimations / layerViewportInset / layerSlideRules /
  layerEntranceSide / layerHost / anchorName / LayerContext / LayerProvider 等 30+ 文件）
- Vue 实现：`packages/core/src/components/Layer/`
- 结论：样式通过，4 项动态 offset 说明见下。DOM **n/a**（官方只提供 hook 和 provider）。
- 覆盖：fixtures 7 条（context/fixed、四种 placement、role、light dismiss）

## parity:css

`keys 33 · ✅ 29 · ⚠️ 4 · ❌ 0 · 多余属性 0`

⚠️ 4 条均为官方动态值（`offset`），Vue 用 ADR-4 的 CSS 变量
`var(--_astryx-layer-clearance)` 承载：

- `placementBelow.margin-block-start`、`placementAbove.margin-block-end`
- `placementEnd.margin-inline-start`、`placementStart.margin-inline-end`

公开的 `layerAnimations` 样式对象以内联 CSS 变量接入
`layerAnimationPreferences.css`，由该样式对象的入口加载。Layer 容器使用自己的
方向与媒体查询规则。两条入口共用 `layerAnimations.css` 的关键帧。
Chromium 逐项核对了四个放置方向、LTR 和 RTL、粗细指针以及减少动效开关的 32 种组合。
粗指针减少动效时，两条入口均使用 200 ms 淡入。

Chrome 对达到视口高度上限的气泡可能保留翻转后的锚点位置，使底部超出视口。
Layer 在首次呈现时检查实际高度。大于上下可用空间且达到上限的表面使用视口块轴
范围，行内轴继续跟随锚点。普通尺寸、离开视口的锚点和要求避让锚点的表面沿用
固定版回退选择。全高、离屏保持及滚动后重新对齐均在浏览器故事中复测。

闭合的 context Layer 用静态 VNode 水合 `<template>` 哨兵。Vue 的普通元素水合
会把空哨兵当成过渡模板并尝试取出子节点。保留同一个 DOM 节点的回归用例通过，
独立复制的 Tooltip、DropdownMenu 和 HoverCard 也通过了 Chromium 水合。

## 软键盘 clearance（W9-softkb）

- 共享抽象：`composables/keyboardHeight.ts`（visualViewport 监听 / 高度 / 焦点路由）、
  `keyboardModel.ts`（Gboard 曲线时序）、`keyboardLayoutGuide.ts`（transition）、
  `layoutViewport.ts`；Layer 侧 `useLayerKeyboardClearance.ts` + `layerKeyboardClearance.ts`
  + `settledBox.ts`（官方同路径）。
- 接线：`useLayer` 在打开期间订阅 guide；`data-layer-anchored` 只渲染在 anchor 定位的
  context 层；`layerStyle` 的
  `--_layer-keyboard-max-block-size` / `--_layer-keyboard-overflow` /
  `--_layer-keyboard-inset-block-end` / `--_astryx-layer-lift` 从真实键盘状态派生，
  无键盘时是官方的 `100vh / visible / initial / 0px` 默认值。
- 语义差异：官方用 `flushSync` 在一次任务内「写 cap → 量盒 → 写 lift」；Vue 渲染异步，
  每次写入与随后的测量之间用 `nextTick` 刷新 DOM（跨微任务，首帧可能读到未 cap 的盒子，
  下一帧稳定）。guide 的 show 时机（Chrome 曲线时长 / 非 Chrome 383.3ms 通知时长）、
  键盘收起仅在层内的按压结束并完成点击后解除，inset 保留最大值至层关闭。
  运行时替换打开的表面时，下一动画帧按新表面重新计算。
- 测试：`Layer.test.ts` 新增 2 例（stub visualViewport：键盘 300px → cap 390px /
  overflow auto / inset 310px；fixed 层不 cap）。

## 锚点解析（resolveAnchor，w12-bugfix / G28）

- 新增 `Layer/resolveAnchor.ts`（Layer 入口导出）：把 Vue 模板 ref / props 收到的值解析成真实
  `HTMLElement` —— 值本身是元素 → 直接用；组件实例 → `$el`；`defineExpose({el})` 约定 → `el`；
  其余（注释节点、字符串 ref、null）→ `null`。
- `Layer.vue` 对 `anchor` prop 做同款防御（`anchor: () => resolveAnchor(props.anchor)`）：即使某个
  消费方把组件实例当元素传进来，层也不会退回无锚定定位。`LayerProps.anchor` 类型仍是
  `HTMLElement | null`（官方同形），防御是运行时的。
- 为什么需要：官方 React 侧 `forwardRef` 把 ref 转发到 DOM 元素；Vue 的模板 ref 指向组件时拿到的是
  **组件实例**（`instanceof HTMLElement === false`）。旧实现直接丢弃实例 → 层无 anchor、trigger 上没有
  `anchor-name`，popover 落到视口默认位置（DropdownMenu 的 open/pointer、open/keyboard 全部受影响）。
- 消费方：DropdownMenu（默认 Button / `renderTrigger` / `#trigger` 插槽）、Popover（`#trigger` ref）、
  Tooltip（外部 `anchor`）已接线；其余浮层组件经 Layer 的防御性解析自动受益。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | corrective portal | 观察 marker 祖先的移动，重新解析宿主并保留文字方向和书写模式 | 水合期间多次移动及嵌套模态待核验 |
| 2 | 退出动画 | 原生浮层等待有限关闭过渡，PopoverTouch 另外用共享退场副本 | 各宿主的原生顶层退场待核验 |
| 3 | 软键盘 | `useLayerKeyboardClearance` 接 cap、lift、inset、按压后恢复和替换表面的逐帧重测 | Vue 通过微任务提交后读取布局 |
| 4 | 手势子系统 | 触摸 tap、共享输入罩、长按 pin、gestureCounter、outsidePanClaim 已接入 | 触摸按压重定向和复杂叠层待核验 |
| 5 | lazyMount / 常驻 | 已接 `keepsMountAfterShow`、`waitsForAnchor`、`onPlacedAfresh`、`onOpenPendingChange` | 等待首次锚定，关闭后可保留表面 |
| 6 | 焦点返回 | Layer 焦点陷阱和 Dialog 使用共享返回链及移除修复 | trigger、anchor、原焦点与落点回退按链尝试。更换 portal 宿主时保留逻辑打开，旧元素关闭事件不会触发焦点归还或再次发出 show；原生 source 使用实际触发器且限同文档，显示前在触发器或表面所属文档记录打开者。浏览器及跨文档行为待核验 |
| 7 | 滚动锁 | 共享样式锁、滚动条占位与单指平移拦截 | 内部滚动、缩放及手势所有权的浏览器行为待核验 |
| 8 | surface-scoped context | `LayerContentBoundary` 使用 `createLayerScopedContext` 注册默认值 | 浮层中的组件会复位已登记的祖先上下文 |
| 9 | 打开栈深度 | Layer 内容进入 `LayerDepthProvider`；共享关闭栈按文档、层深度及注册顺序路由 | 嵌套层与不同 document 组合待核验 |
| 10 | hover/focus 延迟 | 官方 v0.7.17 用 JS 计时器（`delay`/`hideDelay`），无 CSS `--hover-delay` 变量 | 与官方一致用 JS 计时器；`hideDelay=0` 的 100ms hover 桥接保留 |
| 11 | id 归一化 | SSR 关闭态层不渲染，`aria-describedby` 是悬空引用；L2 无法按文档顺序归一化 | `useLayerId()` 把 Vue `v-N` 映射成 React 同形 `_R_N_`，使悬空引用一致；id 不透明，无运行时影响 |

## 未覆盖 / 后续

- 原生 auto popover 由浏览器处理普通外部点击；共享按下/抬起关闭路径保留给非原生浏览器和定制判定，避免先关闭子层后浏览器继续关闭其父层。
- Toast 视口、模态出口与播报已接入，仍需核对叠层中的顺序与焦点。
- 等待锚点、重定位、原生退出和软键盘限高已有源码接线。需对照实体浏览器上的滚动、点击和关闭时序。
- Vue 层事件沿真实 DOM 冒泡。仍需核对内联表面与可点击祖先组合时的事件边界。
- parity:dom 对 Layer 永久 n/a：官方 `@astryxdesign/core/Layer` 导出的是 hook + provider，
  没有 React 组件；`Layer.fixtures.ts` 仅用于 SSR/单元测试。建议 harness 增加 n/a 映射表
  （脚本属 Lead 维护范围）。
