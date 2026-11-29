# Layer 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Layer/`（`useLayer.tsx` 2853 行 +
  useLayerDismissal / layerStack / layerAnimations / layerViewportInset / layerSlideRules /
  layerEntranceSide / layerHost / anchorName / LayerContext / LayerProvider 等 30+ 文件）
- Vue 实现：`packages/core/src/components/Layer/`
- 结论：样式通过，4 项动态 offset 说明见下。DOM **n/a**（官方只提供 hook 和 provider）。
  fixed 模式渲染时机与无 Popover API 回退已按官方修复（见下）。
- 覆盖：fixtures 7 条（context/fixed、四种 placement、role、light dismiss）；`Layer.test.ts` 14 例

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

## fixed 渲染与 Popover 可见性回退

### 差异矩阵

| 行为点 | 官方 0.7.17 | 修复前 Vue | 修复后 Vue |
| --- | --- | --- | --- |
| fixed 容器何时渲染 | `renderFixed` 被调用就无条件返回 popover 容器（`useLayer.tsx` 2758-2803）；`isOpen` 只控制 Popover 可见性，不参与元素是否存在 | `shouldRender = isOpen \|\| retainsElement`；关闭态不渲染，`keepsMounted` 对 fixed 也无效 | `Layer.vue` 264-270：fixed 模式 `shouldRender = true`。不想让容器常驻时，调用方按官方同一方式条件调用 render，即条件渲染 `<Layer>` 本身 |
| fixed 关闭态 SSR | 官方 hook 的 SSR 探针输出 fixed 容器和 children；没有内联 `display:none`（关闭态由 Popover 语义承担） | 关闭态 SSR 没有容器，也没有 children | SSR 输出容器和 children，同样不写 `display:none`（`Layer.test.ts` 131-137） |
| 可见性归属 | 支持 Popover API 的浏览器：原生 `[popover]` / top layer；不支持的浏览器：`showPopoverElement` 写 `display:block`（`useLayer.tsx` 1525-1569），hide 写 `display:none`（2056-2067） | 根元素另有 `v-show`。Vue 在挂载时捕获原始 display，打开时 directive 的 post 更新又把它恢复为空字符串，清掉 fallback 刚写入的 `block`；曾复现为 `expected '' to be 'block'` | `Layer.vue` 根模板不再使用 `v-show`；可见性只由 `useLayer.ts` 的原生 Popover 调用或 display fallback 拥有 |
| 无 API 环境的初始关闭态 | 官方只在 show/hide 两处写 fallback，未显式初始化；官方 fixed 依赖 Popover 的关闭语义 | 旧实现通常直接卸载关闭层，问题被掩盖 | fixed 常驻后必须补上等价语义：层首次以关闭态绑定时写 `display:none`（`useLayer.ts` 628-633）。这是 Popover 关闭态语义在无 API 引擎中的投影，不是额外视觉行为；支持 Popover 的浏览器路径不变 |
| context 模式 | SSR/初始关闭态只保留惰性 marker；打开时渲染 popover | 已一致 | 不变 |

### 实现点

- `Layer.vue` 5-13：根元素没有 `v-show`。Vue 的 `v-show` 会在 `beforeMount` 捕获
  原始 display，并在 truthy 更新时恢复该捕获值；它和命令式 fallback 同时写同一个
  内联属性，无法作为官方 Popover 语义的替代。
- `Layer.vue` 259-270：fixed 模式渲染等同于「调用 `renderFixed`」，恒为 true；
  context 模式仍使用 `mounted && (isOpen || retainsElement || keepsMounted ||
  (keepsMountAfterShow && hasPresented))`。
- `useLayer.ts` 206-233：无 Popover API 时 show/hide 分别写
  `display:block` / `display:none`；有 API 时仍调用 `showPopover` / `hidePopover`。
- `useLayer.ts` 574-637：post watcher 仍是唯一的显示/隐藏落点。关闭态新绑定层在无 API
  环境补写 `none`，打开时写 `block`，再关闭写回 `none`。

### 验证证据

- 单元回归：`Layer.test.ts` 165-213。
  - keeps-mounted context 层：关闭挂载 `display:none` → 打开 `block` → 关闭 `none` →
    再打开仍为 `block`。
  - fixed keeps-mounted 层：同一 DOM 节点常驻，关闭/打开只切换 `none/block`。
  - fixed 关闭态 SSR：输出 `astryx-layer__mode-fixed`、children，且无内联
    `display:none`。
- 定向验收：`Layer.test.ts` 14/14；core `vue-tsc` 0 error；`parity:css Layer`
  33 keys / 0 ❌ / 4 ⚠️；`parity:dom Layer` 按既有结论 n/a。
- 相邻回归：Popover、Tooltip、HoverCard 合计 26/26；`packages/charts/src/Chart.test.ts`
  17/17。
