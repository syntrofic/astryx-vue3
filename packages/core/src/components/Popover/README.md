# Popover — 点击触发的锚定弹层

- 官方来源：`src/Popover/Popover.tsx`（1163 行）+ `usePopover.tsx`（918 行，核心子集）+
  `popoverSurfaceFrame.ts` / `popoverSurfaceMotion.ts` / `PopoverTouch.ts` /
  `lazyPopoverBottomSheet.ts` / `popoverAnchor.ts`
- Vue 实现：`packages/core/src/components/Popover/`（`Popover.vue` + 内部
  `PopoverSurface.vue` + `PopoverSurfaceBox.vue`）

## API 映射

| 官方 | Vue |
| --- | --- |
| `children`（ReactNode 自动模式） | 默认插槽：必须含 `<button>` 或 `[role="button"]`，组件自动接线 |
| `children`（渲染函数模式） | `#trigger="triggerProps"` 作用域插槽 + `v-bind="triggerProps"` |
| `anchorRef` | `anchorRef` prop，接受 Vue 模板引用或引用对象。无触发器插槽时，用该元素上的按钮接线。Vue 的 `anchor` prop 也接受 DOM 元素。 |
| `content`（ReactNode） | `content` prop 或 `content` 具名插槽 |
| `placement` / `alignment` | 同名 props（默认 below / start） |
| `isOpen` / `onOpenChange` | `isOpen` prop + `@open-change` / `@update:open`（受控/非受控） |
| `isEnabled` / `width` / `padding` / `label` | 同名 props（padding 默认 3，宽度默认按触发器并受视口约束） |
| `role` / `isModal` | 同名 props（默认 dialog / true；`role='none'` 时表面无 role/aria-modal） |
| `hasCloseButton` / `closeButtonLabel` / `hasAutoFocus` | 同名 props（隐藏兜底关闭按钮默认开启；`closeButtonLabel` 缺省 `t('@astryx.popover.close')`） |
| `hasLightDismiss` / `hasEscapeDismiss` | 同名 props（默认 true；都关掉即「只能显式关闭」） |
| `presentation` / `data-testid` | 同名 props（`data-testid` 落到表面） |
| `xstyle` / `className` / `style` | 落到弹层**表面**（与主题表面同一元素，官方同语义） |
| `usePopover` | 自定义触发器、锚点、表面与命令式显隐 |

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

- `adaptive` 在紧凑粗指针视口使用 BottomSheet，表面保留到退出完成。PopoverTouch、
  sheet 兜底关闭未实现（TEMP-PENDING 接线）。
- **关闭态表面不常驻**：官方 useLayer 保持关闭表面挂载（保留内容状态）；Vue 版关闭即卸载。
- 兜底关闭按钮为原生 `<button>`（`Button` 组件**已移植**，本组件尚未改用，TEMP-PENDING 接线），视觉为最小实现。
- `isAnchorMissing` 的 unanchored 隐藏、滚动重定位（`onPlacedAfresh` / `writesEntranceSide`）、
  退出动效（`popoverSurfaceMotion`）、`popoverSurfaceFrame` 未移植。
- `aria-describedby`/id 归一化与 Tooltip 同策略（`useLayerId`）。

parity：CSS ✅ / DOM ✅（7 fixtures）。
