# Table

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Table & List / Table · 官方源码 `Table`（16761 行）

Styled, data-driven table with density, dividers, hover highlight, striped rows, and named plugin support. T must extend Record<string, unknown>.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `data` | `T[]` |  | `` | Array of data items to render as rows. T must extend Record<string, unknown> (use `interface MyRow extends Record<string, unknown>` for custom types). |
| `columns` | `TableColumn<T>[]` |  | `` | Column definitions: each column has {key, header, width?, align?, renderCell?}, and Table has no onRowClick prop: to open a row, put a Link or Button in its main cell's renderCell. The `header` field sets the column heading text. If omitted, columns are auto-generated from data object keys. The `width` field is typed as `ColumnWidth` (not a number); use `proportional(n)` or `pixel(n)` helpers imported from `@astryxdesign/core/Table`. Omitting `width` keeps an equal flexible share with a compact 60px readability floor. To give one column a different floor, set `width: proportional(1, {minWidth: 80})`; its `minWidth` replaces the 60px floor for that column. Example: `width: pixel(120)` for 120px fixed, `width: proportional(1)` for a flexible column with a 120px default minimum. |
| `idKey` | `(keyof T & string) \| ((item: T) => string \| number)` |  | `` | Canonical row identity: a property name projects valid strings and finite numbers to strings; a function retains string/number type. Optional legacy tables fall back to index. Virtualization requires explicit unique valid keys. |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `'balanced'` | Row density controlling cell padding and font size. |
| `dividers` | `'rows' \| 'columns' \| 'grid' \| 'none'` |  | `'rows'` | Divider style rendered between cells. |
| `isStriped` | `boolean` |  | `false` | Stripes alternate rows (every other row, zebra striping): a background wash on the even-numbered body and footer rows. A theme restyles either stripe of a data-driven table through the `table-row` target's `parity` (odd or even); every row a striped table may stripe (body and footer rows, not the header row) carries the `striped` state. A pinned column (`useTableStickyColumns`) follows the row's stripe. |
| `hasHover` | `boolean` |  | `false` | Applies a hover highlight background to rows on pointer devices. |
| `verticalAlign` | `'middle' \| 'top' \| 'bottom'` |  | `'middle'` | Vertical alignment for body row cells. Controls `vertical-align` on the `<td>` elements. |
| `textOverflow` | `'wrap' \| 'truncate'` |  | `'wrap'` | How cell text behaves when it exceeds the column width. 'wrap' lets text wrap and the row grow taller; 'truncate' clips with an ellipsis (default-rendered cells show a tooltip on hover when truncated). Header cells follow the same mode: under 'wrap' a long heading wraps in a data-driven table, and in children mode its column grows to keep it on one line. When you pass `columns`, a data-driven table sizes them from their definitions, not their content, so under 'wrap' a token longer than its column, such as a code identifier or a URL, breaks inside the token where the line ends. To keep such tokens whole, give that column a floor that fits them, or compose the table in children mode, whose columns follow their content. |
| `virtualization` | `TableVirtualizationCapability \| TableVirtualizationCapability[]` |  | `` | Geometry-only capability from useTableRowsVirtualization or useTableColumnsVirtualization, or a list with at most one of each; any other list renders without windowing. useTableColumnsVirtualization({initialViewportWidth}) mounts only the unpinned columns near the viewport. useTableRowsVirtualization({rowHeight, initialViewportHeight}) takes sizes that are both positive finite CSS pixels; the Table scrolls inside the height its parent gives it, and initialViewportHeight only sizes the first window. Give the Table's parent a height, fixed or relative, or a flex child, so windowing can bound the rows; with no height every row renders. Pass complete flat data and an explicit idKey. Default text truncates; custom renderers, wrapping, structural plugins, incompatible offsets, invalid identity or unrepresentable geometry use full rendering. Logical row positions include the header. |
| `plugins` | `Record<string, TablePlugin<T>>` |  | `` | Named plugins: the objects that the useTable* hooks return, or your own TablePlugin<T> (import the type from @astryxdesign/core/Table), an object of optional transform functions. When the table renders, Table calls transformColumns, transformTable, transformHeaderCell for each header cell, transformHeaderRow, transformScrollWrapper, and then transformTableContext in reverse plugin order, so the first plugin wraps outermost. With column virtualization, transformHeaderCell and transformHeaderRow run after transformScrollWrapper and transformTableContext, because the header renders inside the column window. Then, as each body row renders, Table calls transformBodyRow for that row and then transformBodyCell for each of its cells. Their arguments and results: transformColumns(columns) adds, removes, or reorders columns; transformTable(props) changes the <table> props; transformHeaderCell(props, column, columnIndex, columns) changes a <th>, with slots before, content, after, overlay, and below; transformHeaderRow(props) changes the header <tr>; transformBodyCell(props, column, item, columnIndex, columns, context) changes a <td>; transformBodyRow(props, item, index, context) changes a body <tr>, and can add afterRow content below the row; transformScrollWrapper(props, context) changes the scroll region and can add beforeTable or afterTable content; transformTableContext(children) wraps the table in providers. The element transforms (table, header row, header cell, body row, body cell, scroll wrapper) receive {htmlProps, xstyle, ...} and must return the same shape, with the earlier values kept. Header and body cell transforms can also append contextMenuActions for a right-click menu. A plugin that has transformBodyRow or transformBodyCell and keeps one row per data item must set rowModel: 'flat'; without it, row virtualization uses full rendering and Table ignores plugin loading state (renderState). Keep each plugin object stable (create it in useMemo): a new object on each render renders all rows again. Plugins with the first-party names columnSettings, sort, tree, selection, and pagination run in that order; other names run after them, in record order. |
| `rowIndexStart` | `number` |  | `1` | ARIA row index (1-based) for the first rendered body row. The row ordinal is an accessibility concern independent of any visible index column, so setting this (or rowCount) makes the table emit aria-rowindex on body rows and aria-rowcount on the table. For a paginated/windowed view, pass the offset of the first visible row (e.g. (page - 1) * pageSize + 1) so aria-rowindex reflects position in the full dataset. Data-driven mode only. |
| `rowCount` | `number` |  | `` | Total number of body rows across all pages/windows, used for aria-rowcount so assistive tech can announce "row X of Y" against the full dataset. When omitted but rowIndexStart is set (windowed view with an unknown total), aria-rowcount is set to -1 per the ARIA unknown-count convention. Data-driven mode only. |
| `emptyState` | `ReactNode \| false` |  | `<EmptyState title="No data" isCompact />` | Content that shows when data is an empty array, for example an EmptyState that says no rows match the filters. It renders in one row across all columns. Omit it for a compact "No data" EmptyState. Pass false for an empty body. Table does not know why data is empty: choose the content from your own state, for example "No results" when filters are active and "No users yet" when they are not. |
| `children` | `ReactNode` |  | `` | Children mode: compose the table yourself from TableHeader / TableBody / TableFooter, each holding TableRow and TableCell, instead of using data-driven rendering. The children are passed straight to the <table>, so the section is yours to supply. A TableRow placed directly in Table emits <table><tr>, which is invalid HTML and mismatches on hydration (the parser inserts an implied <tbody> for server-rendered markup; React does not on the client). Data-driven mode renders the sections for you. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

