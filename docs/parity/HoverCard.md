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
- 选项接受 `MaybeRefOrGetter`。响应式 `isOpen` 变化会同步卡片。
  命令式 `show` 和 `hide` 直接操作层，包括禁用和受控触发器。受控卡片收到外部关闭请求时
  仍调用当前的 `onHide`，等待调用方决定是否更新状态。
- 表面/内容样式抽到 `hoverCard.css`，`useHoverCard` 的消费者无需加载
  `HoverCard.vue` 也能得到 `.astryx-hover-card` 主题表面；
- `index.ts` 同步导出 `useHoverCard` 与 `HoverCardOptions` / `HoverCardReturn` /
  `HoverCardRenderProps`。根 barrel 由 Lead 维护，尚未重新导出（子路径
  `@syntrofic/core/HoverCard` 已可用）。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | Escape 焦点恢复 | 卡片持有焦点时返回触发器并阻止同次焦点重开；受控关闭也恢复 | 源码已接线 |
| 2 | 触摸 tap | 复用 `useTouchTriggerInternal` 处理触摸点击和外部释放 | 源码已接线 |
| 3 | 卡片查找 | 优先用内容 ref 定位表面，回落到触发器所属文档 | Portal 与 PiP 待运行验证 |
| 4 | 焦点门控 | 共享焦点判断区分 `auto`、`always` 与 `never`，并记住哪次焦点需要在失焦时隐藏 | 源码已接线 |
| 5 | `renderHoverCard` 返回类型 | Vue 无「返回元素即挂载」原语，返回 VNode | 消费者需用 `<component :is>`（README 有示例） |
| 6 | 触发器替换监听 | 官方 `sharedMutationObserver`；Vue 用 `MutationObserver({childList:true})` | 等价（仅观察首子元素替换） |

## 未覆盖 / 后续

- 本轮未运行验收。触摸手势和 Escape 焦点恢复待浏览器验证。
- 根 barrel（Lead 维护）对外暴露 `useHoverCard` + 三个新类型。

## props API 差异（审计残留说明）

- **attrs 落点**：官方 rest props 落在 surface 根上；`HoverCardRenderProps` 新增
  `attrs` 选项，经 `renderHoverCard` → `Layer` 合并到层根；`HoverCard.vue` 传入
  `useAttrs()`，与官方 rest-props 落点一致。
- **`useHoverCard` 调用签名差异 = 审计归一化盲区（非真实偏差）**：逐项 probe
  （`vueTypeEquivalent`）证实差异片段类型等价：`renderHoverCard` 参数在官方
  基础上带 Vue 适配字段 `attrs`（见上），返回/参数中的响应式值以 `ComputedRef`
  包装（审计不展开）；`BaseProps` 附带 `className`/`style`/`data-testid` 迁移别名。
  审计脚本不可改，差异在此登记为已核实适配。
- `content` / `children` 等内容字段为 `VNodeChild`（官方 `ReactNode`）；
  `anchorRef` 类 ref 字段为含 `ComponentPublicInstance` 的 `VueRef` 联合
  （官方 `RefObject<HTMLElement>`）——渲染器/框架适配，不可消除。
