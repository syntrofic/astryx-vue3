# Table 一致性报告

## Astryx 0.7.23 复核

- 筛选插件的 `searchConfig` 使用完整 `PowerSearchConfig`，只有内嵌模式调整列宽。弹层筛选使用 `IconButton`，触摸区域可以伸出表头。
- 排序表头与图标按钮共用列名。按钮描述给出下一步动作和多列优先级。标签可点击，鼠标点击内边距、调整列宽、选中文本和操作子控件均不触发排序。
- 展开的数据行在服务端输出 `--_table-open-row-divider-width: 0px`，分隔线移至详情行下方。树展开按钮挂载后跟踪直接子行，卸载时释放观察器。
- Lab 对应扩展提供异步详情、异步子树、服务端分页、预取、双轴窗口和测量行高。异步用例验证请求取消、折叠、重试、缓存与数据重置。
- TypeScript 渲染函数使用 `h(Table<Row>, {data, idKey: 'id', plugins})` 指定行类型。Vue 的 `h` 先从组件参数推断类型，直接传入泛型 `Table` 时可能丢失插件的具体行类型。编译用例覆盖行值、主键和插件类型不匹配的情况。
- 本次样式核对覆盖 133 个键，127 个匹配，6 个动态值需人工核对，缺失、多余属性和声明占位均为 0。Chromium 的 neutral/light 对照通过 29/29 个样例，最大像素差异为 0.000%。惯性滚动和跨主题像素仍需独立验证。
- 无限滚动每次加载结束后重新观察哨兵。哨兵仍可见时，下一次加载安排在可取消的定时任务中。这样即使调用方立即完成请求，浏览器也能继续处理输入和布局。请求失败后可手动重试，数据耗尽时焦点移交给滚动区。

## 历史移植记录

- 官方来源：`packages/core/src/Table/Table.tsx`（456 行）+ `BaseTable.tsx`（1324 行）
  + `columnUtils.ts`（430 行）+ `plugins/*`（约 11900 行）+ `Table.doc.mjs`
  + 窗口化依赖：`plugins/virtualization/*`（1186 行）、`src/virtualization/*`（1041 行）、
  `tableColumnWindowing.ts`（181）、`tableColumnAdmission.ts`（70）、`tableRuntime.ts`（224）
- Vue 实现：`packages/core/src/components/Table/`（8 组件 + 插件 + 列工具 + `windowing/`）
- 共享 composable：`packages/core/src/composables/useScrollableArea.ts` +
  `scrollGeometry.ts` + `scrollGeometrySubscriptions.ts` + `scrollOwnerRegistry.ts`
  （与 ScrollableArea 共用，Table 内**无本地滚动几何副本**）
- 结论：**SSR DOM 通过，CSS 声明审计无阻塞，浏览器交互待完成验收。**
- i18n：已接线（无 Provider 时英文回退，DOM 不变）。Table 本体 2 key：`@astryx.table.label`
  （滚动区域默认名）与 `@astryx.table.noData`（默认空状态标题）；选择插件 3 key；
  其余插件 8 key。`TableSelectionToolbar` 见其独立报告。
- 覆盖：Table 29 fixtures（data 模式 24 + children 模式 4 + 无数据 1）；
  全家桶合计 75 fixtures；Table 目录单测 74 例（含 18 例窗口化）；8/8 组件 parity-dom 通过。

## 1. DOM / ARIA 对照

