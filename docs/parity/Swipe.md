# Swipe 一致性报告

- 官方来源：`packages/core/src/Swipe/`（`createSwipe.ts` 112 行 + `swipeHost.ts` 255 行 +
  `swipeHost.stylex.ts` 27 行 + `SwipeActionsLayer.tsx` 438 行 +
  `useSwipeAction.ts` 1414 行 + `index.ts` 6 行 = 2,252 行）+ `createSwipe.doc.mjs`
- Vue 实现：`packages/core/src/components/Swipe/`（内部模块；无独立 `.vue`）
- 结论：DOM ✅（层结构/稳定类/ARIA 与官方逐节点对齐，由 SSR 单测覆盖）/
  样式 ✅（`swipe.css` 逐条转写 `SwipeActionsLayer.tsx` 的 `stylex.create`，
  tokens 全部走 `var(--token)`）/ 行为 ⚠️（输入层复用 `composables/gestures` 的
  `createPan`；settle 动画为**最小等价**，见偏差）
- 覆盖：fixtures 4 条（`Swipe.fixtures.ts`，单测夹具；本模块无 SFC，不参与 L2）;
  公开 API `createSwipe`；`Swipe.test.ts` 25 用例
- 已登记偏差：见下
- 未覆盖/后续：见下

## 公开面

官方 `Swipe/index.ts` 导出 `createSwipe` + `CreateSwipeOptions` / `SwipeAction` /
`Swipe` 类型；Vue `index.ts` 逐条对齐，另加 `@internal` 接缝（`swipeHostOf` /
`makeSwipe` / `swipeWithItemKey` / `SwipeActionsLayer` / 行根样式 / 释放规则纯函数）。
`Item` / `ListItem` 的 `swipe` 接线与官方 `Item.tsx` L723-L773 / L1009-L1030 /
L1141-L1153、`ListItem.tsx` L467-L473 对应。

## 层 DOM（SSR 已比对）

官方 `SwipeActionsLayer` 的 DOM 与 Vue 版逐节点一致：

| 官方 | Vue |
| --- | --- |
| 外盒 `data-swipe-panel={side}`、`inert`（未打开）、`aria-hidden`（commit） | 同 |
| 轨道 `themeProps('item-swipe-panel',{side})` + leading/trailing/covered/fill 类 | `.astryx-item-swipe-panel` + `data-side` + 内部修饰类（`--leading/--trailing/--covered/--fill-<variant>`） |
| 条目 `themeProps('item-swipe-action',{variant})`；reveal 为 `<button type="button">`，commit 为 `<span>` | 同（`data-variant` 逐字符） |
| 最外层条目 `swipeOuterEntry` + leading/trailing `::after` 颜色延伸 | 内部修饰类 + 同名伪元素声明 |
| 禁用条目 `aria-disabled` + `filter:opacity(.5)` + `disabledInteractionProps` | `aria-disabled` + 修饰类 + 点击/Enter/Space 拦截 |
| `focusOutlineProps.focusVisible` | `:focus-visible` 长属性（`--focus-outline-*`） |

私有属性通道同官方：`--_item-swipe-travel/confirm`（行根）、`swipeHostStyles.root` 的
`touch-action`/`transform` 以稳定修饰类 `.astryx-item--swipe-host` 落地（官方也是静态
样式编成类，不用内联 `style`）、
`--_item-swipe-pin/sign/open/slide`（面板窗口）、`data-swipe-panel`（关闭逻辑与
CSS 共同读取）。

## 已登记偏差

1. **输入与释放**
   - 横向 Pan 支持触摸、笔与触控板连续滚动。手指通过 UIKit 位置和速度门限选停靠点，触控板通过共享 `resolveSnapPoint` 投影。
   - settle 使用 `createSnapDrag`、手指的 UIKit spring 和触控板的共享 spring。释放速度随 settle 传入，快速滑出在越过行边缘时发出动作。手指的确认与退回有跟踪 spring。
   - 行根、窗口、轨道和动作项使用共享合成器停靠，跨过打开与确认点可分别采样。
2. **`Item` 的 deprecated `swipeActions` 加载时序**：官方 `lazy` +
   `<Suspense fallback={null}>`，服务端与首帧不渲染面板；Vue 用
   `defineAsyncComponent` + 挂载后才渲染，复刻服务端/首帧输出（SSR 单测覆盖）。
3. **`Swipe.fixtures.ts` 不是 L2 输入**：本模块无 SFC，`parity-dom` 按
   `*.fixtures.ts` + 同名 `.vue` 发现组件；官方也没有 `Swipe` 组件导出。夹具
   仅用于单测（条目数据可 JSON 序列化）。L2 的等价覆盖是 `Item` /
   `ListItem` 的 SSR 单测（层结构逐节点断言）。

- **确认和取消确认**：触控板通过共享动画器追向确认偏移，随后恢复直接跟手。减少动效时，同一过渡使用共享交叉淡化，淡化期间的拖拽更新保留松手所需状态。
- **按压和取消**：打开的行根抑制按压反馈，面板条目仍可独立按压。识别器取消只收回滑动行，取消前已确认的动作也不会触发。

- **滑动行退场**：启用 `animatedLayout` 的 List 在 ListItem 卸载前保留滑动行及面板的当前动画帧，交由原有退场副本绘制。

- **停靠控制器生命周期**：每个行根由同一个共享停靠控制器绑定 pan、推进拖拽模型与停靠，从当前呈现位置续接打断。触摸轻点关闭由共享 Tap 识别器仲裁及拦截相应的点击，面板条目继续接收各自的手势。

- **确认进度**：位移与确认进度是同一 animator 的自定义属性通道。直接拖拽、WAAPI 关键帧和 rAF 回退均从同一位置映射进度。

## 未覆盖 / 后续

- **真实触摸/触控板手势**：jsdom 无多点触控、无布局与 pointer capture；
  拖拽/确认/滑出的端到端行为需真机人工验收（L5 交互 harness 由
  `w11-l5-interactive` 推进）。
- **Lightbox 的 pager 手势**：Lightbox 未接 Swipe（官方 Lightbox 有自己的
  pager/缩放手势，见 `w8-touch`，不属本模块）。

## 验收

- `vitest run Swipe Item List` ✅（Swipe 24 / Item 43 / List 12 / ListItem 18）
- `parity:dom` / `parity:css`：本模块无 SFC，不新增条目；`Item` / `List`
  回退检查见对应 parity 文档。
- `audit:contract`：目录记为「共享模块」，0 阻塞项。