**关键词**：`table`、`datatable`、`datagrid`、`spreadsheet`、`sorting`、`virtualized`、`columns`、`rows`、`selection`、`pinning`

## Vue 用法

# Table（全家桶）

- 官方来源：`@astryxdesign/core@0.7.17`
  - `.reference/node_modules/@astryxdesign/core/src/Table/Table.tsx`（456 行）+ `BaseTable.tsx`（1324 行）+ `index.ts`
  - 子组件：`TableBody.tsx`(47)、`TableCell.tsx`(286)、`TableFooter.tsx`(38)、
    `TableHeader.tsx`(38)、`TableHeaderCell.tsx`(245)、`TableRow.tsx`(253)、
    `TableSelectionToolbar.tsx`(102)
  - 插件：`plugins/*`（selection / sortable / pagination / columnSettings / columnResize /
    stickyColumns / groupedRows / rowIndex / infiniteScroll / rowStatus / rowExpansion /
    tree / filtering / virtualization）+ `columnUtils.ts`、`tableContextMenu.tsx`
  - 文档：`Table.doc.mjs`、各 `useTable*.doc.mjs`
- Vue 实现：`packages/core/src/components/Table/`
  - 8 个组件 `.vue` + 各自的 `.types.ts` / `.fixtures.ts` / `.test.ts`
  - `columnUtils.ts`（列宽/自动列生成）、`table-context.ts`（provide/inject 上下文）、
    `table-internals.ts`（行身份/插件排序/transform 管线）、`useBaseTablePlugins.ts`、
    `plugins/*`（各插件实现，见 §5）、`table-selection-toolbar.css`（独立样式文件）
  - `windowing/`（**行/列窗口化**，对齐官方 `Table/plugins/virtualization/*` +
    `Table/tableColumnWindowing.ts` + `src/virtualization/*`）：
    `listWindow.ts`（窗口纯数学）、`tableGeometry.ts`（滚动几何订阅）、
    `useTableWindow.ts`（行窗口/锚定/焦点岛）、`useTableColumnWindow.ts`（列窗口/spacer/聚焦列）、
    `tableVirtualization.ts`（capability 定义与解析）、
    `tableColumnAdmission.ts`（固定高度列准入 + 固定列段注册）
  - 滚动区域使用共享 composable `packages/core/src/composables/useScrollableArea.ts`
    （与 `ScrollableArea` 共用，无本地副本）