| 契约 | 官方 | Vue | 结论 |
| --- | --- | --- | --- |
| 滚动区域 | `div[role=group][aria-label]`（有 aria-labelledby 时用后者命名）+ `data-container-corner=""` + `data-scroll-axis/inline-start/inline-end/block-start/block-end` | 同（共享 `useScrollableArea` 的 viewport props；SSR 首帧与官方一致） | ✅ |
| 滚动区域键盘 | 可滚动时进入 tab 序（`tabindex=0`），`role=group` | 同（运行时测量后输出 tabindex） | ✅ |
| 窗口化 block viewport | `axis='both'`、`overflow-y:auto`、block viewport 高度类（`calc(100% + bleed)`） | 同（`hasBlockViewport` 驱动 axis 切换 + `--block-viewport` 修饰类） | ✅ |
| `<table>` | `class="astryx-table"`、`style="min-width:Npx"`、`aria-rowcount`（opt-in） | 同 | ✅ |
| 窗口化 `<table>` | `aria-rowcount = headerRowCount + data.length`，列窗口化时 `aria-colcount = 列数` | 同 | ✅ |
| 表头 | `thead.astryx-table-header > tr.astryx-table-row > th.astryx-table-header-cell[data-density][scope=col][data-column-key][title]` | 同（含列宽 `style="width:…;min-width:…"`、`text-align`） | ✅ |
| 窗口化表头 | 表头行 `aria-rowindex=1`；列窗口化时 cell 带 `aria-colindex`（1 基）、列宽用像素 pitch | 同 | ✅ |
| 数据行 | `tr.astryx-table-row[data-parity=odd\|even]`（striped 时 + `data-striped="striped"`） | 同（children 模式不输出 parity） | ✅ |
| 窗口化数据行 | 固定 `height`、`data-table-logical-index`、`data-table-final-row`、`aria-rowindex = headerRowCount + rowIndex + 1` | 同 | ✅ |
| 窗口化 gap 行 | `<tr aria-hidden="true"><td colspan=N style="height:…;padding:0;border-width:0;line-height:0"/></tr>` | 形态同（spacer 高度 = 未挂载行数 × pitch）；落点为 ADR-4：`astryx-table__row-spacer` 类规则携带 padding/border-width/line-height，高度经内联 `--astryx-table-row-spacer-height` 变量 | ✅ |
| 未挂载列 spacer | `<td aria-hidden="true">`：`width/min-width/max-width` = 段宽、`padding:0`、`border-width:0` | 形态同（表头与每个 body 行列布局一致）；落点为 ADR-4：`astryx-table__column-spacer` 类 + 内联三变量 `--astryx-table-column-spacer-width/-min-width/-max-width`（计数与上游动态 stylex 一致） | ✅ |
| 空状态行 | `<tr><td colspan="N">…EmptyState…</td></tr>` | 同（列窗口化时 N = 窗口化后 cell 数） | ✅ |
| `aria-rowindex` | body 行 1-based（`rowIndexStart` 起） | 同 | ✅ |
| `aria-sort` | 排序插件在已排序 `<th>` 上输出 `ascending`/`descending` | 同（`useTableSortable`） | ✅（插件级单测） |
| `aria-selected` | 选择插件在选中 `<tr>` 上输出 `true` + `data-selected="selected"` | 同（声明式；官方 ref 回写仅客户端） | ✅（插件级单测） |
| 单元格内容 | 默认 `String(item[key])`；truncate 模式包 `<Text type="body" maxLines=1>` | 同（窗口化准入后默认 truncate） | ✅ |
| 消费方 attrs | `class/style/id/aria-*/data-*` 落 `<table>`；`aria-label` 同时命名滚动区域 | 同 | ✅ |

### 键盘对照

| 场景 | 官方 | Vue | 结论 |
| --- | --- | --- | --- |
| 横向滚动 | 滚动区域可滚动时 Tab 进入，方向键滚动原生行为 | 同（原生 scroll 容器 + tabindex） | ✅ |
| 排序控件 | Button 语义（Enter/Space 触发） | 同（Button 组件） | ✅ |
| 选择复选框 | 原生 checkbox（Space 切换） | 同（CheckboxInput） | ✅ |
| 窗口化焦点保留 | 保留窗口之外的聚焦项，删除聚焦项后将丢失的焦点交还视口 | 行列共用焦点保留和归还，跟踪实际控件和迁移到浮层的焦点；列 opener 经 pointerdown/contextmenu 记录，无关联 Layer 焦点回落 opener 列 | ✅（jsdom 回归）；真实浏览器 Layer 联动待验收 |

## 2. 样式（L3）

0.7.23 复核时移除了 516 条没有渲染目标的 `__vendor-*` 规则，并逐项核查原有的 29 个声明占位警告。

