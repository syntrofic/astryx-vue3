# Swipe（内部模块，官方 2,252 行）

> 官方来源：`.reference/node_modules/@astryxdesign/core/src/Swipe/`
> （`createSwipe.ts` 112 · `swipeHost.ts` 255 · `swipeHost.stylex.ts` 27 ·
> `SwipeActionsLayer.tsx` 438 · `useSwipeAction.ts` 1414 · `index.ts` 6）。
> Vue 实现：`packages/core/src/components/Swipe/`。
> 一致性报告：`docs/parity/Swipe.md`。

## 模块形态

官方 `Swipe/index.ts` 只公开 `createSwipe` + 3 个类型；`SwipeActionsLayer` /
`swipeHost` / `useSwipeAction` 都是内部件，由 `Item` 组合。Vue 版镜像这个形状：

| 文件 | 对应官方 | 说明 |
| --- | --- | --- |
| `Swipe.types.ts` | `swipeHost.ts`（类型段） | 公共类型 + 内部契约 |
| `swipeHost.ts` | `swipeHost.ts`（运行时段）+ `swipeHost.stylex.ts` | `makeSwipe` / `swipeHostOf` / `swipeWithItemKey` / `swipeHostRootClass`（`swipeHostStyles.root` 的静态样式 → 类） |
| `createSwipe.ts` | `createSwipe.ts` | 服务门 + `attach`（返回根样式与层） |
| `SwipeActionsLayer.ts` | `SwipeActionsLayer.tsx` | 渲染函数组件（面板/轨道/条目） |
| `useSwipeAction.ts` | `useSwipeAction.ts` | 手势（复用 `composables/gestures` 的 `createPan`）/状态/释放规则；settle 动画最小等价（见下） |
| `swipe.css` | `SwipeActionsLayer.tsx` 的 `stylex.create` | 声明（`index.ts` 引入） |
| `Swipe.fixtures.ts` | `createSwipe.doc.mjs` 示例 | 单测夹具（非 parity 输入） |

目录内**没有 `.vue`**：本子系统是 hook-first 的内部模块（官方同样没有独立组件
文档页），`SwipeActionsLayer` 用渲染函数 + 独立 CSS 实现。`audit-contract` 因此
把它记为「共享模块」；`docs/parity/Swipe.md` 登记 parity 口径。

## 公开 API（`@syntrofic/core/Swipe`）

```ts
import {createSwipe} from '@syntrofic/core/Swipe';

const mailSwipe = createSwipe({
  trailing: [
    {id: 'archive', label: 'Archive', onActivate: ({itemKey}) => archive(itemKey)},
    {id: 'delete', label: 'Delete', variant: 'destructive', hasRemoval: true,
     onActivate: ({id, itemKey}) => remove(itemKey)},
  ],
});
```

- `createSwipe({leading, trailing, swipeBehavior})` → 不透明 `Swipe` 值；纯函数、
  可在模块作用域/服务端调用，不做 DOM 工作。
- 把值传给 `Item` 的 `swipe`，或 `ListItem` 的 `swipe`（ListItem 用
  `swipeWithItemKey` 带上 `itemKey`）。
- 官方 `Swipe/index.ts` 的导出集合：`createSwipe` + `CreateSwipeOptions` /
  `SwipeAction` / `Swipe`（`index.ts` 逐条对齐）。
- `Item` 的 deprecated `swipeActions` / `swipeBehavior` 路径保留：`swipe` 优先，
  冲突时按官方 dev warning 提示（见 `Item.vue`）。

### 行接线（Item / ListItem）

- `Item` 把 `{role, isDisabled, isDelegate, isLinkRoot}` 交给
  `swipeHostOf(swipe)?.attach(...)`，渲染返回的根样式与 `SwipeActionsLayer`；
  根把 `keydown` 转发进层填充的 bridge（Escape 关闭打开的行）。
- 服务门与官方一致：无 role 或 `listitem` 服务；`option` / `menuitem*` 等不服务；
  禁用行、委托模式行、根为链接的行不服务；没有条目不服务。
- `List` 的 `overflow-inline: clip` 已存在（条目不会画出列表内联边缘）。

## 语义与偏差（TEMP-PENDING）

官方实现建立在**手势内核**（`gestures/*`：PanGestureRecognizer、GestureHost
手势竞技场、VelocityTracker、TapGestureRecognizer）、**motion 运行时**
（`motion/*`：animator、spring、projection、rubberBand、reducedMotion）与共享
拖拽路径 `dragToSnapPoints/createDragToSnapPoints` 之上。

- 横向 Pan 接触摸、笔和触控板滚动，包含轴锁、选择锁、捏合让位及原生滚动交接。
- 确认与退回确认使用共享弹簧。减少动效时使用交叉淡化。取消手势只收回行。
- 打开行抑制行本身的按压反馈，动作面板的条目继续响应。List 退场可保留已登记滑动行的动画帧及面板。
- 每行复用一个拖拽和停靠控制器，位移和确认进度使用同一个动画时钟。触摸轻点关闭使用共享 Tap 识别器。真机事件和合成器时序仍待核验。

## i18n

Swipe 没有内置文案：每个名字都是调用方的 `label`（官方 `createSwipe` 注释）。
层内 `aria-label` 只用条目的 `label`。

## 测试

`Swipe.test.ts`（25 用例）：`createSwipe`/host 通道/服务门/`swipeWithItemKey`/
释放规则纯函数/层 SSR 结构（reveal、commit、禁用、空侧、图标顺序）/`Item`
接线（根样式、面板、服务门、deprecated SSR）。手势与动画在 jsdom 无真实
layout/多点触控，需真机人工验收（见 `docs/parity/Swipe.md`）。
