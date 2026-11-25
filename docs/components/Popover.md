# Popover

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Overlay / Popover · 官方源码 `Popover`（2908 行）

A click-triggered overlay anchored to a button or trigger element. Use it for secondary actions, inline confirmations, or supplementary information that does not warrant a full dialog. For hover previews use HoverCard, for brief helper text use Tooltip. Under a finger (a coarse primary pointer), it is presented like a native popover: it grows out of its trigger and shrinks back into it on the theme’s motion tokens; with reduced motion it cross-fades, opacity only, in 200 ms or less.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`popover`、`popup`、`dropdown`、`tooltip`、`overlay`、`flyout`、`callout`、`popper`、`anchor`、`floating`、`bubble`

## Vue 用法

# Popover — 点击触发的锚定弹层

- 官方来源：`src/Popover/Popover.tsx`（1163 行）+ `usePopover.tsx`（918 行，核心子集）+
  `popoverSurfaceFrame.ts` / `popoverSurfaceMotion.ts` / `PopoverTouch.ts` /
  `lazyPopoverBottomSheet.ts` / `popoverAnchor.ts`
- Vue 实现：`packages/core/src/components/Popover/`（`Popover.vue` + 内部
  `PopoverSurface.vue` + `popoverFocusStyles.ts`）

## API 映射

| 官方 | Vue |
| --- | --- |
| `children`（ReactNode 自动模式） | 默认插槽：必须含 `<button>` 或 `[role="button"]`，组件自动接线 |
| `children`（渲染函数模式） | `#trigger="triggerProps"` 作用域插槽 + `v-bind="triggerProps"` |
| `anchorRef` | `anchor` prop（提供且无插槽 = sibling 模式，必须指向 button/role=button） |
| `content`（ReactNode） | `content` prop 或 `content` 具名插槽 |
| `placement` / `alignment` | 同名 props（默认 below / start） |
| `isOpen` / `onOpenChange` | `isOpen` prop + `@open-change` / `@update:open`（受控/非受控） |
| `isEnabled` / `width` / `padding` / `label` | 同名 props（padding 默认 3，宽度默认按触发器并受视口约束） |
| `role` / `isModal` | 同名 props（默认 dialog / true；`role='none'` 时表面无 role/aria-modal） |
| `hasCloseButton` / `closeButtonLabel` / `hasAutoFocus` | 同名 props（隐藏兜底关闭按钮默认开启；`closeButtonLabel` 缺省 `t('@astryx.popover.close')`） |
| `hasLightDismiss` / `hasEscapeDismiss` | 同名 props（默认 true；都关掉即「只能显式关闭」） |
| `presentation` / `data-testid` | 同名 props（`data-testid` 落到表面） |
| `xstyle` / `className` / `style` | 落到弹层**表面**（与主题表面同一元素，官方同语义） |
| `usePopover` | **未导出**（TEMP-PENDING）：状态机在组件内，后续抽公开 composable |

`defineExpose`：`isOpen`、`show`、`hide`、`toggle`、`id`、`triggerEl`、`surface`。

## DOM 契约

- 自动模式：`<div class="astryx-popover__anchor" style="display:inline-flex">children</div>`
  + 层（关闭态 SSR 只有惰性 `<template>`；打开时 marker 处解析/portal 到安全宿主）。
- 表面：`<div class="astryx-popover" role="dialog" aria-modal="true" aria-label
  tabindex="-1">` + 内容 + `<div data-astryx-popover-fallback-close="">…</div>`。
  主题目标是表面（`themeProps('popover')`），不是 Layer 容器。
- 触发器 ARIA：`aria-haspopup="dialog"`、`aria-expanded`、`aria-controls`，
  卸载时恢复原值；`role="button"` 元素补 Enter/Space → 打开。

## 示例

```vue
<Popover content="Filters" label="Filters">
  <Button label="Filter" />
</Popover>

<!-- 渲染函数模式 -->
<Popover content="..." label="Custom">
  <template #trigger="{ref, onClick, 'aria-haspopup': hasPopup, 'aria-expanded': expanded, 'aria-controls': controls}">
    <MyTrigger :ref="ref" :aria-haspopup="hasPopup" :aria-expanded="expanded" :aria-controls="controls" @click="onClick" />
  </template>
</Popover>
```

## 已登记偏差

- **BottomSheet / adaptive presentation 尚未接线**：`BottomSheet` 与 `useAdaptivePresentation` **已移植**，
  Popover 仍接受 `presentation` 类型但一律按 anchored popover 呈现；`lazyPopoverBottomSheet`、PopoverTouch、
  sheet 兜底关闭未实现（TEMP-PENDING 接线）。