- 列宽调整和筛选按钮的样式原本在两个子目录组件中，现集中在 `table-plugin-controls.css`，由 Table 直接引入。拖动期间，手柄通过内联变量控制提示线的宽度和颜色。排序、筛选和调整列宽依旧由各插件通过 `xstyle` 允许表头控件超出单元格。
- 固定列的层级、底色和裁切改由固定列属性选择器设置，偏移按列宽计算。行滑动时，数据和展开面板单元格的边框变透明，脚本同时保留官方对应用内联边框的覆盖。
- 补齐了容器非首尾角的默认半径、无限滚动区域的 grid 布局、固定列边缘阴影的双向位移、分组和展开箭头在减少动态效果时的过渡时长。Chromium 实测拖动时提示线从 1px 增至 2px，筛选弹层宽 240px，固定列阴影在 RTL 下反向移动，减少动态效果时箭头过渡时长为 0s。
- 六个动态值中，行间隔、固定行高和列间隔分别由 `--astryx-table-row-spacer-height`、`--astryx-table-fixed-row-height` 和 `--astryx-table-column-spacer-width` 传入。行状态图标的颜色、状态点的背景色和树的缩进由插件按行设置。

## 3. 行为

- data / children 两模式、列自动生成、列宽（pixel/proportional/60px 地板/table min-width）、
  density、dividers、striped、hover、verticalAlign、textOverflow、emptyState（默认/false/自定义）、
  aria 行索引、插件 transform 管线：**已实现**。
- selection：注入复选框列（`__xds_selection`，36px）、表头全选（indeterminate）、行
  `aria-selected` / `data-selected` / 选中底色；`useTableSelectionState` 保留
  「不可操作但已选中」键；选择列通过 `registerFixedHeightColumn` 准入行窗口化。
- sort：单列循环 ascending→descending→unsorted、Shift 多列、`aria-sort`、排序优先级。
- pagination：`paginateData` 保留数据切片，分页控件使用共享 Pagination 和页大小 Selector。
- **窗口化（virtualization）**：见 §3.1；其余插件见 §5。

### 3.1 行/列窗口化

行、列窗口化使用固定版公开类型品牌。Vue 可读取固定版的行几何和列宽，也可继续读取已经生成的 Vue 行能力。新行能力使用固定版的共享符号。Vue 生成的列能力保留独立运行时符号，由 Vue Table 持有列渲染逻辑。已完成静态声明核对，运行时待验收。

官方语义（`useTableWindow` / `useTableColumnWindow` / `useListWindow` / `tableRuntime`）
逐项对齐，Vue 侧实现在 `components/Table/windowing/`：

1. **准入**：data 模式 + Table 自带滚动容器 + `rowModel === 'flat'` + 显式唯一 `idKey`（规范身份）+ 非显式
   `textOverflow="wrap"` + 每列固定高度准入（默认渲染器 / `registerFixedHeightColumn`）；
   行窗口化还要求未传 `rowIndexStart` / `rowCount`、行几何正有限；列窗口化还要求首帧
   宽度正有限、表格 `min-width` 不宽于列地板。不满足 → **全量渲染**（无窗口化 DOM）。
2. **行窗口**：`calculateListWindow`（首可见行 ±4 overscan；gap 高度 = 行数 × pitch）；
   已挂载行固定高度 + `data-table-logical-index` / `data-table-final-row`；
   `aria-rowindex = headerRowCount + rowIndex + 1`；表头 `aria-rowindex=1`；
   `<table aria-rowcount = headerRowCount + 全表行数>`。
3. **列窗口**：pitch = 最小宽度列宽（`resolveColumnFloorWidths`，与固定列偏移同源）；
   固定列段（stickyColumns 通过 `registerPinnedColumnRuns` 声明）始终挂载；未挂载列
   渲染水平 spacer cell；已挂载 cell `aria-colindex`、`<table aria-colcount>`；
   表格按最小宽度渲染，已挂载列用像素 pitch。
4. **滚动同步**：共享 `useScrollableArea` 每次测量/滚动后向
   `scrollGeometrySubscriptions` 发布失效；Table 在**同一 viewport** 上订阅并维护几何
   快照（无第二个 scroll 监听器）。滚动只更新 offset；尺寸/字体/外层变化重读全部几何。
