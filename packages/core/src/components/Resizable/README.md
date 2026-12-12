# Resizable（内部模块，官方 4,654 行）

> 官方来源：`.reference/node_modules/@astryxdesign/core/src/Resizable/`
> （`createResizable.ts` 1616 · `useResizable.ts` 653 · `ResizeHandle.tsx` 784 ·
> `resizablePane.ts` 610 · `resizableModel.ts` 464 · `resizeGesture.ts` 397 ·
> `Resizable.doc.mjs` 356 · `useResizable.doc.mjs` 221 · `separatorAttributes.ts` 72 ·
> `utils.ts` 35 · `index.ts` 23）。
> Vue 实现：`packages/core/src/components/Resizable/`。
> 一致性报告：`docs/parity/Resizable.md`。

## 模块形态

官方是 **hook-first** 子系统：公开面是 `useResizable()` hook、`ResizeHandle`
组件，以及 `percent` / `pixel` 尺寸助手；`createResizable` / `resizablePane` /
`resizeGesture` 是内部件。Vue 版按同一形状拆分：

| 文件 | 对应官方 | 说明 |
| --- | --- | --- |
| `Resizable.utils.ts` | `utils.ts` | `pixel` / `percent` / `PixelWidth` / `ResizablePercentSize` / `ResizableSize`（子路径 `Resizable/utils` 的 server-safe 面） |
| `Resizable.types.ts` | `useResizable.ts` + `ResizeHandle.tsx`（类型段） | 全部公开类型 |
| `Resizable.model.ts` | `resizableModel.ts` + `separatorAttributes.ts` | 纯函数：解析/夹取/吸附/持久化/内容盒测量/ARIA；useResizable→handle 通道 |
| `useResizable.ts` | `useResizable.ts` + `createResizable.ts`（状态机/手势模型） | 单/多区域 composable |
| `ResizeHandle.ts` | `ResizeHandle.tsx` + `resizeGesture.ts` | 渲染函数组件（分隔线/抓取区/pill） |
| `resizable.css` | `ResizeHandle.tsx` 的 `stylex.create` | 声明（`index.ts` 引入） |
| `Resizable.fixtures.ts` | `ResizeHandle.tsx` props | 单测夹具（非 parity 输入） |
| `Resizable.test.ts` | 官方 `*.test.ts(x)` | 47 用例 |

目录内**没有 `.vue`**（`ResizeHandle` 是渲染函数 + 独立 CSS；hook-first 模块的
SFC 名为目录名会产生一个官方不存在的 `Resizable` 组件）。`audit-contract` 因此
把它记为「共享模块」；parity 口径见 `docs/parity/Resizable.md`。

## 公开 API（`@syntrofic/core/Resizable`）

```ts
import {
  ResizeHandle,
  percent,
  pixel,
  useResizable,
} from '@syntrofic/core/Resizable';
import {LayoutPanel} from '@syntrofic/core/Layout';

const resizable = useResizable({
  defaultSize: percent(40, {min: pixel(333)}),
  minSize: 200,
  maxSize: 480,
  collapsible: true,
  autoSaveId: 'sidebar',
});

<LayoutPanel resizable={resizable}>…</LayoutPanel>
<ResizeHandle direction="horizontal" :resizable="resizable" label="Resize sidebar" />
```

导出与官方 `Resizable/index.ts` 对齐：`percent`、`useResizable`、`ResizeHandle`
+ 全部类型（`ResizableRegion` / `ResizableRegionConfig` / `ResizableProps` /
`ResizableConfig` / `UseResizableSingleConfig` / `UseResizableMultiConfig` /
`ResizableSize` / `ResizablePercentSize` / `ResizeHandleProps`）。
`index.ts` 另暴露 `@internal` 接缝（`isResizableRegion` / `resizablePropsOf` /
`endResizeAt` / `getCollapseControls` / `getEffectiveMaxPx` / `separatorAttributes` /
`KEYBOARD_STEP` / `KEYBOARD_LARGE_STEP`），供 `LayoutPanel` 接线与单测。