- **关闭态表面不常驻**：官方 useLayer 保持关闭表面挂载（保留内容状态）；Vue 版关闭即卸载。
- 兜底关闭按钮为原生 `<button>`（`Button` 组件**已移植**，本组件尚未改用，TEMP-PENDING 接线），视觉为最小实现。
- `isAnchorMissing` 的 unanchored 隐藏、滚动重定位（`onPlacedAfresh` / `writesEntranceSide`）、
  退出动效（`popoverSurfaceMotion`）、`popoverSurfaceFrame` 未移植。
- `aria-describedby`/id 归一化与 Tooltip 同策略（`useLayerId`）。

parity：CSS ✅ / DOM ✅（7 fixtures）。

## 一致性

# Popover 一致性报告

- 官方来源：`src/Popover/Popover.tsx`（1163 行）+ `usePopover.tsx`（918 行，核心子集）
- Vue 实现：`packages/core/src/components/Popover/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（打开/关闭/ARIA/焦点/兜底关闭已实现；sheet、退出动效、常驻表面为裁剪）
- 覆盖：fixtures 7 条（默认、方位、role=none、无 light dismiss、flush padding、受控关闭）

## parity:css

`keys 10 · ✅ 9 · ⚠️ 1 · ❌ 0 · 多余属性 0`

⚠️ `customWidth.width`：官方动态值，Vue 用 ADR-4 的
`var(--astryx-popover-width)` + 静态类承载。

## parity:dom

`fixtures 7 / ❌ 0`：关闭态 SSR 输出锚点包裹 + 惰性 `<template>`（与官方一致）。
打开态表面由单元测试覆盖（role/aria-modal/aria-label/tabindex/兜底关闭按钮）。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | presentation | BottomSheet / adaptive 未移植，一律 anchored popover | 移动端不会自动切到 BottomSheet；需要 sheet 的场景需等 BottomSheet 组件 |
| 2 | 关闭态表面 | 官方 useLayer 保持关闭表面挂载；Vue 关闭即卸载 | 弹层内表单/滚动位置在关闭后丢失（若需保留，等待 Layer lazyMount/常驻补齐） |
| 3 | 兜底关闭按钮 | Button 未移植，用原生 button 最小样式 | 视觉与官方 Button 不一致；键盘可达性（focus 时显示）保留 |
| 4 | 滚动重定位 | `onPlacedAfresh` / `writesEntranceSide` 未移植 | 滚动后层不重新校正落点（浏览器 anchor 定位仍负责常规跟随） |
| 5 | 退出动效 | `popoverSurfaceMotion` / `usePopoverSurfaceMotion` 未移植 | 关闭无过渡（立即隐藏/卸载） |
| 6 | `usePopover` | 未公开导出（G15 公开 API；组件 Popover 已移植） | 自定义表面场景暂时复用组件 |
| 7 | 触摸 presentation | `PopoverTouch` 未移植 | 触摸设备按桌面交互处理（tap 触发 + light dismiss 由 Layer 处理） |
| 8 | isAnchorMissing | 未实现 unanchored 隐藏 | 锚点解析失败时可能短暂在页面原点显示（仅异常网络/条件渲染场景） |
| 9 | i18n | 已接线：`closeButtonLabel ?? t('@astryx.popover.close')`（`Popover.generated` / `usePopover.generated` 英文回退） | 有 Provider 时关闭按钮名本地化；无 Provider 时仍为 `Close popover` |

## 未覆盖 / 后续

- BottomSheet / adaptive presentation、退出动效、关闭态常驻（lazyMount/keepsMountAfterShow）、
  usePopover 公开 composable、PopoverTouch。

## 锚点解析（w12-bugfix / G28 同类，2026-11-25）

- `#trigger` 作用域插槽的 `ref` 现在经共享 `Layer/resolveAnchor` 解析：README 示例
  `<MyTrigger :ref="ref">` 把 ref 绑到**组件**上时，Vue 给的是组件实例（不是 DOM 元素）；
  旧实现直接赋给 Layer 的 anchor 会让层退回无锚定定位。
- 修复：`renderTriggerEl` 的 ref 回调（`triggerSlotProps.ref` / `setRenderTrigger`）统一走
  `resolveAnchor`（元素 → `$el` → `defineExpose({el})`）。sibling 模式的外部 `anchor` 由
  `Layer.vue` 的同款防御解析。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。