5. **锚定**：数据、实测行高、列重排或列宽变化后，使用首可见行列的 key 和条目内比例重算 `scrollTop` 和逻辑 `scrollLeft`。列锚定使用变更前后的固定列区间，RTL 写入对应的物理方向。普通滚动保持原生位置。
6. **焦点保留**：聚焦行 / 聚焦列在窗口外时作为独立保留区间挂载（官方 focus island 语义）。
   2026-11-28 对齐明细：
   - 行岛：焦点离开文档（`relatedTarget == null` 且文档失焦）不清岛；在表内行间/表外迁移按
     官方 row blur 语义清除或跟随。jsdom 回归覆盖「聚焦行滚出窗口仍挂载、blur 后卸载」。
   - 列岛：焦点落在表格内但非任何 cell（或 aria-hidden spacer cell）时**保留**现状；
     焦点进入固定列时清岛（固定列恒挂载）；焦点进入 cell 打开的 Layer 时归属 opener 列，
     opener 由 focus / `pointerdown` / `contextmenu` 三者记录（官方 `onOpenerInput`），
     无 aria/anchor 关联可解析时回落最后 opener key。jsdom 回归覆盖「聚焦列滚出保留、
     焦点进入他列释放、pointerdown 后无关联 Layer 仍保留 opener 列」。
   - viewport 更换/断开时在 microtask 里 `releaseTemporaryFocus`（官方 `tableRuntime.setViewport`），
     防止焦点岛交还焦点留下的临时 `tabindex=-1` 泄漏成永久 tab stop。
7. **实测与降级诊断**：共同行高与声明值不同时按实测行高重新规划。挂载行高度不一致、单元格内容溢出、行号裁切或浏览器无法承载预估总高度时，全量渲染。跨列单元格触发列窗口化降级。各路径输出对应开发期诊断并缓存已核对的挂载行。
8. **逻辑位置渲染器**（2026-11-28 对齐）：行窗口化时注册过 `registerFixedHeightColumn` 逻辑渲染器的
   列（行号列）忽略 `renderCell` / data lookup，直接按 Table 逻辑行位置渲染
   （官方 `TableBodyCell` 的 `hasLogicalPosition` 分支）。rowIndex 插件架构随之对齐官方：
   `renderCell` 负责非窗口化的 lookup/positions 渲染，`transformBodyCell` 只记录 positions，
   不再使用 Vue `content` 扩展覆盖。lookup 未命中渲染 `null`（空 cell）。
9. **逻辑位置列宽按列索引键控**（2026-11-28 对齐）：官方 `logicalPositionWidths` 是
   `ReadonlyMap<number, number>`——重列序后宽度留在原位置而不是跟随列 key；
   字体/ padding 指标缓存同样按索引。测量失败（无 canvas）时该位置本轮无宽度条目，
   不回落旧值（此前 Vue 按列 key 键控并保留旧值）。

SSR 和 hydration 首帧按 `initialViewportHeight` / `initialViewportWidth` 规划行列窗口。挂载后接管实测几何，无布局时回退全量渲染。

键盘通过原生滚动区域及单元格内控件访问表格。焦点岛按数据 key 保留行列，焦点进入有可识别锚点或显式触发关系的 Layer 时保留打开者。

窗口化时依据已渲染行号的字形、字距与边框，从 canvas 测量最后一行号码并扩展列宽。
固定列偏移包含行号列额外宽度。

## 4. 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 挂载后无布局时全量渲染 | 元素尺寸为零时使用无布局降级 | 首帧 SSR 已按声明尺寸规划 |
| `dividers` / `verticalAlign` / `textOverflow` 在 `<table>` 上加内部修饰类 | 官方用 StyleX 条件类表达，无 data-* 可反射；Vue 需要后代选择器锚点 | 内部类被 L2 忽略；主题覆写面不变 |
| 插件 `content` 字段（BodyCellRenderProps 扩展） | 官方插件用 `TableRowContext` + `registerFixedHeightColumn` 等私有机制注入内容；Vue 管线用显式 `content` 等价表达 | 仅影响自研/移植插件，DOM 契约不变 |
| 选择行底色写在 transform 的 `htmlProps.style` | 官方用 ref 命令式写 DOM；Vue 声明式输出使 SSR/客户端一致 | 首帧即带底色（官方首帧后写入） |
| `emptyState` prop 运行时类型排除 `false` 字面量 | Vue 会把含 `false` 的 union prop 推断为 Boolean，缺省被强制转 false | 传 `false` 行为不变；类型文档已说明 |
| `sharedRealm` → 模块级 WeakMap/单例 | `utils/sharedRealm` 未移植（官方用于同页多份 Core 副本共享状态） | 单份 `@syntrofic/core` 行为一致；同页两份副本各自持有能力/几何订阅状态 |

## 5. 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md）

