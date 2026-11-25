# Hover Card

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Overlay / HoverCard · 官方源码 `HoverCard`（1428 行）

HoverCard shows additional information when the user hovers or focuses a trigger element. Use it for profile cards, link summaries, or inline definitions where the user needs more context without navigating away.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`hovercard`、`hover card`、`popover`、`tooltip`、`preview card`、`flyout`、`overlay`、`hover popup`

## Vue 用法

# HoverCard — hover/focus 可交互浮层

- 官方来源：`src/HoverCard/HoverCard.tsx`（423 行）+ `useHoverCard.tsx`（769 行，
  核心子集）+ `popupTrigger.ts` / `mergeIds.ts`
- Vue 实现：`packages/core/src/components/HoverCard/`
- 一致性报告：[docs/parity/HoverCard.md](../../../../../docs/parity/HoverCard.md)

## API 映射

### 组件

| 官方 | Vue |
| --- | --- |
| `children` | 默认插槽（纯文本 → `<span tabindex=0>`；元素 → `display:contents` 的 `<span>` 包裹） |
| `content`（ReactNode） | `content` prop 或 `content` 具名插槽 |
| `placement` / `alignment` / `delay` / `hideDelay` | 同名 props（默认 above / center / 300 / 200） |
| `focusTrigger` / `touchTrigger` / `isEnabled` | 同名 props |
| `label` | 同名 prop：提供时弹层 `role="dialog"` + `aria-label`；省略时 `role="group"` |
| `isOpen` / `isDefaultOpen` | 同名 props（`isOpen` 受控） |
| `onOpenChange` | `@open-change`（另提供 `@update:open`） |
| `xstyle` / `className` / `style` | 落到弹层**容器**（与主题表面同一元素，官方同语义） |

`defineExpose`：`isOpen`、`show`、`hide`、`id`。

### `useHoverCard()`（低层挂载 API）

非组件包装场景（把卡片挂到**既有元素**上而不改它的 DOM，如 Timestamp 的 `<time>`）：

```ts
import {useHoverCard} from '@syntrofic/core/HoverCard';

const hoverCard = useHoverCard({placement: 'above', label: 'Details'});
// 模板：<time :ref="hoverCard.ref" ...>…</time>
//       <component :is="hoverCard.renderHoverCard(<your content>)" />
```

| 官方 `HoverCardReturn` | Vue | 说明 |
| --- | --- | --- |
| `ref` | `ref` | `positionRef` + `interactionRef` |
| `positionRef` | 同名 | 定位锚点：层显示期间由 Layer 在元素上写 `anchor-name`（关闭后移除） |
| `interactionRef` | 同名 | 交互元素：hover / focus / touch 监听 |
| `anchorId` / `id` / `describedBy` | 同名 | `anchorId = --astryx-layer-<id>`；`describedBy` 是 `id` 的兼容别名 |
| `isOpen` | `ComputedRef<boolean>` | 供 `aria-controls`/`aria-expanded` 连线 |
| `show` / `hide` | 同名 | 命令式（`show` 绕过 hover 延迟） |
| `renderHoverCard(children, props?)` | 同参数，返回 **VNode** | `children` 可为内容或 `() => 内容`；`props` 覆盖 `placement`/`alignment`/`className`/`xstyle`/`style` |

选项全部接受 `MaybeRefOrGetter`（Vue props 本就响应式：传 `() => props.placement` 即可）。
`renderHoverCard` 的 VNode 在消费者渲染期间创建/更新，因此 `isOpen`、锚点、placement 变化会随消费者的重渲染同步；在模板中用 `<component :is="…"/>` 渲染即可。

状态机（延迟、悬停桥接、受控语义）与 `HoverCard` 组件共用同一份实现；`useHoverCard` 的消费者自动获得 `.astryx-hover-card` 表面样式（`hoverCard.css` side-effect import），无需加载 `HoverCard.vue`。

## ARIA 规则（与官方一致）

- 未具名：弹层 `role="group"`，触发器 `aria-describedby` = 弹层 id。
- 具名：弹层 `role="dialog" aria-label=label`；触发器按角色能力补
  `aria-haspopup="dialog"` / `aria-expanded`，打开时用 `aria-controls` 指向卡片
  （role-less span 不支持 popup 属性，只在该卡片打开时给 `aria-controls`），
  卸载/替换触发器时恢复原值。

## 示例

```vue
<HoverCard content="..." label="User profile">
  <Button label="Ada Lovelace" />
</HoverCard>
```

## 已登记偏差

