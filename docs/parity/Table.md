# Table 一致性报告

- 官方来源：`packages/core/src/Table/Table.tsx`（456 行）+ `BaseTable.tsx`（1324 行）
  + `columnUtils.ts`（430 行）+ `plugins/*`（约 11900 行）+ `Table.doc.mjs`
  + 窗口化依赖：`plugins/virtualization/*`（1186 行）、`src/virtualization/*`（1041 行）、
  `tableColumnWindowing.ts`（181）、`tableColumnAdmission.ts`（70）、`tableRuntime.ts`（224）
- Vue 实现：`packages/core/src/components/Table/`（8 组件 + 插件 + 列工具 + `windowing/`）
- 共享 composable：`packages/core/src/composables/useScrollableArea.ts` +
  `scrollGeometry.ts` + `scrollGeometrySubscriptions.ts` + `scrollOwnerRegistry.ts`
  （与 ScrollableArea 共用，Table 内**无本地滚动几何副本**）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（含行/列窗口化；jsdom 全量 fallback 显式策略）**
- i18n：已接线（无 Provider 时英文回退，DOM 不变）。Table 本体 2 key：`@astryx.table.label`
  （滚动区域默认名）与 `@astryx.table.noData`（默认空状态标题）；选择插件 3 key；
  其余插件 8 key。`TableSelectionToolbar` 见其独立报告。
- 覆盖：Table 29 fixtures（data 模式 24 + children 模式 4 + 无数据 1）；
  全家桶合计 75 fixtures；单测 71 例（含 12 例窗口化）；8/8 组件 parity-dom 通过。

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
| 窗口化 gap 行 | `<tr aria-hidden="true"><td colspan=N style="height:…;padding:0;border-width:0;line-height:0"/></tr>` | 同（spacer 高度 = 未挂载行数 × pitch） | ✅ |
| 未挂载列 spacer | `<td aria-hidden="true">`：`width/min-width/max-width` = 段宽、`padding:0`、`border-width:0` | 同（表头与每个 body 行列布局一致） | ✅ |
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
| 窗口化焦点保留 | 保留窗口之外的聚焦项，删除聚焦项后将丢失的焦点交还视口 | 行列共用焦点保留和归还，跟踪实际控件和迁移到浮层的焦点 | 源码已接，浏览器待验收 |

## 2. 样式（L3）

`parity:css`：131 style keys，**0 ❌ / 0 多余属性 / ✅ 44 / ⚠️ 87**：

- 87 条 ⚠️ 中 84 条是**声明面占位**（未渲染插件的 style key 以 `astryx-table__vendor-*`
  选择器声明级 vendor，供声明级校验与主题覆写面保留）；随插件移植逐步迁为真实选择器。
- 窗口化的两个官方 style key 已从占位迁为真实规则：
  `scrollWrapperStyles.blockViewport`（`--_table-bleed-block-start/end`、`height`、`min-height`）
  与 `TableColumnWindow.styles.spacer`（width/min-width/max-width/padding/border-width，
  由列 spacer 内联样式产出，声明集合与官方一致）。
- 其余值差异：`content: ""`（StyleX 归一化形态）与 ADR-4 动态值变量间接，均已登记。
- 声明面覆盖含**未移植插件**的 style keys；随插件移植逐步迁移为真实选择器。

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
7. **实测与降级诊断**：共同行高与声明值不同时按实测行高重新规划。挂载行高度不一致、单元格内容溢出、行号裁切或浏览器无法承载预估总高度时，全量渲染。跨列单元格触发列窗口化降级。各路径输出对应开发期诊断并缓存已核对的挂载行。

SSR 和 hydration 首帧按 `initialViewportHeight` / `initialViewportWidth` 规划行列窗口。挂载后接管实测几何，无布局时回退全量渲染。

键盘通过原生滚动区域及单元格内控件访问表格。焦点岛按数据 key 保留行列，焦点进入有可识别锚点或显式触发关系的 Layer 时保留打开者。

窗口化时依据已渲染行号的字形、字距与边框，从 canvas 测量最后一行号码并扩展列宽。
固定列偏移包含行号列额外宽度。上述新接线已落盘，尚无本轮验证结果。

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
3. 插件样式：`__vendor-*` 声明级 vendor（见 §2），插件渲染 DOM 后应迁移。
4. selection：数据行独立订阅选择快照。使用稳定插件和响应式配置时，选择变化只更新涉及的行与全选控件。调用方重建插件对象时，Vue 仍重新应用插件。
5. sort：使用主题 `table-sort-indicator`、原生表头按钮、可读排序优先级、懒求值菜单；多列 Shift 切换保留既有优先顺序，after 保留为相邻槽。
6. pagination：复用 Pagination 及其页大小 Selector。分页控件位于滚动容器外，支持 pages/count/compact/dots、上方和下方定位、已知及游标总数；双分页有分别命名的导航地标和一个页码播报区。
7. columnResize：已接分隔符、拖拽、键盘、多列联动和滚动提示门控。
8. stickyColumns：窗口化固定段接入滚动、共享 resize 订阅及 RTL 边缘阴影。每侧仅末端固定列绘制阴影。固定列以伪元素重绘行底色和折叠分隔线。
9. groupedRows：真实跨列表头、可访问折叠按钮、固定标题及自定义内容已接入。合成标题使用专用标记，通用字段读取返回空字符串。tree 支持可延迟加载的行、全树展开、祖先循环保护和独立的同级排序。原生披露按钮随 DOM 变化更新直接子行 ID 引用。rowExpansion 使用官方列键、可访问列标题、空白行名回退、RTL 菜单图标、主题图标、可选行点击、面板配色和真实 colspan。展开与收起已接 animatedLayout。详情面板入场，收起后相邻行回移，滚动容器暂时保留收起高度。列分隔线模式即时更新。减少动态效果时取消位移动画，粗指针开启使用淡入。数据行独立订阅展开状态，面板继承展开行生效的下边缘。滑动期间临时接管折叠边缘，包括相邻行和行组的分隔线。
   详情行在共享布局批次中读取折叠边，开始滑动后仅跟踪实际移动的行，按它们的完成信号撤销临时分隔线和高度占位。
10. infiniteScroll：使用 IntersectionObserver 观察哨兵，保留手动加载命令。请求进行中去重，失败暂停自动重试，数据耗尽后将焦点交还滚动区域。还有更多数据时，窗口化表格使用未知总行数的 ARIA 标志。
11. filtering：已接弹层 Apply/Reset 和内嵌即时筛选，并返回可供 PowerSearch 使用的类型化筛选项。
12. contextMenuActions：表头和正文单元格均已接入 ContextMenu，支持分组和延后求值。正文触发器承接整格和密度内边距，表头触发器以内层静态定位让单元格接管光标锚点与列宽手柄。实际右键覆盖与粘滞列联动待浏览器验收。
13. `transformTableContext` 与自定义 `scrollWrapper` 已接线。插件 `renderState` 已订阅，加载期间暂停空占位。

## 6. 验收命令

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Table packages/core/src/components/ScrollableArea  # 71 tests ✅
node scripts/parity/parity-css.mjs Table TableBody TableCell TableFooter TableHeader TableHeaderCell TableRow TableSelectionToolbar  # 0 ❌
node scripts/parity/parity-dom.mjs  Table TableBody TableCell TableFooter TableHeader TableHeaderCell TableRow TableSelectionToolbar  # 75/75 ✅
node scripts/audit-contract.mjs
```