1. 窗口化的行高接管、降级与 RTL 锚定已按源码接入，真实布局及焦点岛待核验。spacer 行保持 `aria-hidden`。
2. 滚动区域：粗指针渐隐已支持共享 inset/length 变量、RTL、键盘焦点和强制颜色门控；固定列对应边缘由阴影提示，关闭该侧渐隐。
3. 插件样式已接入实际控件，动态值及浏览器检查见 §2。
4. selection：数据行独立订阅选择快照。使用稳定插件和响应式配置时，选择变化只更新涉及的行与全选控件。调用方重建插件对象时，Vue 仍重新应用插件。
5. sort：使用主题 `table-sort-indicator`、表头 IconButton、可读排序优先级、懒求值菜单；多列 Shift 切换保留既有优先顺序，after 保留为相邻槽。
6. pagination：复用 Pagination 及其页大小 Selector。分页控件位于滚动容器外，支持 pages/count/compact/dots、上方和下方定位、已知及游标总数；双分页有分别命名的导航地标。2026-11-26 对齐：`variant='none'` 不再早退（官方仍渲染 wrapper + `<nav>`，内容由 Pagination 决定）；`totalItems/totalPages <= 0` 由 Pagination 自身守卫（官方 plugin 层不挡）；移除 Vue 额外加的 VisuallyHidden 页码播报（官方无此元素，播报走 Pagination 的 `useAnnounce`）。
7. columnResize：已接分隔符、拖拽、键盘、多列联动和滚动提示门控。
8. stickyColumns：窗口化固定段接入滚动、共享 resize 订阅及 RTL 边缘阴影。每侧仅末端固定列绘制阴影。固定列以伪元素重绘行底色和折叠分隔线。
9. groupedRows：真实跨列表头、可访问折叠按钮、固定标题及自定义内容已接入。合成标题使用专用标记，通用字段读取返回空字符串。tree 支持可延迟加载的行、全树展开、祖先循环保护和独立的同级排序。原生披露按钮随 DOM 变化更新直接子行 ID 引用。rowExpansion 使用官方列键、可访问列标题、空白行名回退、RTL 菜单图标、主题图标、可选行点击、面板配色和真实 colspan。展开与收起已接 animatedLayout。详情面板入场，收起后相邻行回移，滚动容器暂时保留收起高度。列分隔线模式即时更新。减少动态效果时取消位移动画，粗指针开启使用淡入。数据行独立订阅展开状态，面板继承展开行生效的下边缘。滑动期间临时接管折叠边缘，包括相邻行和行组的分隔线。
   详情行在共享布局批次中读取折叠边，开始滑动后仅跟踪实际移动的行，按它们的完成信号撤销临时分隔线和高度占位。
10. infiniteScroll：使用 IntersectionObserver 观察哨兵，保留手动加载命令。请求进行中去重，失败暂停自动重试，数据耗尽后将焦点交还滚动区域。还有更多数据时，窗口化表格使用未知总行数的 ARIA 标志。
11. filtering：已接弹层 Apply/Reset 和内嵌即时筛选，并返回可供 PowerSearch 使用的类型化筛选项。2026-11-26 对齐：`searchConfig` 改为必填（官方 `UseTableFilteringConfig` 要求；0.7.23 采用完整 `PowerSearchConfig`），删除多余的 `position` 字段（官方无此配置）。
12. contextMenuActions：表头和正文单元格均已接入 ContextMenu，支持分组和延后求值。正文触发器承接整格和密度内边距，表头触发器以内层静态定位让单元格接管光标锚点与列宽手柄。实际右键覆盖与粘滞列联动待浏览器验收。
13. `transformTableContext` 与自定义 `scrollWrapper` 已接线。插件 `renderState` 已订阅，加载期间暂停空占位。
14. `useBaseTablePlugins`：2026-11-26 补齐官方两件套——合并结果经 `internByIdentity` 寄存（同元素同序返回同一数组，React 丢弃的渲染也不会留下第二份）；并按数组身份去重的 dev `validatePlugin` 警告（未知键 / transform 非函数 / 空插件）。

## 5.1 2026-11-26 残余对齐（插件钩子 / 类型 / 严格模式）

