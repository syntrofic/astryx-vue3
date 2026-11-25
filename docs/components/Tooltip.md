# Tooltip

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Overlay / Tooltip · 官方源码 `Tooltip`（1535 行）

A short text hint that appears on hover or focus, anchored to a trigger element. Use it to describe icon-only buttons, show the full text of truncated labels, or provide supplementary context without cluttering the UI.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`tooltip`、`hint`、`infotip`、`title`、`hover`、`flyout`、`balloon`、`helpertext`

## Vue 用法

# Tooltip — hover/focus 提示

- 官方来源：`src/Tooltip/Tooltip.tsx`（407 行）+ `useTooltip.tsx`（1062 行，
  核心子集）+ `tooltipPresentInterest.ts`
- Vue 实现：`packages/core/src/components/Tooltip/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `children` | 默认插槽（纯文本 → `<span tabindex=0>`；元素 → `display:contents` 包裹） |
| `anchorRef` | `anchor` prop（提供且无默认插槽 = sibling 模式） |
| `content`（ReactNode） | `content` prop 或 `content` 具名插槽 |
| `placement` / `alignment` / `delay` / `hideDelay` | 同名 props（默认 above / center / 200 / 0） |
| `focusTrigger` / `touchTrigger` / `isEnabled` | 同名 props |
| `isOpen` / `isDefaultOpen` | 同名 props（`isOpen` 为受控；默认 undefined 才非受控） |
| `hasHoverIndication` | 同名 prop（`'auto'` 仅纯文本触发器显示虚线指示） |
| `onOpenChange` | `@open-change`（同时提供 `@update:open` 便于 `v-model:open`） |
| `useTooltip` | 同名 composable（`isOpen`、`show`、`hide`、`toggle`、`scheduleShow/Hide`、`cancelHide`），`ref` / `renderTooltip` 由 Vue 组件渲染承担 |

`defineExpose`：`isOpen`、`show`、`hide`、`toggle`、`describedBy`、`id`、`el`。

延迟：官方用 JS 计时器（`delay` / `hideDelay`），v0.7.17 没有 CSS `--hover-delay`
变量；Vue 同语义，`hideDelay=0` 时保留 100ms hover 桥接（WCAG 1.4.13）。

## 接线指引：替换 Text/Link 的最小等价 Tooltip

`Text/TruncationTooltip.vue` 与 `Link/LinkTooltip.vue` 是 Tooltip 落地前的
「最小等价物」。替换方式（sibling 模式）：

```vue
<!-- 旧：<TruncationTooltip :anchor="rootEl" :content="full" :placement="p" /> -->
<Tooltip
  :anchor="rootEl"
  :content="fullText"
  :placement="placement"
  hide-delay="0"
/>
```

- `anchor` = 旧 `anchor`；`content` = 旧 `content`；
  `placement` = 旧 `placement`（`LayerPlacement`）。
- `interest`（首次 hover/点按/聚焦才挂载）语义由 Tooltip 的 `delay` + 挂载策略
  取代；如需「按需懒挂载」，在外层用 `v-if="interest.isWanted"` 控制 Tooltip 即可。
- Tooltip 会自行写 `aria-describedby`（sibling 模式写到锚点，卸载时恢复原值），
  `TruncationTooltip` 里手写的 describedby/role tooltip/定位代码应整体删除。

## 已登记偏差

- 触摸 tap 判定（`useTouchTriggerInternal`）简化为 pointerdown 的 tap/toggle。
- 按住 pin（hold）与 `useAnnounceRenderedText` 播报未移植。
- 焦点门控 `createTriggerFocusGate` 的 auto 细节简化；`:focus-visible` 不可用的
  测试环境按「可见」处理。
- 按压后释放（press-release hold）语义简化。
- `tooltipPresentInterest`（Lab 懒挂载）未移植。
- 焦点环来自共享 `focusOutlineStyles.focusVisible`，为满足 L3 以运行时样式表注入
  （见 `tooltipFocusStyles.ts`）。

parity：CSS ✅ / DOM ✅（7 fixtures）。

## 一致性

# Tooltip 一致性报告

- 官方来源：`src/Tooltip/Tooltip.tsx`（407 行）+ `useTooltip.tsx`（1062 行，核心子集）
- Vue 实现：`packages/core/src/components/Tooltip/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（延迟、ARIA、关闭栈已对齐；触摸/按住为简化实现）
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

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | 触摸 tap | `useTouchTriggerInternal` 未移植；用 pointerdown 的 tap/toggle 简化 | 触摸设备按住/滑动手势的细节（hold、外部 pan 关闭、双击）缺失 |
| 2 | 按住 pin / 播报 | `isHeldRef` + `useAnnounceRenderedText` 未移植 | `show()` 的「钉住直到 hide/Escape/外部」语义简化：show 后 hover 消失仍会按 hideDelay 关闭 |
| 3 | 焦点门控 | `createTriggerFocusGate` / `isFocusOnTrigger` 的 auto 语义简化 | 复合控件内的焦点触发边界可能更宽 |
| 4 | 按压释放 | `trackTriggerPress` / hold-from-press 未移植 | 按下触发后指针移出再松开的行为简化 |
| 5 | 延迟机制 | 官方 v0.7.17 用 JS 计时器（无 CSS `--hover-delay`） | 与官方一致；本报告澄清任务书里的 CSS 变量说法在该版本不适用 |
| 6 | Lab 懒挂载 | `TooltipPresentInterestContext`/moduleLoader 未移植（G15）。Text 截断 tooltip 已直接组合 Tooltip 并以 `is-default-open` 完成首次交互交接（无阻塞）；按需加载属性能项 | — |

## 未覆盖 / 后续

- 触摸手势、按住 pin、播报、焦点门控、press-release（调用方 Button/Banner 的 tooltip 浮层
  交互同样继承这些裁剪，SSR/ARIA 连线不受影响）。
- `UndescribedTooltip`（内部截断提示）未导出；待 Text/Link 替换时按需补充。

## 锚点解析（w12-bugfix / G28 同类，2026-11-25）

- 外部 `anchor`（sibling 模式）现在经共享 `Layer/resolveAnchor` 解析：模板 ref 指向组件时拿到
  的是组件实例，旧实现会把它当元素用于 wireTrigger（触发 `addEventListener` 失败）/ Layer
  anchor（被丢弃）。解析顺序：元素 → `$el` → `defineExpose({el})`。
- 文本 / 元素触发器（wrapper 首子元素）本来就从 DOM 读取，不涉及实例解析。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。