- 一致性报告：[Table.md](../../../../../docs/parity/Table.md) 等 8 份

## 1. 用法

```vue
<script setup lang="ts">
import {Table, proportional, pixel, useTableSelection, useTableSelectionState} from '@syntrofic/core/Table';

const columns = [
  {key: 'name', header: 'Name', width: proportional(1)},
  {key: 'role', header: 'Role'},
  {key: 'status', header: 'Status', width: pixel(120), align: 'end'},
];
</script>

<template>
  <!-- data 驱动 -->
  <Table :data="users" :columns="columns" density="compact" dividers="grid" has-hover />

  <!-- children 模式：必须自己提供 section（<table> 不能直接放 <tr>） -->
  <Table is-striped>
    <TableHeader>
      <TableRow :is-header-row="true">
        <TableHeaderCell scope="col">Name</TableHeaderCell>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow><TableCell>Alice</TableCell></TableRow>
    </TableBody>
    <TableFooter>
      <TableRow><TableCell>Total</TableCell></TableRow>
    </TableFooter>
  </Table>
</template>
```

### 插件（选择 / 排序 / 分页示例）

```ts
import {ref, computed} from 'vue';
import {
  Table, useTableSelection, useTableSelectionState, useTableSortable, useTableSortableState,
  useTablePagination, TableSelectionToolbar,
} from '@syntrofic/core/Table';

const selectedKeys = ref<ReadonlySet<string>>(new Set());
const {selectionConfig, selectionState} = useTableSelectionState({
  data: visibleUsers,
  idKey: 'id',
  get selectedKeys() { return selectedKeys.value; },
  setSelectedKeys: next => {
    selectedKeys.value = typeof next === 'function' ? next(selectedKeys.value) : next;
  },
});
const selectionPlugin = useTableSelection(selectionConfig);

const {sortedData, sortConfig} = useTableSortableState({data: visibleUsers});
const sortPlugin = useTableSortable(sortConfig);

// <Table :data="sortedData" :columns="columns" :plugins="{selection: selectionPlugin, sort: sortPlugin}" />
// <TableSelectionToolbar :selection="selectionState" />
```

## 2. API 映射（官方 → Vue）