- 真实 Chromium 临时探针（Playwright + vite，harness 在 `/tmp/syntrofic-layer-probe`，
  未提交、未改 `scripts/`）：

  | 环境 | 初始关闭 | 打开 | 再次关闭 |
  | --- | --- | --- | --- |
  | 原生 Popover API | inline display `''`、computed `none`、`:popover-open` false、无盒 | `:popover-open` true、computed `block`、有盒 | `:popover-open` false、computed `none`、无盒 |
  | 删除 `showPopover/hidePopover` 后的 fallback | inline/computed `none` | inline/computed `block` | inline/computed `none` |

  context Popover 与 fixed Layer 在两种路径下结果一致。探针同时确认：原生关闭态的
  内联 display 本应为空，SSR 不写 `display:none` 是正确的；无 API fallback 才需要
  命令式 `none`。

### 对现有消费方的影响

- `packages/charts/src/ChartTooltip.vue` 104-108 已使用 fixed + `keeps-mounted`，并期望
  `role="tooltip"` 卡片常驻 DOM、隐藏在关闭 layer 内。修复后该契约真正成立；由于 fixed
  模式现在总是渲染，`keeps-mounted` 对它是兼容的冗余 no-op。卡片内容仍由
  `hasContent` 条件控制，关闭态不会泄漏文本。
- `packages/lab/src/Chart/ChartTooltip.vue` 127-133 和
  `packages/lab/src/Radial/RadialTooltip.vue` 118-132 已是「portal 存在即调用 fixed
  Layer」的官方式写法。修复后它们也会保留一个隐藏的空 fixed 容器；内部卡片仍由
  `content != null` / `hover` 条件控制，无视觉或辅助技术暴露变化。若未来确实要求关闭态
  连空容器都不存在，官方语义对应的做法是条件渲染 `<Layer>` 本身，而不是恢复 Layer 内部
  的 open-gated render。两者均为消费方代码，本次未越权修改。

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
- fixed/Popover 可见性的基础矩阵已在 Chromium 用「原生 API / 删除 API 的模拟 fallback」
  验证；jsdom 不实现 top layer。真实 Safari <17 / Firefox <125、auto light-dismiss 的
  顶层叠放、嵌套父子层、`source` 焦点顺序、`beforetoggle` 重放、退出动画与
  `transition-behavior: allow-discrete` 仍需浏览器故事或手动 QA。
- fixed 关闭态 SSR 现在按官方输出容器。SSR HTML → 客户端 hydration → 移入异步
  Teleport 宿主的完整路径仍需浏览器故事覆盖；本轮只验证 SSR 字符串与客户端渲染结果。
- 浏览器探针的一次中间运行曾出现 context Popover 第二次点击后仍 `:popover-open`；
  后续干净复跑未复现，且 Popover 的「第二次点击关闭」单元测试通过。暂记录为
  browser-only 观察项；若可复现，应先核对点击是否落在 light-dismiss/触发器边界，
  再决定是否超出 Layer 范围。
- parity:dom 对 Layer 永久 n/a：官方 `@astryxdesign/core/Layer` 导出的是 hook + provider，
  没有 React 组件；`Layer.fixtures.ts` 仅用于 SSR/单元测试。建议 harness 增加 n/a 映射表
  （脚本属 Lead 维护范围）。

## hasEntranceAnimation prop（2026 浮层所有权对齐）

新增 `hasEntranceAnimation`（默认 true）：false 时层容器加
`astryx-layer__no-entrance` 类，抑制 Vue 版内置的 placement 入场动画。
背景：Vue 版早期把入场动画烘进 Layer 容器是折叠实现的便捷行为；官方 useLayer
从不自带动画（`layerAnimations` 是消费方 opt-in，落在填充层的元素上）。
usePopover 系浮层（Selector/Public Popover/各 nav 浮层）迁回官方双层结构时传 false。
Tooltip/HoverCard/DropdownMenu 等范围外消费方维持默认 true，行为不变。

## 对齐轴几何与 held 放置核验（2026 第二轮）

对照官方编译产物 `dist/astryx.css` 与 `useLayer.tsx` 逐条核验后修复三处真实偏差，
`parity-css.config.json` 的 4 条 held n/a 登记全部失效（子系统其实已移植），文件已删除。

### 修复的偏差

