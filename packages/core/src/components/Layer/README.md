# Layer — 浮层基础设施

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Layer/`（`useLayer.tsx` 2853 行 +
  `useLayerDismissal.ts` / `layerStack.ts` / `layerAnimations.stylex.ts` /
  `layerViewportInset.stylex.ts` / `layerSlideRules.ts` / `layerEntranceSide.ts` /
  `layerHost.ts` / `anchorName.ts` / `LayerContext.ts` / `LayerProvider.tsx` 等）
- Vue 实现：`packages/core/src/components/Layer/`
- parity：CSS ✅（`keys 33 · ✅ 29 · ⚠️ 4 · ❌ 0`；4 个 ⚠️ 是动态 offset 值）
  DOM **n/a**（官方只有 hook 导出，没有同名 React 组件可对比）

## 公开接口（后续 Dialog / Drawer / BottomSheet / DropdownMenu 复用）

```ts
import {
  Layer,            // 基础容器：Teleport + 定位 + 关闭栈 + 焦点/滚动锁 + 入场动画
  LayerProvider,    // app 级 inset / toast 配置（无 DOM 包裹）
  useLayer,         // 不渲染 DOM 的定位/状态 composable（自定义表面时用）
  useLayerDismissal, // 加入共享关闭栈（自定义覆盖层时用）
  useLayerId,       // 与 React 同形的 id（SSR 悬空 aria 引用的归一化补偿）
  resolveAnchor,    // 把模板 ref 的值（元素 / 组件实例 / expose 对象）解析成真实 HTMLElement（G28）
  provideLayerDepth, LAYER_DEPTH_KEY, layerInsetProperties,
  ensureSlideRules, getPositionTryFallbacks, getSelfAlignment,
  LAYER_VIEWPORT_INSET, readLayerEntranceSide, writeLayerEntranceSide,
  resolveLayerPortalTarget, type LayerProps, type LayerProps['placement'], …
} from '@syntrofic/core/Layer';
```

`<Layer>` 的关键 props：`open`（受控）/ `defaultOpen`、`mode: 'context' | 'fixed'`、
`placement`、`alignment`、`offset`、`anchor`（context 锚点元素）、`x`/`y`（fixed）、
`lightDismiss`（popover="auto"）、`dismissOnEscape`、`dismissOnOutsidePress`、
`trapFocus`、`autofocus`、`scrollLock`、`role`、`aria-label`、`as`、`scrollsOnOverflow`、
`teleportTo`、`id`、`xstyle`/`className`/`style`。事件：`update:open`、`openChange`、
`show`、`hide`、`dismiss(reason)`。`defineExpose`：`isOpen`、`show`、`hide`、`close`、
`el`、`id`、`anchorId`。

嵌套的 `LayerProvider` 可为子树传入一组新的 `inset`，省略时沿用外层。Toast 的配置和视口由根 `LayerProvider` 管理。

## 能力矩阵（已对齐 / 裁剪）

| 官方能力 | 状态 | 说明 |
| --- | --- | --- |
| CSS Anchor Positioning（`position-anchor` + `anchor()` 逻辑 inset） | ✅ 已对齐 | RTL 自动镜像；`position-try-fallbacks` = flip-block/inline + slide |
| `@position-try` slide / beside / fit 规则 | ✅ 已对齐 | 运行时注入 document.head（官方同款），`ensureSlideRules` |
| Viewport inset / gutter（spacing-4 + safe-area + LayerProvider inset） | ✅ 已对齐 | `--astryx-layer-inset-*` 变量 + `layerViewportInset` 常量 |
| Popover API（showPopover top-layer、`popover="auto"` light dismiss） | ✅ 已对齐 | 可见性只由原生 Popover 或命令式 display fallback 拥有（不使用 `v-show`）；不支持时 show/hide 写 `display:block`/`none`，初始关闭层补 `none`；`toggle` 事件同步状态 |
| 共享关闭栈（Escape 一次只关栈顶；`block` 吞键；IME 保护） | ✅ 已对齐（Vue 版合并 outside press） | `useLayerDismissal` |
| 外部按下关闭（outside press） | ✅ 已对齐 | 与 Escape 同栈；栈顶唯一处理 |
| 入场动画（placement 方向、翻转落点、RTL、Reduce Motion、coarse fade） | ✅ 已对齐 | `layerAnimations` 逐条翻译；`layerEntranceSide` 写入落点变量 |
| 文本 / 结构 reset（layerTextReset / layerStructureReset） | ✅ 已对齐 | 在 `.astryx-layer__root` |
| corrective portal（`<template>` marker + 最近安全宿主） | ⚠️ 简化 | 打开时解析一次；无「关闭态也保持多层收敛 / 移动宿主重解析」 |
| SSR marker（context 关闭态只输出 `<template>`） | ✅ 已对齐 | fixed 模式一旦被调用即输出容器和 children（关闭态也不写内联 `display:none`，与官方一致） |
| 焦点 trap / 返回 | ⚠️ 简化 | 复用 `composables/useFocusTrap`；无官方 return chain |
| 滚动锁 | ⚠️ 简化 | 复用 `composables/useScrollLock`；无 iOS 手势拦截 |
| 软键盘（useLayerKeyboardClearance） | ⚠️ 部分 | 已接线：visualViewport 监听 → anchored 层 cap/lift/inset 三变量真实生效（`useLayerKeyboardClearance` + 共享 `composables/keyboard*`）；仍缺 press 延迟与元素替换 rAF 时序 |
| 退出动画保留（layerExitCopy / preserveAnimations） | ❌ 裁剪 | 关闭即卸载；`Popover` 退出动效未移植 |
| 手势（gestureCounter / inputHold / presentationHold / outsidePanClaim / useTouchTrigger） | ❌ 裁剪 | 触摸 tap 由各组件简化实现 |
| lazyMount / keepsMounted / keepsMountAfterShow / waitsForAnchor / onPlacedAfresh | ⚠️ 部分 | 基础语义已接线；fixed 模式按官方无条件渲染，`keepsMounted` 对它是兼容 no-op。关闭后保留、等待锚定与重定位的浏览器时序仍按 parity 文档核验 |
| surface-scoped context 复位（LayerContentBoundary） | ❌ 裁剪 | Vue 侧尚无该类上下文 |
| Toast（toastHost / LayerProvider toast 视口） | ❌ 未移植 | `LayerProvider` 只提供配置上下文 |

## 使用示例

```vue
<Layer
  v-model:open="open"
  :anchor="triggerEl"
  placement="below"
  alignment="start"
  role="dialog"
  aria-label="Filters"
  :trap-focus="true"
  :scrolls-on-overflow="true"
  @dismiss="onDismiss">
  <div class="my-surface">…</div>
</Layer>
```

内置浮层组件（Tooltip / HoverCard / Popover / InfoTip）都通过 `<Layer>` 实现，
不要绕过它直接 `Teleport`，否则关闭栈、焦点、inset 与主题边界都不成立。