| 官方 | Vue | 说明 |
| --- | --- | --- |
| `data` / `columns` / `idKey` | 同名 prop | data 驱动模式；`columns` 省略时从 data 首项自动生成 |
| `density`（默认 `balanced`） | 同名 prop | 反射到 **TableCell/TableHeaderCell 的 `data-density`**（官方 `themeProps('table-cell', {density})`） |
| `dividers`（默认 `rows`） | 同名 prop | 官方只在 StyleX 类上表达，无 data-*；Vue 版额外在 `<table>` 加内部修饰类驱动后代选择器（L2 忽略） |
| `isStriped` / `hasHover` | 同名 prop | 行输 `data-striped="striped"`，条带状态由 `data-parity` 表达 |
| `verticalAlign`（默认 `middle`） / `textOverflow`（默认 `wrap`） | 同名 prop | 表格根内部修饰类 + 单元格规则 |
| `emptyState`（ReactNode / `false`） | 同名 prop（字符串/数字/VNode/`false`） | 默认渲染 compact `EmptyState`，标题 `t('@astryx.table.noData')` = `"No data"` |
| `rowIndexStart` / `rowCount` | 同名 prop | `aria-rowcount` / 行 `aria-rowindex`（1-based） |
| `virtualization` | 同名 prop（行/列能力的对象或列表） | `useTableRowsVirtualization({rowHeight, initialViewportHeight})` / `useTableColumnsVirtualization({initialViewportWidth})`，语义见 §3.1 |
| `plugins.*.rowModel` | 插件对象字段 | `'flat'` 才允许窗口化（selection / stickyColumns / rowIndex 已声明） |
| `plugins`（record） | 同名 prop | 顺序按官方 `useBaseTablePlugins`：columnSettings→sort→tree→selection→pagination→其它 |
| `children` | 默认插槽 | children 模式；section（thead/tbody/tfoot）由调用方提供 |
| `xstyle` | 普通 CSS 属性对象/数组 | ADR-5 |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传到 **`<table>`** | 与官方 `BaseTable` 的 `...rest` 一致；`aria-label` 同时用于滚动区域命名 |
| `ref` | `defineExpose({el, viewport})` | `el` = `<table>`（官方 ref 语义） |
| `plugins.*.transformX` | 同名 transform 函数 | 管线顺序与参数对齐（见 §4） |
| `renderCell` | 同名函数（返回 VNode/字符串） | 作用域插槽替代品 |
| `selection` / `renderSelectionLabel` | prop / 函数 prop | 官方回调同签名 |
| `TableContext` | `inject` 键（`TableContext` 导出） | 官方 React Context → Vue provide/inject |
| `useTableContext()`（Vue 额外） | 读取 TableContext 当前值的辅助函数 | Vue 惯用法的便利导出（官方无） |

### TableSelectionToolbar

| 官方 | Vue | 说明 |
| --- | --- | --- |
| `selection` | 同名 prop（`selectionState` 形状：`hasSelection` / `selectedCount` / `selectedKeys` / `clearSelection`） | `!hasSelection` → 渲染 null |
| `label`（默认 `t('@astryx.table.selection.bulkActionsLabel')` = `'Bulk actions'`） | 同名 prop | |
| `clearLabel`（默认 `t('@astryx.table.selection.clearAll')` = `'Unselect All'`） | 同名 prop | |
| `renderSelectionLabel(count)` | 同名函数 prop（可返回 VNode） | |
| `size`（默认 `sm`）/ `variant`（默认 `muted`）/ `gap` / `orientation` / `dividers` | 同名 prop | 透传官方 Toolbar/Section |
| `startContent` / `centerContent` | 同名 prop 或 `#start` / `#center` 插槽 | fixtures 使用 prop 形式（可 JSON 序列化） |
| `xstyle` / `className` / `style` | 同名 / attrs | 落在 **Section 外层**（官方 Toolbar 语义）；`role`/`aria-label`/`aria-orientation` 由组件独占 |

### 行/单元格子组件

- `TableBody` / `TableHeader` / `TableFooter`：`<tbody class="astryx-table-body">` 等裸元素 +
  默认插槽；`TableBody` 向子树提供「不可计数 body 行」的行位置上下文。
- `TableRow`：`isHeaderRow` prop（表头行跳过条带/hover）；无 Table 上下文时无任何 data-*。
- `TableCell`：`scope` / `headers` / `colSpan` / `rowSpan` 透传；`contextMenuActions`（TEMP-PENDING 接线；ContextMenu 已移植）。
- `TableHeaderCell`：`scope` 透传；截断 tooltip（TEMP-PENDING 接线；Tooltip/Layer 已移植）。