| # | 位置 | 偏差 | 影响 |
| --- | --- | --- | --- |
| 1 | `Layer.vue` align*/center* 规则 | firstThatWorks 回退对顺序颠倒：先完整值后回退值，官方编译产物恒为**先回退值、后完整值**（实测 `.xjlsgp1` 等：同一类内两条同名声明，env() 版在后） | 修复前所有支持 env() 的现代浏览器落到无 safe-area 的回退值，对齐轴 gutter 在刘海屏/安全区内失效 |
| 2 | `Layer.vue` held 规则 | heldInline*/heldBlock* 选择器越界：inline 的 held 落在了 start/end 放置上 | 官方按对齐轴选 key（above/below→heldInline*、start/end→heldBlock*）；修复前 start/end 放置的对齐层在锚点离屏时 inline 放置轴被 `anchor(inside)` 覆盖，层横向偏移一个锚点宽度（子菜单几何） |
| 3 | `Layer.vue` 几何规则 | positioning-custom 的层仍携带 placement/align 类，静态 CSS 把 side/align/center/viewportFit 几何全部漏进 custom 定位 | 官方 `viewportStyles`/`offsetStyle` 对 custom 为 null（零派生几何）；修复前三条几何规则加 viewportFit 全部加了 `:not(.astryx-layer__positioning-custom)`。PopoverSurface 既有的 inline `auto` 中和写法变成无害冗余，未改动 |

### Chromium 端到端探针（`/tmp/layer-geometry-probe.mjs`，未提交、未改 scripts/）

真实 Chromium + vite 挂载真 `Layer.vue`：锚点坐标受控，测量层盒与锚点盒。
19/19 通过：below+start 精确贴合、gutter=16px 约束、flip-block 翻转与保持、
离屏后 `.astryx-layer__held` 类与 `unsafe self-start` 内联出现、held 对齐轴跟随锚点
脱离 gutter（left 16→2）、放置轴跟随离屏（top=-260）、回视口后恢复、custom 定位
inset 保持 UA 默认 0 且无 margin/max-size 泄漏、center 居中、end+start 子菜单几何、
held 下 end 放置 inline 轴不被覆盖（left 仍 = anchor.right）而 block 轴跟随离屏。

### 其他核验结论

- `side*`/`placement*`/`far*` 的 margin 边距与 inset 数学逐条与官方一致（编译后块轴
  属性 StyleX 落为物理 `top/bottom/margin-top/margin-bottom`，inline 轴保持逻辑属性；
  本实现同形，非偏差）。
- 动态 offset 经 `--_astryx-layer-clearance` 间接（ADR-4 批准模式），与 slide 规则
  读取的变量同值；parity:css 的 4 条 ⚠️ 即此，属已批准偏差。
- `layerViewportBlockFit` 是 Vue 侧独有机制（官方 0.7.17 无对应物）：层高达视口上限时
  替换 position-try-fallbacks 为钉住视口的 single try。官方依赖浏览器 overflow shift。
  已有文档记录（见上文 Chrome 视口上限段），属已登记 deliberate deviation，未改动。
- 官方注释「slide fallback 在锚点离屏时被撤回」在 0.7.17 实现中并无对应代码
  （`positionTryFallbacks` 不依赖 isAnchorInView）；撤回效果由 held inset + unsafe
  对齐组合达成。本实现与**实现**一致。

### 施工教训：CSS 注释内的 `*/` 终止符（本轮最关键的一次调试）

修复 positioning-custom 泄漏时，施工注释里写了「`placement*/far*` 的 margin」——
`far*` 后的 `*/` 提前终止了整块 CSS 注释，导致注释后的 placement-above/below/start/end
四个规则块被 CSS 解析器整体吞掉（它们变成了「注释外孤儿文本」的一部分，不再产生规则）。
症状：探针中 below 放置的几何完全消失、`cssRules` 里找不到 placement 规则。
隔离方法：最小独立 CSS 复现（同样注释同样吞规则）→ 逐行二分注释文本定位。
教训写进施工约定：**在 Vue SFC `<style>` 的块注释里引用带通配符的 key 名时，
`xxx*` 后面严禁紧跟 `/` 或相邻 `*` 形成 `*/`**；本轮已把该注释改写为不含星号邻接的措辞。
这不是上游偏差，是自伤 bug；记录在案防止重演。

### 回归证据汇总（本轮收尾）

- `vitest run packages/core/src/components/Layer`：14/14 ✅。
- `parity:css Layer`：keys 33 · ✅ 29 · ⚠️ 4 · ❌ 0（4 条 ⚠️ 为 ADR-4 批准的
  `--_astryx-layer-clearance` 动态间接）；4 条 held n/a 登记失效后 config 已删除。
- `parity:css Popover/Tooltip/DropdownMenu/Selector`：无 ❌（仅既有 ⚠️）。
- popover 家族 vitest：114/114（9 文件）+ 87/87（11 文件）✅。
- 浏览器验收（Chromium desktop，`scripts/parity/browser-acceptance.mjs`）：
  selector.open-filter-select-close、selector.keyboard-navigation-typeahead、
  multi-selector.multi-select-and-deselect、multi-selector.clearable-reset、
  dropdown-menu.submenu-open-close、tooltip.hover-and-focus-intent、
  typeahead.popup-filter-commit、typeahead.keyboard-commit **8/8 PASS**——
  几何/held/custom 修复对全部浮层消费方无回归。
- typecheck（packages/core）：Layer 相关 0 错误。