### 语义要点（与官方一致）

- **尺寸形态**：数字 / `Npx` 是像素；`N%` 是基数份额；`percent(v,{min|max: pixel(x)})`
  再加恰好一个像素边界。`defaultSize` 只解析一次；`minSize`/`maxSize` 是实时的
  （百分比下限/上限随基数重算并夹取当前选择）。
- **百分比基数**：`containerRef` 指向的元素内容盒在激活轴上的尺寸（`ResizeObserver`
  的 `contentBoxSize`，缺失时用计算样式测量）；省略时用视口。容器未测量前用
  1200px 的兼容基数，且不持久化。
- **状态**：`size`（折叠时 0）/`isCollapsed`/`collapse`/`expand`/`resize`，以及
  交给组件与手柄的 `props`（getter 读响应式状态，对象身份稳定，供
  `WeakMap` 通道工作）。
- **折叠**：`collapsible`、`collapsedSize`（默认 40）；受控 `isCollapsed` 只通过
  `onCollapseChange` 报告；`Enter`/双击/方向键/拖拽释放都走同一状态机。
- **持久化**：`autoSaveId` 写 `astryx-resizable:<key>`（`{size,isCollapsed}`），
  兼容旧格式（纯数字 / `0`）。
- **手柄 ARIA**：`role="separator"`、`aria-orientation`（horizontal 区域 → vertical
  分隔符）、`aria-valuenow/valuemin/valuemax/valuetext`、`tabindex=0`；折叠时
  `aria-valuenow` 取最小值且 `aria-valuetext="Collapsed"`；无配置最大值时
  `aria-valuemax` 用容器/视口的测量范围替身。
- **键盘**：方向键 ±10px、Shift ±50px；有 snaps 时走相邻吸附点（Shift 两个）；
  Home/End 到 min/max；Enter 折叠/展开；RTL 与 `isReversed` 方向正确。
- **LayoutPanel 契约**：`resizable` 提供时面板宽度取 `_size`（忽略 `width`）；
  折叠后面板宽度 0，随后 `inert` + `aria-hidden`（在折叠提交之后的下一帧，
  避免把焦点丢到页面）。

## 源码对齐与验收

- 手柄超限拖动、释放投影和弹回使用共享动效。LayoutPanel 连接面板与相邻手柄，关闭时先移出焦点，再设置 `inert` 与 `aria-hidden`。
- 关闭触发后的布局测量使用手柄的实际位置。收起过程中可以接续拖动。受控面板保持打开时，手柄通过弹簧回位。连贯手势和动画反转待浏览器核验。
- Table 和 Resizable 共享像素尺寸构造函数。手柄和收起状态文案读取组件语言目录。
- 响应式配置可更新受控 `isCollapsed`。普通对象按传入快照读取。

## parity 口径

- `parity:css` 直接读取 TypeScript 入口导入的 `resizable.css`，按 `docs/specs/css/Resizable.json` 核对 36 组样式。
- `ResizeHandle` 使用 TypeScript 渲染函数。`Resizable.fixtures.ts` 由 `Resizable.test.ts` 用于验证 SSR 结构与 ARIA。`parity:dom` 只自动发现有同名 Vue 文件的用例。
- 行为（状态机/键盘/ARIA/持久化/LayoutPanel 契约）由 `Resizable.test.ts` 覆盖。

## 测试

`Resizable.test.ts`（23 用例）：尺寸工具/夹取/吸附/ARIA 推导、useResizable
（默认/夹取/字符串/百分比/percent 边界/resize/折叠/受控/持久化/容器基数/
多区域）、ResizeHandle（键盘/吸附/禁用/SSR 结构/overlay/pill 放置/自定义插槽/
aria-valuenow 系列）、LayoutPanel.resizable（宽度与 inert 时序）。
