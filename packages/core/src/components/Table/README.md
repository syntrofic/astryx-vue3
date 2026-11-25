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
- `TableCell`：`scope` / `headers` / `colSpan` / `rowSpan` 透传；`contextMenuActions` 由 ContextMenu 呈现，支持分组和打开时求值。
- `TableHeaderCell`：`scope` 透传；在键盘焦点进入时显示截断文本提示。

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
- **首帧计划**：使用 `initialViewportHeight` 和 `initialViewportWidth`。挂载后以实测尺寸更新，无有效布局时回退全量。
- **焦点保留**：使用原生滚动和焦点岛。锚定 Layer 获得焦点时保留其打开者行列。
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
| `transformTableContext` | 已接线 | 第一项插件在外层，依次包裹滚动区域 |
| `renderState`（loading） | ✅ | Table 订阅 loading 快照，在加载期间暂停空状态 |

自定义 `scrollWrapper` 通过默认插槽接收表格，另接收 `htmlProps`、`xstyle`、
`beforeTable` 和 `afterTable`。将 `htmlProps` 绑定到实际滚动元素，插件和窗口化会共用
该元素的引用。列筛选的状态来源支持响应式 getter，如 `get filters() { return filterState.filters; }`。

## 5. TEMP-PENDING 清单（与 docs/parity/Table.md 同步）

| # | 能力 | 状态 | 影响 |
| --- | --- | --- | --- |
| 1 | 行/列窗口化 | ✅ 已实现（窗口/spacer/ARIA/滚动同步/锚定/焦点保留）；已接行号列 canvas 测量；诊断细节及行聚焦键盘导航待补 | 大表只挂载窗口行，行号按最后一行所需宽度扩展 |
| 2 | 滚动区域测量 | ✅ 共享 `useScrollableArea`（全量测量/滚动几何/订阅/所有者注册）；含固定列阴影和触摸设备滚动边缘遮罩 | |
| 3 | 插件样式声明面 | `Table.vue` 内 `__vendor-*` 声明级 vendor（516 条） | parity:css 通过；未渲染插件的规则不匹配 DOM |
| 4 | selection 行底色/逐行订阅 | 声明式 `aria-selected` + `data-selected` + 内联底色 | 无 `useSyncExternalStore` 细粒度重渲染 |
| 5 | sort 图标/键盘细节 | Button + Icon 最小实现 | 主题 `table-sort-indicator` 图标槽未接线 |
| 6 | pagination 控件 | 最小（上/下页 + 页信息） | 官方 `../Pagination` 组件未复用 |
| 7 | columnResize | 已接拖拽、键盘、列宽联动与无障碍分隔符 | 受控宽度由 `onColumnResizeEnd` 提交 |
| 8 | stickyColumns | 固定段偏移、边缘阴影与分隔线 | RTL 和共享尺寸订阅 |
| 9 | groupedRows / tree / rowExpansion | 数据/语义最小实现 | 分组表头/树连接线/展开动画视觉未对齐 |
| 10 | infiniteScroll | 自动观察与手动 Load more | 加载期间去重，失败保留手动重试 |
| 11 | filtering | 已接弹层和内嵌过滤控件 | `toSearchFilters` 将列值转为 PowerSearch 谓词 |
| 12 | contextMenuActions | 表头与正文单元格已接菜单容器 | 支持分组和打开时求值 |
| 13 | TableSelectionToolbar 的 Toolbar | 本地复刻 Toolbar DOM（dom 级一致） | 无 roving tabindex/键盘提示；Toolbar **已移植**（`components/Toolbar`），尚未替换本地复刻 |
| 14 | 截断表头 tooltip（TableHeaderCell） | 未接线 | Tooltip/Layer **已移植**，单元格尚未接线 |
| 15 | `renderState` | 订阅式 loading 状态 | 加载期间暂停空占位 |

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