本轮逐项核对 15 个插件钩子与共享类型的公开面（`useTableSelection(State)`、`useTableSortable(State)`、
`useTablePagination`、`useTableColumnSettings(State)`、`useTableColumnResize`、`useTableStickyColumns`、
`useTableGroupedRows`、`useTableRowIndex`、`useTableInfiniteScroll`、`useTableRowStatus`、`useTableRowExpansion`、
`useTableTreeData`、`useTableFiltering`、`useBaseTablePlugins`），实修如下：

1. **selection：补 `.astryx-table__selection-cell` 居中规则**（官方 `selectionColumnStyles.center`：
   `display:flex;align-items:center;justify-content:center`）。此前类名存在但无规则，复选框不居中。
2. **pagination：wrapper 去掉多余的 `data-align` 属性与内联样式**（官方无此属性；样式是静态 StyleX 类）。
   对齐/侧向 margin 迁为内部修饰类（`astryx-table__pagination--align-*` / `--above` / `--below`，L2 忽略）
   + `@layer astryx-base` 规则，恢复主题可覆写性（内联样式优先级过高，主题压不住）。
3. **`applyPlugins` 补 `devError` 上报**：官方插件 transform 抛错时输出
   `Table: Plugin at index N threw in transform:`（生产也输出），此前 Vue 侧静默吞错。
4. **严格模式类型修复（24 → 0）**：仓库 tsconfig 开 `noUncheckedIndexedAccess`（官方未开），
   `rowDivider.ts` 的六元候选数组与 `strength` 改为显式 tuple 类型、`TableColumnResizeHandle.vue` 的
   快照索引访问按构造不变量加非空断言、`TableExpansionPanelCell` 的三元平行数组改 tuple、
   `columnResize.ts` 的函数式 ref 参数放宽为 `MergedRefValue<Element>` 并以 `instanceof Element` 收窄、
   `selection.ts` 全选表头组件对象按 normalizeContent 内部契约断言为 `VNodeChild`。全部为类型层对齐，
   运行时行为不变。
5. **测试基础设施**：`Table.virtualization.test.ts` 的 `getComputedStyle` mock 改为代理真实
   `CSSStyleDeclaration`（只覆盖 overflow/writing-mode/direction/display 少量属性，其余含
   `getPropertyValue` 透传）。此前裸对象 mock 缺 `getPropertyValue`，泄漏进 `rowDivider`/`stickyColumns`
   的 rAF 回调造成 3 个 unhandled errors（测试本身全绿但进程退出码 1）。
6. **`TableRenderContext.viewport` 类型收紧**：`unknown` → `Readonly<Ref<HTMLDivElement | null>>`
   （官方 `React.RefObject<HTMLDivElement | null>`，`RefObject.current` 只读 ≡ 只读 Ref）。
   此前 `unknown` 是真实类型弱化，消费方必须盲 cast；`ReactNode → unknown` 的登记适配只覆盖
   内容类型，不覆盖 ref。`Table.vue` 赋值端保留一次 cast（`useScrollableArea` 共享类型为
   `HTMLElement`，实际元素恒为 div）。

核对结论（无偏差）：sortable 单击循环 / Shift 多列 / `aria-sort` / 优先级序号与官方逐项一致；
pagination 两个早退（`position='none'`、单页无更多）与官方一致；selection 的全选冻结语义
（不可操作但已选中键保留）、indeterminate 边界与官方一致；columnSettings/filtering/tree/
groupedRows/rowIndex/infiniteScroll/rowStatus/rowExpansion/stickyColumns/columnResize 的
config 字段与官方 `.d.ts` 逐字段一致。

仍为已登记适配（不变）：`MaybeRefOrGetter` 响应式配置、`ReadonlySet`/`ReadonlyArray` 入参放宽
（输入位置变宽，不收窄）、`TableRenderContext` 额外可选字段 `isLoadingAdmitted`/`hasBlockViewport`
（官方经私有 `TableRuntimeContext` 传递同义信息，Vue 侧挂在 render context 上）、
`viewport` 为 Vue Ref（官方 `React.RefObject`）、`transformTableContext` 的内容类型。

## 5.2 2026-11-28 窗口化 / 焦点 / 逻辑位置对齐

本轮对照官方 `useTableWindow`（593 行）、`useTableColumnWindow`（284 行）、`useListWindow` /
`useInlineListWindow` / `useListFocusIsland` / `tableRuntime` / `useTableRowIndex` 逐行复核，
实修四处真实缺口：

