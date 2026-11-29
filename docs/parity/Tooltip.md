# Tooltip 一致性报告

- 官方来源：`src/Tooltip/Tooltip.tsx`（407 行）+ `useTooltip.tsx`（1062 行，核心子集）
- Vue 实现：`packages/core/src/components/Tooltip/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（延迟、ARIA 和关闭栈已接入；触摸及按住时序待浏览器复核）
- 覆盖：fixtures 7 条（文本/元素触发器、四种方位、hover 指示、延迟）

## parity:css

`keys 5 · ✅ 5 · ⚠️ 0 · ❌ 0 · 多余属性 0`

焦点环（官方 `focusOutlineStyles.focusVisible`）不在 Tooltip.json 的
importedStyleModules 里，写进 SFC 会被 L3 判为多余属性；与官方运行时注入
`@position-try` 规则同理，改为 `tooltipFocusStyles.ts` 运行时注入 `document.head`。

## parity:dom

`fixtures 7 / ❌ 0`：
- 纯文本触发器输出 `<span tabindex=0 aria-describedby=_R_N_>` + 惰性 `<template>`；
- 元素触发器输出 `display:contents` 包裹 + 首子元素（describedby 在客户端写入，
  SSR 与官方一致不出现）；
- layer 的 `role="tooltip"` / `popover="manual"` / `astryx-tooltip` 稳定类在
  打开态由单元测试覆盖。

## 悬空 aria 引用与 id 归一化

官方 id = `useId()`（React `_R_N_`），Vue `useId()` = `v-N`。关闭态层只渲染 marker，
`aria-describedby` 指向不存在的 id，L2 的「按文档顺序归一化 id」不生效。Vue 版用
`useLayerId()` 把 `v-N` 映射成 `_R_N_`，使悬空引用归一化后一致；id 不透明，
不影响运行时与可访问性。

## 调用方接线：Button / IconButton / Banner（w9-button-tooltip）

官方 `useTooltip` 是 hook：调用方自己把 `aria-describedby={describedBy}` 写到触发器上，
再把 `renderTooltip()` 的返回值渲染成兄弟节点。本仓库的 sibling 模式与之同构：
`<Tooltip :id="tipId" :anchor="triggerEl" :content="…" />`（无默认插槽 → 只渲染层），
`aria-describedby` 由调用方在 SSR 就写入，id 由调用方的 `useLayerId()` 提供并透传为
Layer 的 `id`（`TooltipProps.id` → `Layer` 的 `id`，运行时同源，悬停后
`document.getElementById(describedBy)` 能找到 `role="tooltip"` 表面）。

| 调用方 | 形态 | 结果 |
| --- | --- | --- |
| `Button` / `IconButton` | `tooltip` prop：SSR 输出悬空 `aria-describedby` + 惰性 `<template>`，客户端 hover/focus 渲染真实表面 | ✅（`parity:dom Button` 37/37、`IconButton` 11/11） |
| `Banner` | 内置关闭/折叠 Button 的 tooltip（含 `isTooltipName` 相等分支） | ✅（`parity:dom Banner` 28/28） |
| `InfoTip` | 命令式 show/hide + `aria-expanded` | ✅（既有 4/4） |
| TextInput/NumberInput/TimeInput 的 ClearButton | `tooltip="Clear"` 传给 Button | ✅（均含 `clear-with-value` fixture） |
| FileInput 的 ClearButton | 同上（`tooltip="Clear"`） | ✅ 行为一致；不进 fixtures（`File` 不可 JSON 序列化），由单测覆盖 |

## 运行时

- `useTooltip` 提供组合 ref、独立的定位和交互 ref、定位名、描述 ID 及 `renderTooltip`。组件复用同一套状态机，支持响应式选项和 VNode 内容。
- 共享触摸判定负责轻点与外部释放。自动焦点门控区分触发器自身和复合触发器内部的焦点，采用实际文档的交互形态。受控关闭时，满足门控的焦点会报告打开意图。
- `show()` 建立持有状态。持有期间保留悬停表面，焦点离开、外部按压、Escape 或 `hide()` 结束持有。按压拖出释放会解除按压建立的持有。持有状态在可见时播报已渲染文本，文字变化会重新播报并去重。

触发器在禁用时解绑会关闭非受控提示。重新启用并挂接时，只有满足门控的已返回焦点才会重开。
启用状态下更换 ref 保留现有提示。组合和独立 ref 均可通过返回的清理函数解绑。
`onShow` 在 Layer 呈现时报告，`onHide` 在关闭时报告；受控的命令式请求仍通过回调交由调用方处理。

晚挂载 Tooltip 会读取一次 `TooltipPresentInterestContext`。首次 hover 使用正常延迟，焦点须仍在触发器内，tap 使用完成的点击及共享触摸规则。表头截断使用内部 `UndescribedTooltip`，保留独立的层 id，避免给表头追加重复描述。未执行本轮验收。

## 锚点解析（w12-bugfix / G28 同类，2026-11-25）

- 外部 `anchor`（sibling 模式）现在经共享 `Layer/resolveAnchor` 解析：模板 ref 指向组件时拿到
  的是组件实例，旧实现会把它当元素用于 wireTrigger（触发 `addEventListener` 失败）/ Layer
  anchor（被丢弃）。解析顺序：元素 → `$el` → `defineExpose({el})`。
- 文本 / 元素触发器（wrapper 首子元素）本来就从 DOM 读取，不涉及实例解析。

## props API 差异（审计残留说明）

- **`positionAnchor` prop 移除**：非官方公开 prop。官方需要「交互/定位分离锚点」的
  调用方（CheckboxInput 的 disabledMessage、ComplexSelector）本就走 `useTooltip`
  hook 的 `interactionRef` / `positionRef`，不走组件 prop——本地已同步改为同款
  `useTooltip` 接线；`<Tooltip>` 组件内部统一 `positionRef(trigger)`。
- **`anchor?: HTMLElement | null` 保留**：官方 `anchorRef` 的元素形态（Vue 消费方
  常持有元素而非 RefObject），与 `anchorRef` 并存、读取同一外部锚点入口，
  `anchor` 优先。
- **`id` 保留（Vue 适配）**：官方层 id 留在内部；Vue 版父组件（InfoTip /
  disabled·status Tooltip / UndescribedTooltip）需管理 `aria-describedby` 引用，
  故暴露层容器 id 覆盖，已在 prop 注释标明无官方同义 prop。
## keepsMounted 常驻层修正（2026-11-28，exact port）

官方 `useLayer.tsx:1368`：`lazyMount` 默认 **false**，`useTooltip` 不传该选项——
tooltip 层从挂载起就渲染进 DOM，关闭态由 Popover API 的 `display:none` 承担。
常驻是 aria 契约的一部分：触发器的 `aria-describedby` 在挂载时即指向层 id
（官方 `Tooltip.tsx` 的 layout effect 无条件写入），Chromium 只对解析到真实元素的
idref 暴露 describedby；层随关闭卸载时引用悬空，AX 树里整个属性消失。

Vue 版此前关闭即卸载层。现 `useTooltip.ts` 传 `keepsMounted: true`：关闭后元素
仍在 DOM（`display:none` / popover 关闭态），`aria-describedby` 全程可解析。
消费方测试同步改为「存在但隐藏」断言：jsdom 无 Popover API，可见性 ↔
`style.display !== 'none'`（有 API 的引擎 ↔ `:popover-open`），涉及
InfoTip / Button / Avatar / Slider / DateInput 共 12 例断言（2026-11-28 全绿：
五组件 + Tooltip 合计 275/275）。
