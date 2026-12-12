# Tooltip 一致性报告

- 官方来源为 `@astryxdesign/core@0.7.23` 的 `src/Tooltip/Tooltip.tsx`、`useTooltip.tsx` 和 `tooltipPresentInterest.ts`。
- Vue 实现：`packages/core/src/components/Tooltip/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（延迟、ARIA 和关闭栈已接入；触摸及按住时序待浏览器复核）
- 覆盖：fixtures 7 条（文本/元素触发器、四种方位、hover 指示、延迟）

## parity:css

`keys 5 · ✅ 5 · ⚠️ 0 · ❌ 0 · 多余属性 0`

焦点环（官方 `focusOutlineStyles.focusVisible`）不在 Tooltip.json 的
importedStyleModules 里，写进 SFC 会被 L3 判为多余属性；与官方运行时注入
`@position-try` 规则同理，改为 `tooltipFocusStyles.ts` 运行时注入 `document.head`。

## parity:dom

7 个 SSR 用例均通过。纯文本触发器的 `span` 带 `tabindex="0"` 和 `aria-describedby`。
元素触发器用 `display: contents` 包裹，挂载后给首个元素写入描述 ID。
外部锚点模式同样在挂载后接线，卸载时恢复原有引用。

## 0.7.23 的描述节点与浮层

1. 首次显示前，普通文本提示在触发器后渲染带 `hidden` 和 `data-astryx-tooltip-description` 的 `span`，
   以及 Layer 的 `<template>`。触发器通过 `aria-describedby` 引用隐藏文本。
   若内容包含组件，为避免无效 HTML 影响水合，描述节点在 SSR 时留空，客户端挂载后填入内容。
2. 首次显示时，隐藏副本被移除。`role="tooltip"` 浮层的首个内容元素接替同一个描述 ID。
   默认描述 ID 为浮层 ID 加 `-description`。`aria-controls` 需要控制浮层时使用外层 ID。
3. 关闭后，`keepsMountAfterShow` 保留浮层及内容。浏览器通过 Popover API 或 `display` 控制可见性。
   每个阶段都只有一个节点拥有该描述 ID。

对于元素或外部锚点，普通文本与触发器的 `aria-label` 或可见文本相同时不追加描述。
有 `aria-labelledby` 时保留提示描述。已有描述 ID 按原顺序去重，新 ID 排在末尾。
表头和文本截断提示只展示已可读取的内容，不追加描述。

## 调用方接线

使用 `useTooltip` 的组件将 `describedBy` 写给触发器，并把 `renderTooltip()` 的结果作为兄弟节点。
下表保留各组件此前的验收记录。

| 调用方 | 形态 | 结果 |
| --- | --- | --- |
| `Button` / `IconButton` | 提示补充名称时引用隐藏描述，首次显示后引用浮层内容。同名时不追加描述。 | ✅（`parity:dom Button` 37/37、`IconButton` 11/11） |
| `Banner` | 内置关闭/折叠 Button 的 tooltip（含 `isTooltipName` 相等分支） | ✅（`parity:dom Banner` 28/28） |
| `InfoTip` | 命令式 show/hide + `aria-expanded` | ✅（既有 4/4） |
| TextInput/NumberInput/TimeInput 的 ClearButton | `InputClearButton` 在可访问名称已包含本地化清除提示时省略额外描述 | ✅（均含 `clear-with-value` fixture） |
| FileInput 的 ClearButton | 同上（`tooltip="Clear"`） | ✅ 行为一致；不进 fixtures（`File` 不可 JSON 序列化），由单测覆盖 |

## 运行时

- `useTooltip` 提供组合 ref、独立的定位和交互 ref、定位名、描述 ID 及 `renderTooltip`。组件复用同一套状态机，支持响应式选项和 VNode 内容。
- 共享触摸判定负责轻点与外部释放。自动焦点门控区分触发器自身和复合触发器内部的焦点，采用实际文档的交互形态。受控关闭时，满足门控的焦点会报告打开意图。
- `show()` 建立持有状态。持有期间保留悬停表面，焦点离开、外部按压、Escape 或 `hide()` 结束持有。按压拖出释放会解除按压建立的持有。持有状态在可见时播报已渲染文本，文字变化会重新播报并去重。

触发器在禁用时解绑会关闭非受控提示。重新启用并挂接时，只有满足门控的已返回焦点才会重开。
启用状态下更换 ref 保留现有提示。组合和独立 ref 均可通过返回的清理函数解绑。
`onShow` 在 Layer 呈现时报告，`onHide` 在关闭时报告；受控的命令式请求仍通过回调交由调用方处理。

晚挂载的 Tooltip 读取一次 `TooltipPresentInterestContext`。首次 hover 使用正常延迟，焦点须仍在触发器内，tap 使用完成的点击及共享触摸规则。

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
- Vue 的 `id` prop 允许父组件指定描述节点 ID。浮层容器仍使用独立 ID。
  `CheckboxInput` 的禁用原因和 `Slider` 的数值提示均由父组件管理描述关联。

## 验证范围

`Tooltip.test.ts` 覆盖 SSR、描述 ID 交接、同名去重、调用方已有引用和隐藏后的目标。
`scripts/parity/popover-scenarios.mjs` 中的 `tooltip.stable-description` 与
`tooltip.hover-and-focus-intent` 在 Chromium、Firefox、WebKit 桌面及 Chromium、
WebKit 移动端模拟环境均通过。移动端模拟场景不代表真机触摸或读屏器验证。

历史记录保留 2026-11-28 的五组件与 Tooltip 联合测试结果 275/275，其中 12 例涉及当时的浮层挂载策略。
0.7.23 采用上面的首次显示时挂载规则。