1. **rowIndex 逻辑位置渲染器真正生效**：此前 Vue 行号列只靠插件 `content` 扩展渲染，
   窗口化行仍按 data lookup 编号；官方窗口化行由 `getLogicalPositionRenderer` 接管，
   忽略 lookup 直接渲染 `logicalIndex + 1`（`startFrom !== 1` 本来就不准入窗口化）。
   现在 `renderBodyCell` 在行窗口化时优先使用逻辑位置渲染器，rowIndex 插件架构与官方逐行对应
   （`renderCell` lookup + positions WeakMap 记录，lookup 未命中返回 `null`）。
   回归：窗口化行号忽略反转 lookup 渲染 1；非窗口化按 lookup 渲染 100/99/98；未命中无行号节点。
2. **逻辑位置宽度按列索引键控**：`measureLogicalPositionWidths` / `withLogicalPositionWidths` /
   验证管线从列 key 改为列索引（官方 `ReadonlyMap<number, number>`），重列序后宽度留在原位置；
   指标缓存只在 cell 在场时写入，测量失败不保留旧值。
3. **viewport 断开释放临时焦点**：`useTableGeometry` 在 viewport 更换/卸载时按官方
   `tableRuntime.setViewport` 语义于 microtask 里 `releaseTemporaryFocus`（仅当元素已断开）。
4. **列焦点岛 opener 语义**：新增 `pointerdown` / `contextmenu` opener 记录（官方 `onOpenerInput`）；
   焦点落在表格内非 cell 目标时保留现状而不是清岛；焦点进入固定列时清岛；
   Layer 焦点所有权无法解析时回落最后 opener key。`useWindowFocusIsland` 重构为
   位置感知的 resolver（`PRESERVE_WINDOW_FOCUS` / inside / owner / inLayer），
   行岛行为保持不变（容器内非行目标清岛，与官方 row blur 的 containment 语义一致）。

核对后确认**无偏差**的窗口化语义（此前已实现，本轮逐行复验）：`calculateListWindow` /
`createListWindowSegments` / `reconcileListAnchor` 数学层逐行一致；行锚定的负 offset
（表头内距离）不按 pitch 缩放、列锚定按变更前后 pinned inset 换算；spacer 行/列 DOM 与
aria 契约；`countPinnedRuns` 重叠归 start；验证状态机（checkedRows WeakSet、layoutRevision
重置、pitch 实测接管、违规降级）；列宽 pixel pitch 与 `widthStyle` 被插件 style 覆盖的合并顺序。
行焦点的「容器内非行目标清岛」与官方 row blur containment 一致；列焦点改用 document 级
focusin/focusout 捕获是 React 合成事件（portal 冒泡）的 Vue 等价适配，已登记。

仍为浏览器验证项：真实 Layer（Menu/Dialog）打开时行列岛保留的端到端联动、RTL 列锚定写入、
canvas 行号测宽在真实字体下的像素精度、focus 交还视口后的滚动位置（preventScroll）。

## 6. 验收命令

```bash
export PATH="$PWD/.tools/node/bin:$PATH"  # 仓库自带 Node（scripts/setup-node.sh 安装）
node_modules/.bin/vitest run packages/core/src/components/Table packages/core/src/components/ScrollableArea  # 88 tests ✅（Table 目录 74）
node scripts/parity/parity-css.mjs Table TableBody TableCell TableFooter TableHeader TableHeaderCell TableRow TableSelectionToolbar  # 0 ❌
node scripts/parity/parity-dom.mjs  Table TableBody TableCell TableFooter TableHeader TableHeaderCell TableRow TableSelectionToolbar  # 75/75 ✅
node scripts/audit-contract.mjs
```

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- 条带：去掉 `[data-parity='even']` 无条件规则；非窗口化行只用官方 `:nth-child(even of :not([data-expansion-panel]))`（且 `:not([data-table-logical-index])`），窗口化行按官方 `logicalStripedRowStyles` 由 TableRow 计算 `astryx-table-row--logical-striped`（logicalIndex % 2 === 1）。
- 滑行分隔线：`[data-astryx-row-gliding]` / `[data-astryx-cell-gliding='line']::after` 规则挂到 `.astryx-table-row` / `.astryx-table-cell` 自身（官方 `glidingDividerStyles.row/.cell` 是 TableRow/TableCell 的 StyleX 条件类）。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
