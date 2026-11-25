# Syntrofic Lab

`@syntrofic/lab` 是 Astryx Lab 实验组件的 Vue 工作区包。它与宿主共用 `@syntrofic/core` 和 Vue。组件使用 Core 的主题、国际化、浮层和手势运行时。

```ts
import {CodeEditor, DialogHeroHeader, DiffViewer, EmojiPicker, ListInput, Stat, TransferList, TransferListSelector} from '@syntrofic/lab';
import type {DiffViewerFile, ListInputColumn, TransferListOption} from '@syntrofic/lab';
```

包根提供组件和类型。`DiffViewer` 同时提供 `createDiffFile` 和 `parseUnifiedDiff`。`TransferList` 与 `TransferListSelector` 支持 Vue 的 `v-model:value`。`ListInput` 通过 `value` 与 `onChange` 提交受控记录，并返回新增、修改或移除的信息。

`CodeEditor` 支持 `v-model:value`、行号、语法高亮及键盘缩进。`EmojiPicker` 按需加载固定版的九组 emoji，也可使用自定义数据。`ChatEmojiPicker` 提供聊天常用表情，`ChatReasoning` 展示可展开的流式内容。`LogStream` 提供跟随滚动和可展开的日志详情。`DialogHeroHeader` 与 Core Dialog 配合，支持媒体、标题和起始内容插槽。

`NavigationStack` 和 `NavigationScreen` 从应用提供的路径呈现页面，`useNavigationStack` 供页面内执行进栈和返回。`PageControl` 支持 `v-model:page`，用键盘、点按或拖动切换页码。`TabBar` 与 `TabBarMoreList` 共用一组标签定义。`useRefreshControl` 提供用于内容和指示器的回调 ref、响应式刷新状态及 `refresh()`。`ChatVirtualizer` 可以拥有滚动容器，也可以挂到调用方提供的元素上，支持按行或按距底部距离定位。`CommentPin` 展示单条或成组评论及参与者。

工作区应用按包导入源码，组件样式随 Vue 模块加载。根目录的 `pnpm build` 也会为 Lab 生成 `dist/index.js` 和 `dist/lab.css`。构建后的聚合样式入口是 `@syntrofic/lab/lab.css`。

`Tour`、`TourStep` 和 `useTour` 组合锚定的引导流程。`SVGIcon` 支持固定版的变体、尺寸和镂空遮罩，`WeightedSVGIcon` 和 `WeightedIconSprite` 支持随周围字体粗细切换图稿及复用精灵图。

`Comments`、`CommentThread` 和 `CommentComposer` 接收应用持有的评论数据及回调。`Schedule` 支持月、周、日和议程视图及异步事件源。`SankeyChart` 与 `RadialChart` 使用 SVG，提供图形、标签和小数据集的读屏表。`Chart` 可组合坐标轴、网格、柱、线、散点和十字提示。`ChartLegend`、`useChartColors` 和 `m4Reduce` 也可供其他图表使用。

`ChartArea`、`ChartErrorBar` 和 `ChartCandlestick` 是 SVG 图层。`ChartDotGL`、`ChartHeatmapGL` 和 `ChartStreamGL` 在同一绘图区叠加 WebGL。`ChartDotGLInteractive` 用 GPU 选点，显示悬停圆环及可自定义的提示。`useChartRange` 通过响应式属性提供流数据对应的坐标域，`ChartStreamGL` 的模板 ref 公开 `push()` 和 `clear()`。

`ChartBrush`、`ChartZoom`、`ChartSelect` 和 `ChartReferenceLine` 可从包根导入，分别处理框选、缩放与平移、点选和参考线。

`ThreeDChart` 支持拖动和键盘旋转，提供散点、柱、曲面、网格和坐标轴图层。`VideoPlayer` 和 `AudioPlayer` 提供默认的播放控件，`MediaPlayer` 也可与独立的时间轴和播放控件组合使用。

当前移植范围和其余差异记录在 [状态交接](../../docs/12-status-handover.md)。
