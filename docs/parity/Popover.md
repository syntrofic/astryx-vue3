# Popover 一致性报告

- 官方来源：`src/Popover/Popover.tsx`（1163 行）+ `usePopover.tsx`（918 行，核心子集）
- Vue 实现：`packages/core/src/components/Popover/`
- 最新源码已接常驻锚定表面、BottomSheet、触摸入退场及公开 usePopover。下方 DOM 和 CSS 数字为历史验收。
- 公开 `usePopover` 支持作为外部定位锚点的 HTML 元素和具有 CSS 盒的 SVG 根；内部 SVG
  图形会触发开发期提示。定位与 HTML 焦点触发器各自保留。展示回调随表面呈现执行，
  隐藏回调在共享 Layer 归还焦点后的 Vue 提交中执行。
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
| 2 | 关闭态表面 | Layer 常驻，Popover 关闭时隐藏表面 | 锚定弹层表单和组件状态继续保留 |
| 3 | 兜底关闭按钮 | 锚定表面和 BottomSheet 都使用 Button | 按键聚焦时显示，名称走 i18n |
| 4 | 滚动重定位 | Layer 滚动停稳后重新选位，触发 `onPlacedAfresh` | 滚动与入场动画重叠的表现待核验 |
| 8 | 锚点缺失 | 首次显示等待有效锚点，打开后外部锚点丢失时隐藏表面 | 焦点仍在表面时按已登记的链路移出 |
| 9 | i18n | 已接线：`closeButtonLabel ?? t('@astryx.popover.close')`（`Popover.generated` / `usePopover.generated` 英文回退） | 有 Provider 时关闭按钮名本地化；无 Provider 时仍为 `Close popover` |

## 嵌套焦点

TabMenu 使用内部 `ownsOutsidePan` 选项。打开菜单时，Popover 仍负责轻量关闭，外部触摸平移由共享菜单按压处理。

打开前记录实际触发器所在文档的打开者。原生 invoker 可与 CSS 定位锚点独立。显示时优先尝试本层的可用 Tab 停靠点，跳过禁用祖先、关闭后备按钮和独立子浮层。已位于表面的控制项保留焦点。内容尚未挂载时，由当前文档的下一帧重新选择；关闭或卸载取消等待。锚定表面及 BottomSheet 都通过实例 ref 暴露实际表面，焦点样式安装到该表面所属文档。浏览器负责原生自动浮层的普通外部点击关闭；跨 iframe 与嵌套浮层的焦点顺序仍待浏览器核验。

## 自适应表面与触摸动画

- `adaptive` 在紧凑粗指针视口使用 BottomSheet，已经打开的表面持续到关闭退出。
- 粗指针的锚定层使用官方 PopoverTouch 几何、主题时序和 compositor animator。入场期间收住触摸，
  保留双指缩放。退场在不可交互的 top-layer 副本上运行，副本保留原来表面的继承样式与滚动位置。
- 输入罩及退场副本复用 Layer 的共享实现，跨层叠放、手势与合成器时序待核验。
- 本次未运行验收命令。

锚定表面的 ResizeObserver 和溢出测量帧由所属窗口提供，焦点环按文档或 ShadowRoot 注入。底部表面使用独立 ID，触发器的 `aria-controls` 指向当前表面。打开底部表面后，焦点优先进入已有自动聚焦目标或内容控件，最后落到具名滚动区。跨文档几何、真机焦点和读屏待验收。

底部表面在固定或自适应呈现选中时加载，等待水合完成后挂载。关闭后保留内容，布局变化时留出完整退场时间。通过 `content` 传入的 VNode 与插槽内容使用相同的渲染路径。分包、首次打开和水合待运行时验收。

## 锚点解析（w12-bugfix / G28 同类，2026-11-25）

- `#trigger` 作用域插槽的 `ref` 现在经共享 `Layer/resolveAnchor` 解析：README 示例
  `<MyTrigger :ref="ref">` 把 ref 绑到**组件**上时，Vue 给的是组件实例（不是 DOM 元素）；
  旧实现直接赋给 Layer 的 anchor 会让层退回无锚定定位。
- 修复：`renderTriggerEl` 的 ref 回调（`triggerSlotProps.ref` / `setRenderTrigger`）统一走
  `resolveAnchor`（元素 → `$el` → `defineExpose({el})`）。sibling 模式的外部 `anchor` 由
  `Layer.vue` 的同款防御解析。

## props API 差异（审计残留说明）

- **attrs 落点**：官方 rest props 落在 surface（弹层根）上；Vue 的 `useAttrs()`
  现由 `Popover.vue` 经 `PopoverSurface` / `PopoverSheet` 透传入 `Layer`，
  由 Layer 合并到弹层根元素——与官方 rest-props 落点一致。
- **内容/ref 类型为渲染器适配（2026-11-26 核实登记）**：`content`/`children` 为
  `VNodeChild` 联合（官方 `ReactNode`）；`anchorRef` 为含 `ComponentPublicInstance`
  的 `VueRef` 联合（官方 `RefObject<HTMLElement>`）——框架 ref 语义差异，不可消除。