- Escape 后把焦点还给触发器的 restore 逻辑未移植。
- 触摸 tap 判定（`useTouchTriggerInternal`）为简化实现。
- `focusTrigger` 的 `'auto'` 与 `'always'` 等价（未移植「焦点到达时探测触发器是否可聚焦」的门控）。
- `renderHoverCard` 返回 VNode（官方返回 ReactNode）：Vue 没有「返回元素即挂载」的对应原语。
- 根 barrel（`packages/core/src/index.ts`，Lead 维护）尚未重新导出 `useHoverCard`；子路径 `@syntrofic/core/HoverCard` 已导出。

parity：CSS ✅ / DOM ✅（6 fixtures）。

## 一致性

# HoverCard 一致性报告

- 官方来源：`src/HoverCard/HoverCard.tsx`（423 行）+ `useHoverCard.tsx`（769 行，核心子集）+ `popupTrigger.ts` / `mergeIds.ts`
- Vue 实现：`packages/core/src/components/HoverCard/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（hover 桥接、ARIA、关闭栈已对齐；Escape 焦点恢复与触摸细节为已登记裁剪）
- 覆盖：fixtures 6 条（具名/未具名、元素触发器、方位、hover 指示）；单测 11 例（组件 7：文本/具名/元素触发器、hover 保持、元素触发器 ARIA 连线；`useHoverCard` 低层 API 4）

## parity:css

`keys 5 · ✅ 5 · ⚠️ 0 · ❌ 0 · 多余属性 0`

## parity:dom

`fixtures 6 / ❌ 0`：文本触发器 `<span tabindex=0>` + 惰性 `<template>`；
元素触发器为 **`<span style="display:contents">`**（官方 wrapper 是 span，不是 div）；
具名卡片关闭态不输出 popup 属性（id 目标不存在，与官方一致）。

## 本轮新增：`useHoverCard()` 低层挂载 API

官方 `src/HoverCard/index.ts` 导出 `useHoverCard`，用于把卡片挂到既有元素上而不
改变其 DOM（Timestamp 的 `<time>` 即此类消费者）。Vue 版此前把状态机内联在
`HoverCard.vue` 里且未导出（TEMP-PENDING），本轮已收口：

- 状态机抽到 `useHoverCard.ts`，`HoverCard.vue` 与本 composable 共用同一份实现
  （组件 5 个既有用例 + 4 个新用例回归通过）；
- 公开面：`ref` / `positionRef` / `interactionRef` / `anchorId` / `id` /
  `describedBy` / `isOpen` / `show` / `hide` / `renderHoverCard`（官方
  `HoverCardReturn` 全覆盖）；
- `renderHoverCard` 返回 VNode（官方返回 ReactNode），在消费者模板里用
  `<component :is="…"/>` 渲染；
- 选项接受 `MaybeRefOrGetter`，与 Vue props 的响应式形态一致；
- 表面/内容样式抽到 `hoverCard.css`，`useHoverCard` 的消费者无需加载
  `HoverCard.vue` 也能得到 `.astryx-hover-card` 主题表面；
- `index.ts` 同步导出 `useHoverCard` 与 `HoverCardOptions` / `HoverCardReturn` /
  `HoverCardRenderProps`。根 barrel 由 Lead 维护，尚未重新导出（子路径
  `@syntrofic/core/HoverCard` 已可用）。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | Escape 焦点恢复 | 官方 Escape 后若焦点在卡片内则 `trigger.focus()` + 防重开标记；Vue 版未移植 | Escape 关闭后焦点可能落在 body；键盘用户需重新 Tab |
| 2 | 触摸 tap | `useTouchTriggerInternal` 未移植，用 pointerdown tap/toggle 简化 | 触摸手势细节缺失（hold / 外部 pan / 双击防抖） |
| 3 | 指针泄漏判定 | 官方 `isHoveringContentRef` + pointer 类型跟踪；Vue 版用 relatedTarget + `getElementById` | 卡片被 portal 到别的文档（iframe/PiP）时内容悬停判定不成立（低频） |
| 4 | 焦点门控 | 官方 `focusTrigger: 'auto'` 在焦点到达时探测触发器是否可聚焦；Vue 版 `'auto'` 与 `'always'` 等价 | 仅影响复合控件内部的焦点语义（Timestamp 用 `'always'`，不受影响） |
| 5 | `renderHoverCard` 返回类型 | Vue 无「返回元素即挂载」原语，返回 VNode | 消费者需用 `<component :is>`（README 有示例） |
| 6 | 触发器替换监听 | 官方 `sharedMutationObserver`；Vue 用 `MutationObserver({childList:true})` | 等价（仅观察首子元素替换） |

## 未覆盖 / 后续

- 触摸手势、Escape 焦点恢复。
- 根 barrel（Lead 维护）对外暴露 `useHoverCard` + 三个新类型。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。