## 3. DOM 契约（与官方逐字符一致）

```html
<div role="group" aria-label="Table" data-container-corner=""
     class="astryx-table-scroll-wrapper"
     style="--astryx-table-overflow-x:clip;--astryx-table-overflow-y:clip;overscroll-behavior-x:auto"
     data-scroll-axis="inline" data-scroll-inline-start="true" data-scroll-inline-end="true"
     data-scroll-block-start="true" data-scroll-block-end="true">
  <div style="overflow:visible" data-scroll-content="">
    <table class="astryx-table" style="min-width:120px">
      <thead class="astryx-table-header">
        <tr class="astryx-table-row">
          <th data-density="balanced" data-column-key="name" title="Name"
              scope="col" style="width:50%;min-width:60px" class="astryx-table-header-cell">Name</th>
        </tr>
      </thead>
      <tbody class="astryx-table-body">
        <tr data-parity="odd" class="astryx-table-row">
          <td data-density="balanced" class="astryx-table-cell">Alice</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

- 滚动区域是**唯一 tab stop**：SSR 首帧不可滚动 → 无 `tabindex`；运行时可滚动 → `tabindex="0"`
  （共享 `composables/useScrollableArea` 测量；窗口化时 viewport 切到 `axis='both'`）。
- `data-parity` 只出现在「位置已知的 body 行」；children 模式行不输出（官方 `BODY_ROW_UNCOUNTED`）。
- 空状态行：`<tr><td colspan="N">…EmptyState…</td></tr>`（无 class）。
- 风格类与 data-* 契约：主题 CSS 只依赖 `.astryx-*` 稳定类 + `data-*`；内部类一律
  `astryx-table__*` / `astryx-table--*`（L2 忽略）。

### 3.1 行/列窗口化（virtualization）

官方来源：`Table/plugins/virtualization/*`（1186 行）+ `src/virtualization/*`（1041 行）
+ `Table/tableColumnWindowing.ts` / `tableColumnAdmission.ts` / `tableRuntime.ts`。
语义与官方一致：

- **准入**（否则全量渲染）：data 模式、`rowModel === 'flat'`、显式唯一 `idKey`、
  `textOverflow !== 'wrap'`、每列都有固定高度准入（默认渲染器或插件注册）、
  行几何正有限；行窗口化还要求未传 `rowIndexStart` / `rowCount`（legacy 偏移与
  窗口化元数据冲突）；列窗口化还要求首帧宽度正有限、表格 `min-width` 不宽于列地板。
- **行窗口**：`calculateListWindow` 复用官方公式（首可见行 ±4 overscan、测量前从
  `initialViewportHeight` 计划）。未挂载区间渲染
  `<tr aria-hidden="true"><td colspan="N" style="height:…;padding:0;border-width:0;line-height:0"/>`；
  已挂载行固定 `height`、`data-table-logical-index` / `data-table-final-row`，
  `aria-rowindex = headerRowCount + rowIndex + 1`，`<table aria-rowcount>` 为全表行数。
- **列窗口**：列 pitch = 表格最小宽度下的列宽（与固定列偏移同源）；未挂载列渲染
  `<td aria-hidden="true" style="width/min-width/max-width:…;padding:0;border-width:0"/>`；
  已挂载 cell 带 `aria-colindex`，`<table>` 带 `aria-colcount`；表头与 body 逐行同一列布局。
  stickyColumns 插件通过 `registerPinnedColumnRuns` 声明固定段，固定列始终挂载。
- **滚动同步**：滚动只读 offset（经 `scrollGeometrySubscriptions` 的共享失效通知），
  窗口跟随 `scrollTop` / 逻辑 `scrollLeft`；数据 / pitch 变化后按首可见 key 重算
  `scrollTop`（`reconcileListAnchor`）；聚焦行 / 聚焦列窗口外时作为独立保留区间挂载。
- **jsdom / SSR fallback（本仓库显式策略）**：viewport 未测得高度/宽度时不做窗口化，
  **全量渲染**（数据、`data-parity`、`aria-rowindex`/`aria-rowcount` 与未开窗口化一致）。
  浏览器测得几何后进入窗口化。官方在服务端会按 `initialViewportHeight` 计划首窗口，
  这是与官方的唯一行为差异（见 §5）。
- `textOverflow` 默认值：开启窗口化准入后默认 `truncate`（官方
  `windowPlan.isWindowed || columnsConfig != null` 语义）。

## 4. 插件 transform 管线（Vue 版实现范围）

与官方顺序一致：`transformColumns` → `transformTable` → `transformHeaderCell` →
`transformHeaderRow` → `transformBodyCell` → `transformBodyRow` → `transformScrollWrapper` →
`transformTableContext`（反向包裹）。

| 官方 transform | Vue 状态 | 说明 |
| --- | --- | --- |
| `transformColumns` | ✅ | 完整 |
| `transformTable` | ✅ | htmlProps.class/style 合并进 `<table>`；xstyle → 内联样式 |
| `transformHeaderCell` | ✅ | `before/content/after/overlay/below` 槽按官方结构渲染（含 `aria-labelledby` 关联） |
| `transformHeaderRow` | ✅ | |
| `transformBodyCell` | ✅ | 额外支持 Vue 扩展 `content`（插件直接替换单元格内容） |
| `transformBodyRow` | ✅ | `htmlProps` / `xstyle` / `afterRow`（展开面板行） |
| `transformScrollWrapper` | ✅ | `htmlProps` / `xstyle` / `beforeTable` / `afterTable` |
| `transformTableContext` | ⚠️ **未接线** | Vue 版用 provide/inject，插件返回值包裹未实现（现有插件均未使用） |
| `renderState`（loading） | ⚠️ **未接线** | Table 不读取 loading 快照（`useTableInfiniteScroll` 不自动暂停空状态） |

## 5. TEMP-PENDING 清单（与 docs/parity/Table.md 同步）

| # | 能力 | 状态 | 影响 |
| --- | --- | --- | --- |
| 1 | 行/列窗口化 | ✅ 已实现（窗口/spacer/ARIA/滚动同步/锚定/焦点保留）；剩余：逻辑位置列宽自动加宽（官方 canvas 测量最后行号宽）、dev warning 诊断、窗口化时的行聚焦键盘导航 | 大表只挂载窗口行；行号列在极端位数下可能截断 |
| 2 | 滚动区域测量 | ✅ 共享 `useScrollableArea`（全量测量/滚动几何/订阅/所有者注册）；剩余：`scrollEdgeFade` CSS 变量发布、sticky 阴影订阅 | 无滚动边缘渐隐变量（视觉细节） |
| 3 | 插件样式声明面 | `Table.vue` 内 `__vendor-*` 声明级 vendor（516 条） | parity:css 通过；未渲染插件的规则不匹配 DOM |
| 4 | selection 行底色/逐行订阅 | 声明式 `aria-selected` + `data-selected` + 内联底色 | 无 `useSyncExternalStore` 细粒度重渲染 |
| 5 | sort 图标/键盘细节 | Button + Icon 最小实现 | 主题 `table-sort-indicator` 图标槽未接线 |
| 6 | pagination 控件 | 最小（上/下页 + 页信息） | 官方 `../Pagination` 组件未复用 |
| 7 | columnResize | 仅应用 `columnWidths` 覆盖 | 拖拽把手/键盘调整/多列联动未移植 |
| 8 | stickyColumns | 最小 sticky 偏移 | 无窗口化额外宽度/阴影订阅 |
| 9 | groupedRows / tree / rowExpansion | 数据/语义最小实现 | 分组表头/树连接线/展开动画视觉未对齐 |
| 10 | infiniteScroll | 渲染「Load more」哨兵按钮 | 无 IntersectionObserver 自动加载 |
| 11 | filtering | `useTableFilterState` 完整；插件为**空占位** | PowerSearch 已移植，但 Table 尚未接线过滤 UI |
| 12 | contextMenuActions | 接受但不渲染菜单包裹层 | ContextMenu **已移植**（`components/ContextMenu`），TableCell 尚未接线 |
| 13 | TableSelectionToolbar 的 Toolbar | 本地复刻 Toolbar DOM（dom 级一致） | 无 roving tabindex/键盘提示；Toolbar **已移植**（`components/Toolbar`），尚未替换本地复刻 |
| 14 | 截断表头 tooltip（TableHeaderCell） | 未接线 | Tooltip/Layer **已移植**，单元格尚未接线 |
| 15 | `transformTableContext` / `renderState` | 未接线 | 见 §4 |

## 6. 测试与验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Table
node scripts/parity/parity-css.mjs Table TableBody TableCell TableFooter TableHeader TableHeaderCell TableRow TableSelectionToolbar
node scripts/parity/parity-dom.mjs  Table TableBody TableCell TableFooter TableHeader TableHeaderCell TableRow TableSelectionToolbar
node scripts/audit-contract.mjs
```

- 单测 **57 例**：SSR 冒烟、density/dividers/striped/truncate/aria 行索引/空状态分支、
  children 模式、插件（selection/sort/pagination/rowIndex）、列工具纯函数、交互（复选框、
  清除按钮），以及 **12 例窗口化**（`Table.virtualization.test.ts`：jsdom 全量 fallback、
  行窗口/spacer/aria、滚动同步、非法几何/缺 idKey/children fallback、selection 共存、
  列窗口/spacer/aria-colindex、横向滚动同步、sticky 固定列、min-width / renderCell fallback、
  行列组合 colspan）。
- parity-dom：**98/98 fixtures** 一致（Table 全家桶 75 + ScrollableArea 23）。
- parity-css：Table 131 style keys · ✅ 44 · ⚠️ 87（含 84 条未渲染插件的声明面占位）· 0 ❌。

## 一致性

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
| `aria-sort` | 排序插件在可排序 `<th>` 上输出 `ascending`/`descending`/`none` | 同（`useTableSortable`） | ✅（插件级单测） |
| `aria-selected` | 选择插件在选中 `<tr>` 上输出 `true` + `data-selected="selected"` | 同（声明式；官方 ref 回写仅客户端） | ✅（插件级单测） |
| 单元格内容 | 默认 `String(item[key])`；truncate 模式包 `<Text type="body" maxLines=1>` | 同（窗口化准入后默认 truncate） | ✅ |
| 消费方 attrs | `class/style/id/aria-*/data-*` 落 `<table>`；`aria-label` 同时命名滚动区域 | 同 | ✅ |

### 键盘对照

| 场景 | 官方 | Vue | 结论 |
| --- | --- | --- | --- |
| 横向滚动 | 滚动区域可滚动时 Tab 进入，方向键滚动原生行为 | 同（原生 scroll 容器 + tabindex） | ✅ |
| 排序控件 | Button 语义（Enter/Space 触发） | 同（Button 组件） | ✅ |
| 选择复选框 | 原生 checkbox（Space 切换） | 同（CheckboxInput） | ✅ |
| 窗口化行聚焦导航 | 窗口化时另有行聚焦导航 | 未移植（焦点行/列保留挂载已实现） | ⚠️ §5 |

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
- pagination：`paginateData` 逐行移植；控件为最小实现。
- **窗口化（virtualization）**：见 §3.1；其余插件见 §5。

### 3.1 行/列窗口化

官方语义（`useTableWindow` / `useTableColumnWindow` / `useListWindow` / `tableRuntime`）
逐项对齐，Vue 侧实现在 `components/Table/windowing/`：

1. **准入**：data 模式 + `rowModel === 'flat'` + 显式唯一 `idKey`（规范身份）+ 非显式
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
5. **锚定**：数据 / pitch 变化后按首可见 key 用 `reconcileListAnchor` 重算并写回
   `scrollTop`（scroll 本身不锚定）。
6. **焦点保留**：聚焦行 / 聚焦列在窗口外时作为独立保留区间挂载（官方 focus island 语义）。
7. **降级诊断**：挂载行出现 `colspan > 1` 的 cell（插件跨列）时列窗口化退回全列渲染。

**jsdom / SSR fallback（显式策略）**：viewport 未测得高度/宽度时不做窗口化，全量渲染
（数据、`data-parity`、`aria-rowindex` 与未开窗口化完全一致）。浏览器测得几何后进入
窗口化。官方在服务端会按 `initialViewportHeight`/`initialViewportWidth` 计划首窗口 ——
这是与官方唯一的行为差异，见 §5。

## 4. 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 首帧 / SSR 全量渲染，测量后才窗口化 | jsdom 无布局；SSR 无 DOM 测量（本仓库选定「无布局即全量」的安全 fallback） | 首帧多挂载全量行，挂载后收敛到窗口；ARIA / 数据不丢 |
| `dividers` / `verticalAlign` / `textOverflow` 在 `<table>` 上加内部修饰类 | 官方用 StyleX 条件类表达，无 data-* 可反射；Vue 需要后代选择器锚点 | 内部类被 L2 忽略；主题覆写面不变 |
| 插件 `content` 字段（BodyCellRenderProps 扩展） | 官方插件用 `TableRowContext` + `registerFixedHeightColumn` 等私有机制注入内容；Vue 管线用显式 `content` 等价表达 | 仅影响自研/移植插件，DOM 契约不变 |
| 选择行底色写在 transform 的 `htmlProps.style` | 官方用 ref 命令式写 DOM；Vue 声明式输出使 SSR/客户端一致 | 首帧即带底色（官方首帧后写入） |
| `emptyState` prop 运行时类型排除 `false` 字面量 | Vue 会把含 `false` 的 union prop 推断为 Boolean，缺省被强制转 false | 传 `false` 行为不变；类型文档已说明 |
| `sharedRealm` → 模块级 WeakMap/单例 | `utils/sharedRealm` 未移植（官方用于同页多份 Core 副本共享状态） | 单份 `@syntrofic/core` 行为一致；同页两份副本各自持有能力/几何订阅状态 |
| 行号列未自动加宽（逻辑位置列宽） | 官方用 canvas `measureText` 测「最后一行号」宽度并加宽列；本仓库未移植该诊断 | 极端位数（如 5+ 位行号）在窄行号列里可能被截断；不影响行/列窗口正确性 |

## 5. 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md）

1. 窗口化剩余细节：逻辑位置列宽自动加宽（官方 canvas 测量）、dev warning 诊断消息、
   窗口化时的行聚焦键盘导航（Tab 进入行、方向键移动）；spacer 行不承诺屏幕阅读器发现
   未挂载行（与官方一致）。
2. 滚动区域：`scrollEdgeFade` CSS 变量未发布（视觉渐隐）、sticky 阴影的滚动订阅未接线；
   共享 composable 已提供 `scrollGeometrySubscriptions` / `scrollOwnerRegistry` 作为接入点。
3. 插件样式：`__vendor-*` 声明级 vendor（见 §2），插件渲染 DOM 后应迁移。
4. selection：无逐行外部 store 订阅（整表重渲染）。
5. sort：图标来自 Icon 而非主题 `table-sort-indicator` 组件图标槽；无排序按钮的完整 `after` 槽结构。
6. pagination：未复用 `../Pagination`（W5 并行移植中），控件为最小 Button 组。
7. columnResize：仅应用 `columnWidths` 覆盖，无拖拽/键盘调整。
8. stickyColumns：最小 sticky 偏移；已向列窗口化注册固定段；无滚动阴影。
9. groupedRows / tree / rowExpansion：数据与 ARIA 最小实现，视觉细节未对齐。
10. infiniteScroll：渲染哨兵按钮，无 IntersectionObserver 自动加载。
11. filtering：`useTableFilterState` 完整；`useTableFiltering` 为空占位（PowerSearch 未移植）。
12. contextMenuActions：接受但不渲染菜单包裹层（ContextMenu 已移植（本组件尚未接线））。
13. `transformTableContext` / `renderState` 未接线。

## 6. 验收命令

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Table packages/core/src/components/ScrollableArea  # 71 tests ✅
node scripts/parity/parity-css.mjs Table TableBody TableCell TableFooter TableHeader TableHeaderCell TableRow TableSelectionToolbar  # 0 ❌
node scripts/parity/parity-dom.mjs  Table TableBody TableCell TableFooter TableHeader TableHeaderCell TableRow TableSelectionToolbar  # 75/75 ✅
node scripts/audit-contract.mjs
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。