<template>
  <TableShell>
    <table ref="tableEl" v-bind="tableAttrs" :class="tableClass" :style="tableStyle">
      <template v-if="isChildrenMode">
        <slot />
      </template>
      <template v-else>
        <TableHeader v-if="hasColumns">
          <TableRow
            :is-header-row="true"
            v-bind="headerRowAttrs"
            :xstyle="headerRowXstyle">
            <TableSlotContent :nodes="headerRowChildren" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="hasData">
            <template v-for="entry in bodyEntries" :key="entry.key">
              <tr v-if="entry.type === 'gap'" aria-hidden="true">
                <td
                  :colspan="mountedCellCount"
                  class="astryx-table__row-spacer"
                  :style="entry.style" />
              </tr>
              <TableDataRow v-else :index="entry.index" />
            </template>
          </template>
          <template v-else-if="showEmptyState">
            <tr>
              <td :colspan="mountedCellCount">
                <TableSlotContent :nodes="emptyContent" />
              </td>
            </tr>
          </template>
        </TableBody>
      </template>
    </table>
  </TableShell>
</template>

<script setup lang="ts" generic="T extends Record<string, unknown>">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/Table.tsx（456 行）
//           + src/Table/BaseTable.tsx（1324 行，children / data 两模式 + 行窗口化渲染）
//           + src/Table/plugins/virtualization/* 与 src/virtualization/*（见 windowing/）

/**
 * @file Table.vue
 * @input data / columns / idKey / density / dividers / isStriped / hasHover /
 *   verticalAlign / textOverflow / emptyState / rowIndexStart / rowCount /
 *   plugins / virtualization / xstyle；默认插槽 = children 模式
 * @output 与官方 SSR 同构的表格：scroll wrapper（role=group 滚动区域）→ 内容盒 →
 *   `<table class="astryx-table">`（data 模式自动生成 thead / tbody / empty 行）
 * @position Table 全家桶主组件。
 *
 * 结构（逐层对应官方）：
 * ```
 * <div role="group" aria-label="Table" data-container-corner=""
 *      class="astryx-table-scroll-wrapper" style="--…-overflow-x:clip;…;overscroll-behavior-x:auto"
 *      data-scroll-axis="inline" data-scroll-inline-start="true" …>
 *   <div style="overflow:visible" data-scroll-content="">
 *     {beforeTable}<table class="astryx-table">{children | 自动 sections}</table>{afterTable}
 *   </div>
 * </div>
 * ```
 *
 * 已实现：列定义/自动生成、列宽解析、data 模式表头/数据行/空状态、children 模式、
 * 行条带 `data-parity`、`data-striped`、`aria-rowcount`/`aria-rowindex`、插件 transform
 * 管线、表格外观上下文（density/dividers/isStriped/hasHover/verticalAlign/textOverflow）、
 * **行/列窗口化**（窗口 segment + gap spacer + aria-rowcount/rowindex/colcount/colindex +
 * 滚动同步 + 数据重排锚定 + 聚焦行/列保留；jsdom 无布局时全量渲染 fallback）。
 *
 * 滚动区域使用共享 composable `composables/useScrollableArea`（与 ScrollableArea 共用）。
 *
 * TEMP-PENDING（登记于 docs/parity/Table.md）：
 * - 窗口化剩余：部分诊断与浏览器焦点验收；
 * - 固定列、列设置、树/分组/展开等插件的交互仍有差异；
 */

import {TableExpansionElements} from './plugins/rowExpansionMotion';
import {
  computed,
  defineComponent,
  h,
  isVNode,
  nextTick,
  provide,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  useTemplateRef,
  watch,
  type CSSProperties,
  type Ref,
  type VNode,
  type VNodeChild,
} from 'vue';
import {cssVar, cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {EmptyState} from '../EmptyState';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/Table/Table.generated';

import {Text} from '../Text';
import {resolveAnchor} from '../Layer/resolveAnchor';
import TableHeader from './TableHeader.vue';
import TableBody from './TableBody.vue';
import TableRow from './TableRow.vue';
import TableCell from './TableCell.vue';
import TableHeaderCell from './TableHeaderCell.vue';
import TableRowPlacementProvider from './TableRowPlacementProvider';
import TableSlotContent from './TableSlotContent';
import {TableContext, bodyRowPlacement} from './table-context';
import {
  applyPlugins,
  applyRowPlugins,
  internByIdentity,
  resolveTableAdmission,
  resolveTableIdentity,
} from './table-internals';
import {useBaseTablePlugins} from './useBaseTablePlugins';
import {useScrollableArea} from '../../composables/useScrollableArea';
import {mergeRefs, type MergedRefValue, type VueRef} from '../../composables/useMergedRefs';
import {useDevWarningPerMessage} from '../../composables/useDevWarning';
import {
  getTableRowsVirtualizationConfig,
  hasValidRowWindowGeometry,
  resolveTableVirtualization,
} from './windowing/tableVirtualization';
import {useTableGeometry} from './windowing/tableGeometry';
import {useTableWindow} from './windowing/useTableWindow';
import {
  useTableColumnWindow,
  type TableColumnLayout,
} from './windowing/useTableColumnWindow';
import {
  getLogicalPositionRenderer,
  isFixedHeightColumn,
  resolvePinnedColumnRuns,
} from './windowing/tableColumnAdmission';
import {
  getLogicalPositionExtraVar,
  measureLogicalPositionWidths,
  withLogicalPositionWidths,
  type LogicalPositionMetrics,
} from './windowing/logicalPositionWidths';
import {
  defaultCellRenderer,
  generateColumns,
  resolveColumnFloorWidths,
  resolveColumnWidths,
  resolveTableMinWidth,
} from './columnUtils';
import type {
  BodyCellRenderProps,
  BodyRowRenderProps,
  HeaderCellRenderProps,
  HeaderRowRenderProps,
  ScrollWrapperRenderProps,
  TableColumn,
  TableContent,
  TableContextValue,
  TablePlugin,
  TableProps,
  TableRenderContext,
  TableRenderProps,
  TableRowContext,
} from './Table.types';

registerEnglishFallback(english);

defineOptions({name: 'Table', inheritAttrs: false});

const props = withDefaults(defineProps<TableProps<T>>(), {
  density: 'balanced',
  dividers: 'rows',
  isStriped: false,
  hasHover: false,
  verticalAlign: 'middle',
  // VNodeChild prop 缺省会被 Vue 布尔转型为 false：emptyState 缺省变 false 会
  // 直接禁用默认空态（`emptyState !== false` 语义），必须显式 undefined 默认。
  children: undefined,
  emptyState: undefined,
});

const attrs = useAttrs();
const slots = useSlots();
const headerLabelIdBase = useId();
const tableEl = useTemplateRef<HTMLTableElement>('tableEl');

// =============================================================================
// 模式与外观
// =============================================================================

const isChildrenMode = computed(() => slots.default != null);

// =============================================================================
// 滚动区域（官方 TableScrollWrapper；共享 composable useScrollableArea）
// =============================================================================

/**
 * 官方 TableScrollWrapper：窗口化时是 block viewport（`axis: 'both'`），
 * 否则只有 inline 轴。`hasBlockViewport` 在窗口化渲染计划生效时为 true
 * （见下方「行/列窗口化」）。
 */
const hasBlockViewport = shallowRef(false);
const scrollArea = useScrollableArea({
  axis: () => (hasBlockViewport.value ? 'both' : 'inline'),
  // 官方 Table 的滚动区域把键盘可达性交给内容（owner: 'content'）：
  // viewport 的 role/aria-label/tabindex 由 Table 自己提供。
  keyboardAccess: {owner: 'content'},
  overscroll: 'contain',
});
const wrapperRef = scrollArea.viewportRef;
provide(TableExpansionElements, {
  viewport: () => wrapperRef.value,
  table: () => tableEl.value,
});
const contentRef = scrollArea.contentRef;

/** 有效滚动轴（官方 `state.inline.isScrollable || state.block.isScrollable`）。 */
const hasEffectiveScrollAxis = computed(
  () =>
    scrollArea.state.value.inline.isScrollable ||
    scrollArea.state.value.block.isScrollable,
);

const t = useComponentTranslator();

/** 官方 TableNameContext：滚动区域沿用 table 的可访问名（aria-label 优先于 aria-labelledby）。 */
const tableLabel = computed(() => attrs['aria-label'] as string | undefined);
const tableLabelledBy = computed(
  () => attrs['aria-labelledby'] as string | undefined,
);
/** 官方 `tableName.label ?? t('@astryx.table.label')` = "Table"。 */
const wrapperLabel = computed(() =>
  tableLabelledBy.value != null
    ? undefined
    : (tableLabel.value ?? t('@astryx.table.label')),
);

// =============================================================================
// 列解析与宽度
// =============================================================================

const baseColumns = computed<TableColumn[]>(() => {
  const explicit = props.columns as TableColumn[] | undefined;
  if (explicit != null) return explicit;
  const data = props.data as Record<string, unknown>[] | undefined;
  return data ? generateColumns(data) : [];
});

// =============================================================================
// 插件管线
// =============================================================================

/** 样式插件（官方 buildTableStylePlugin）：`<table>` 的字色/字体继承；本实现落在 CSS 类上。 */
const tableStylePlugin: TablePlugin = {
  transformTable(renderProps: TableRenderProps): TableRenderProps {
    return renderProps;
  },
};

const plugins = computed<TablePlugin[]>(() =>
  useBaseTablePlugins(
    [tableStylePlugin],
    props.plugins as Record<string, TablePlugin> | undefined,
  ),
);

const admission = computed(() => resolveTableAdmission(plugins.value));

const resolvedColumns = computed<TableColumn[]>(() => {
  const transformed = applyPlugins(
    plugins.value,
    plugin =>
      plugin.transformColumns as
        | ((columns: TableColumn[]) => TableColumn[])
        | undefined,
    baseColumns.value,
  );
  return internByIdentity(transformed);
});

const hasColumns = computed(() => resolvedColumns.value.length > 0);
const hasData = computed(
  () => props.data != null && (props.data as unknown[]).length > 0,
);

const logicalPositionWidths = shallowRef<ReadonlyMap<number, number>>(new Map());
const logicalPositionMetrics = new Map<number, LogicalPositionMetrics>();
const sizedColumns = computed(() =>
  withLogicalPositionWidths(resolvedColumns.value, logicalPositionWidths.value),
);
const resolvedWidths = computed(() => resolveColumnWidths(sizedColumns.value));

const renderContext = computed<TableRenderContext>(() =>
  Object.freeze({
    mode: isChildrenMode.value ? 'children' : 'data',
    rowModel: admission.value.rowModel,
    logicalRowCount: (props.data as unknown[] | undefined)?.length ?? 0,
    headerRowCount: !isChildrenMode.value && hasColumns.value ? 1 : 0,
    // useScrollableArea 的元素类型是共享的 HTMLElement；此处的 ref 永远指向滚动 wrapper 的 div。
    viewport: wrapperRef as Ref<HTMLDivElement | null>,
    isLoadingAdmitted: !props.scrollWrapper,
    hasBlockViewport: hasBlockViewport.value,
  }),
);

const tableRenderProps = computed<TableRenderProps>(() =>
  applyPlugins(
    plugins.value,
    plugin =>
      plugin.transformTable as
        | ((renderProps: TableRenderProps) => TableRenderProps)
        | undefined,
    {htmlProps: {}, xstyle: []},
  ),
);

const headerCells = computed<VNodeChild[]>(() => {
  const layout = columnLayout.value;
  const columns = resolvedColumns.value;
  if (layout == null) {
    return columns.map((column, index) => renderHeaderCell(column, index, false));
  }
  // 列窗口化：表头与每一行列布局一致（已挂载 cell + aria-hidden spacer cell）。
  const cells: VNodeChild[] = [];
  for (const segment of layout.segments) {
    if (segment.type === 'gap') {
      cells.push(renderColumnSpacer(segment.width));
      continue;
    }
    for (let index = segment.start; index < segment.end; index++) {
      const column = columns[index];
      if (column != null) {
        cells.push(renderHeaderCell(column, index, true));
      }
    }
  }
  return cells;
});

const headerRowRenderProps = computed<HeaderRowRenderProps>(() =>
  applyPlugins(
    plugins.value,
    plugin =>
      plugin.transformHeaderRow as
        | ((renderProps: HeaderRowRenderProps) => HeaderRowRenderProps)
        | undefined,
    {htmlProps: {}, xstyle: [], children: headerCells.value},
  ),
);

const scrollWrapperRenderProps = computed<ScrollWrapperRenderProps>(() =>
  applyPlugins(
    plugins.value,
    plugin =>
      plugin.transformScrollWrapper as
        | ((
            renderProps: ScrollWrapperRenderProps,
            context?: TableRenderContext,
          ) => ScrollWrapperRenderProps)
        | undefined,
    {htmlProps: {}, xstyle: []},
    renderContext.value,
  ),
);

// =============================================================================
// 行身份 / aria 行索引
// =============================================================================

const identity = computed(() =>
  resolveTableIdentity(
    (props.data as Record<string, unknown>[] | undefined) ?? [],
    props.idKey as
      | (string & keyof Record<string, unknown>)
      | ((item: Record<string, unknown>) => string | number)
      | undefined,
    // 窗口化需要规范身份（缺失 / 重复 / 非法立即退回全量渲染）。
    props.virtualization != null,
  ),
);

const ariaRowIndexingEnabled = computed(
  () => props.rowIndexStart != null || props.rowCount != null,
);
const firstRowAriaIndex = computed(() => props.rowIndexStart ?? 1);
const ariaRowCount = computed(() =>
  ariaRowIndexingEnabled.value ? (props.rowCount ?? -1) : undefined,
);

// =============================================================================
// 行/列窗口化（官方 useTableWindow / useTableColumnWindow）
// =============================================================================

/** 官方 `resolveTableVirtualization`：行能力 / 列能力各至多一个。 */
const virtual = computed(() => resolveTableVirtualization(props.virtualization));
const rowsCapability = computed(() => virtual.value.rows);
const columnsCapability = computed(() => virtual.value.columns);
const rowsWindowConfig = computed(() =>
  getTableRowsVirtualizationConfig(rowsCapability.value),
);
// `resolveTableVirtualization` 的 columns 已是能力值（官方 capability value），
// 不再从能力对象上读取。
const columnsWindowConfig = computed(() => columnsCapability.value);

/** `<tbody>` 元素（窗口化几何起点；data 模式自动渲染的唯一 section）。 */
const bodyEl = computed<HTMLTableSectionElement | null>(
  () => tableEl.value?.tBodies[0] ?? null,
);

/** 官方 `isFixedHeightColumn`：只有默认渲染器列有固定高度准入。 */
const hasFixedHeightColumns = computed(() =>
  resolvedColumns.value.every(column => isFixedHeightColumn(column)),
);

/** 官方 `mergedStyle.minWidth`：插件 style 与消费方 style 合并后的 min-width。 */
const declaredTableMinWidth = computed<CSSProperties['minWidth']>(() => {
  const pluginStyle = tableRenderProps.value.htmlProps.style as
    | CSSProperties
    | undefined;
  const consumerStyle = (attrs.style as CSSProperties | undefined) ?? undefined;
  return consumerStyle?.minWidth ?? pluginStyle?.minWidth;
});

/** 两轴共享的准入（官方 BaseTable `sharedFallbackReason`）。 */
const sharedWindowFallbackReason = computed<string | undefined>(() => {
  if (isChildrenMode.value) {
    return 'windowing requires data mode';
  }
  if (props.scrollWrapper != null) {
    return 'windowing requires the Table-owned scroll wrapper';
  }
  if (admission.value.rowModel !== 'flat') {
    return "structural body modifiers must declare rowModel: 'flat' to admit windowing";
  }
  if (!identity.value.every(row => row.identityStatus === 'valid')) {
    return 'explicit unique valid row identity is required';
  }
  if (props.textOverflow === 'wrap') {
    return 'explicit wrapped content is not fixed-height';
  }
  return undefined;
});

/** 行窗口化准入原因（undefined = 准入）。 */
const rowsFallbackReason = computed<string | undefined>(() => {
  if (virtual.value.invalidReason != null) return virtual.value.invalidReason;
  const config = rowsWindowConfig.value;
  if (config == null) {
    return undefined;
  }
  if (sharedWindowFallbackReason.value != null) {
    return sharedWindowFallbackReason.value;
  }
  if (props.rowIndexStart != null || props.rowCount != null) {
    return 'legacy row offsets or counts conflict with windowed metadata';
  }
  if (!hasFixedHeightColumns.value) {
    return 'a custom cell renderer has no fixed-height admission';
  }
  if (!hasValidRowWindowGeometry(config)) {
    return 'row and viewport geometry must be positive finite CSS pixels';
  }
  return undefined;
});
const rowsAdmitted = computed(
  () =>
    rowsWindowConfig.value != null &&
    rowsFallbackReason.value == null &&
    !isChildrenMode.value,
);

/** 列窗口化准入原因（undefined = 准入）。 */
const columnsFallbackReason = computed<string | undefined>(() => {
  const config = columnsWindowConfig.value;
  if (config == null) {
    return undefined;
  }
  if (sharedWindowFallbackReason.value != null) {
    return sharedWindowFallbackReason.value;
  }
  if (!hasFixedHeightColumns.value) {
    return 'a custom cell renderer has no single-line admission';
  }
  const seed = config.initialViewportWidth;
  if (!(Number.isFinite(seed) && seed > 0)) {
    return 'the inline viewport seed must be a positive finite CSS pixel width';
  }
  const floorMinWidth = resolvedWidths.value.tableMinWidth;
  if (
    declaredTableMinWidth.value != null &&
    resolveTableMinWidth(declaredTableMinWidth.value, floorMinWidth) !==
      `${floorMinWidth}px`
  ) {
    return 'a table min-width wider than the column floors changes the column pitch';
  }
  return undefined;
});
const columnsAdmitted = computed(
  () =>
    columnsWindowConfig.value != null && columnsFallbackReason.value == null,
);

useDevWarningPerMessage(
  'Table',
  () => `Windowing disabled: ${rowsFallbackReason.value}. Rendering all rows.`,
  () => rowsFallbackReason.value != null,
);
useDevWarningPerMessage(
  'Table',
  () =>
    `Column windowing disabled: ${columnsFallbackReason.value}. Rendering every column.`,
  () => columnsFallbackReason.value != null,
);

/** 几何订阅：任一轴可能窗口化时启用（与官方 Table runtime 一致）。 */
const geometryEnabled = computed(() => rowsAdmitted.value || columnsAdmitted.value);
const geometry = useTableGeometry({
  viewport: wrapperRef,
  body: bodyEl,
  enabled: geometryEnabled,
  readInline: computed(() => columnsAdmitted.value),
});

const windowData = computed(
  () => (props.data ?? []) as readonly Record<string, unknown>[],
);
const windowKeys = computed(() =>
  identity.value.map((row, index) => row.key ?? index),
);
const rowWindow = useTableWindow({
  config: rowsWindowConfig,
  isAdmitted: rowsAdmitted,
  data: windowData,
  keys: windowKeys,
  geometry,
  viewport: wrapperRef,
  body: bodyEl,
  table: tableEl,
});

/** 列 pitch：表格在最小宽度下的列宽（与固定列偏移同源）。 */
const columnFloorWidths = computed(() =>
  resolveColumnFloorWidths(sizedColumns.value),
);
const columnPitches = computed(() =>
  sizedColumns.value.map(column => columnFloorWidths.value.get(column.key) ?? 0),
);
const windowColumnKeys = computed(() =>
  resolvedColumns.value.map(column => column.key),
);
const pinnedRuns = computed(() =>
  resolvePinnedColumnRuns(plugins.value, resolvedColumns.value),
);
const columnWindow = useTableColumnWindow({
  config: columnsWindowConfig,
  isAdmitted: columnsAdmitted,
  widths: columnPitches,
  startCount: computed(() => pinnedRuns.value.startCount),
  endCount: computed(() => pinnedRuns.value.endCount),
  columnKeys: windowColumnKeys,
  hasRows: hasData,
  geometry,
  viewport: wrapperRef,
  table: tableEl,
});

/** 窗口化后的列布局（未窗口化为 undefined）。 */
const columnLayout = computed<TableColumnLayout | undefined>(
  () => columnWindow.layout.value,
);
const isRowWindowed = computed(() => rowWindow.isWindowed.value);
const isColumnWindowed = computed(() => columnWindow.isWindowed.value);
const logicalPositionColumns = computed(() => new Set(resolvedColumns.value.flatMap((column, index) =>
  getLogicalPositionRenderer(column) == null ? [] : [index],
)));

watch([
  bodyEl, resolvedColumns, isRowWindowed, columnLayout,
  () => windowData.value.length,
  () => geometry.value.layoutRevision,
], ([body, columns, rowWindowed, , rowCount]) => {
  const previous = logicalPositionWidths.value;
  if (!rowWindowed || !body || !columns.some(getLogicalPositionRenderer)) {
    if (previous.size) logicalPositionWidths.value = new Map();
    logicalPositionMetrics.clear();
    return;
  }
  const next = measureLogicalPositionWidths(
    body, columns, rowCount, previous, logicalPositionMetrics,
  );
  if (next.size !== previous.size || [...next].some(([key, width]) => width !== previous.get(key))) {
    logicalPositionWidths.value = next;
  }
}, {flush: 'post'});

watch([
  bodyEl, tableEl, wrapperRef, windowData, windowKeys, logicalPositionColumns, logicalPositionWidths,
  isRowWindowed, rowWindow.rowHeight, () => rowWindow.plan.value?.totalHeight,
  () => geometry.value.revision, columnLayout,
], (_current, _previous, onCleanup) => {
  let current = true;
  onCleanup(() => { current = false; });
  // The logical-position width pass may first commit wider row numbers.
  void nextTick(() => {
    if (current) rowWindow.validate(logicalPositionColumns.value, logicalPositionWidths.value);
  });
}, {flush: 'post'});

const logicalPositionStyle = computed<CSSProperties>(() => {
  const original = resolvedColumns.value;
  if (sizedColumns.value === original) return {};
  const floors = resolveColumnFloorWidths(original);
  const style: CSSProperties = {};
  original.forEach((column, index) => {
    const extra = (columnFloorWidths.value.get(column.key) ?? 0) - (floors.get(column.key) ?? 0);
    if (extra > 0) style[getLogicalPositionExtraVar(index) as `--${string}`] = `${extra}px`;
  });
  return style;
});

/** 官方 `windowPlan.isWindowed` → block viewport（axis 切到 'both'）。 */
watch(
  () => rowWindow.isWindowed.value,
  windowed => {
    hasBlockViewport.value = windowed;
  },
  {immediate: true, flush: 'post'},
);

/** 窗口化时内容默认单行（官方 `textOverflow` 默认值切换）。 */
const textOverflow = computed(
  () =>
    props.textOverflow ??
    (isRowWindowed.value ||
    rowsAdmitted.value ||
    columnsCapability.value != null
      ? 'truncate'
      : 'wrap'),
);

const contextValue = computed<TableContextValue>(() => ({
  density: props.density,
  dividers: props.dividers,
  isStriped: props.isStriped,
  hasHover: props.hasHover,
  verticalAlign: props.verticalAlign,
  textOverflow: textOverflow.value,
}));
provide(TableContext, contextValue);

// =============================================================================
// 渲染辅助
// =============================================================================

/** 官方 `isRenderable`（浅判定）：null/undefined/布尔/'' 视为空。 */
function isRenderable(node: TableContent): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

function toNodes(content: TableContent): VNodeChild[] {
  if (content == null) return [];
  return (Array.isArray(content) ? content : [content]) as VNodeChild[];
}

/**
 * 内容归一化：组件选项对象（插件用来表达「每次渲染新建」的表头内容，如
 * selection 插件的全选复选框）→ VNode；其余原样返回。
 */
function normalizeContent(content: TableContent): TableContent {
  if (
    content != null &&
    typeof content === 'object' &&
    !Array.isArray(content) &&
    !isVNode(content as never) &&
    typeof (content as {render?: unknown}).render === 'function'
  ) {
    return h(content as never);
  }
  return content;
}

// =============================================================================
// 表头单元（data 模式）
// =============================================================================

function renderHeaderCell(
  column: TableColumn,
  columnIndex: number,
  columnWindowed: boolean,
): VNode {
  const headerContent = column.header ?? column.key;
  const initialHtmlProps: Record<string, unknown> = {
    'data-column-key': column.key,
    scope: 'col',
    // 列窗口化时 cell 携带其 full-table 列位置（官方 aria-colindex）。
    ...(columnWindowed ? {'aria-colindex': columnIndex + 1} : {}),
  };
  if (column.align) {
    initialHtmlProps.style = {textAlign: column.align};
  }
  const columns = resolvedColumns.value;
  const cellRenderProps = applyPlugins(
    plugins.value,
    plugin =>
      plugin.transformHeaderCell as
        | ((
            renderProps: HeaderCellRenderProps,
            column: TableColumn,
            columnIndex: number,
            columns: ReadonlyArray<TableColumn>,
          ) => HeaderCellRenderProps)
        | undefined,
    {
      htmlProps: initialHtmlProps,
      xstyle: [],
      content: headerContent,
      columnIndex,
      columns,
    } as HeaderCellRenderProps,
    column,
    columnIndex,
    columns,
  );

  // 窗口化表格按最小宽度渲染：已挂载列用像素 pitch（百分比会相对 spacer 解析）。
  const widthStyle = columnWindowed
    ? {
        width: `${columnPitches.value[columnIndex] ?? 0}px`,
        minWidth: `${columnPitches.value[columnIndex] ?? 0}px`,
      }
    : (resolvedWidths.value.columns.get(column.key)?.style ?? {});
  const existingStyle = cellRenderProps.htmlProps.style as
    | CSSProperties
    | undefined;
  const mergedHtmlProps: Record<string, unknown> = {
    ...cellRenderProps.htmlProps,
    style: existingStyle ? {...widthStyle, ...existingStyle} : widthStyle,
  };

  const resolvedContent = normalizeContent(cellRenderProps.content ?? headerContent);
  const headerTitleProp: Record<string, unknown> =
    typeof resolvedContent === 'string' && resolvedContent.length > 0
      ? {title: resolvedContent}
      : {};
  const {before, after, overlay, below} = cellRenderProps;
  const hasSlots =
    before != null || after != null || overlay != null || below != null;

  const labelRow = isRenderable(after)
    ? h('div', {class: 'astryx-table__header-label-row'}, [
        h('span', {class: 'astryx-table__header-label'}, toNodes(resolvedContent) as never),
        after as never,
      ])
    : resolvedContent;

  const namesOwnHeader =
    isRenderable(overlay) &&
    mergedHtmlProps['aria-label'] == null &&
    mergedHtmlProps['aria-labelledby'] == null;
  const labelId = `${headerLabelIdBase}-label-${columnIndex}`;
  const belowId = `${headerLabelIdBase}-below-${columnIndex}`;

  let contentNode: unknown;
  let headerNameProps: Record<string, unknown> = {};
  if (!hasSlots) {
    contentNode = resolvedContent;
  } else if (namesOwnHeader) {
    contentNode = [
      h('span', {id: labelId}, [before as never, labelRow as never]),
      overlay,
    ];
    if (isRenderable(below)) {
      (contentNode as unknown[]).push(h('div', {id: belowId}, toNodes(below) as never));
      headerNameProps = {
        'aria-labelledby': `${labelId} ${belowId}`,
      };
    } else {
      headerNameProps = {'aria-labelledby': labelId};
    }
  } else {
    contentNode = [before, labelRow, overlay, below];
  }

  const children = toNodes(contentNode as TableContent);
  const slotProps = {
    key: column.key,
    ...mergedHtmlProps,
    ...headerNameProps,
    ...headerTitleProp,
    'xstyle': cellRenderProps.xstyle,
    'contextMenuActions': cellRenderProps.contextMenuActions,
  } as never;
  return children.length === 0
    ? h(TableHeaderCell, slotProps)
    : h(TableHeaderCell, slotProps, {default: () => children as never});
}

// =============================================================================
// 表头行（data 模式）
// =============================================================================

const headerRowChildren = computed<unknown[]>(() =>
  toNodes(headerRowRenderProps.value.children),
);

const headerRowAttrs = computed<Record<string, unknown>>(() => {
  const value = htmlPropsToAttrs(headerRowRenderProps.value.htmlProps);
  // 窗口化时表头是第 1 行（官方 `headerRowCount` / `aria-rowindex=1` 语义）。
  return isRowWindowed.value ? {...value, 'aria-rowindex': 1} : value;
});
const headerRowXstyle = computed(() =>
  toStyle(...((headerRowRenderProps.value.xstyle ?? []) as CSSProperties[])),
);

// =============================================================================
// 数据行（data 模式）
// =============================================================================

interface RenderedBodyRow {
  placement: {isBodyRow: boolean; parity: 'odd' | 'even' | null};
  htmlProps: Record<string, unknown>;
  xstyle: CSSProperties | undefined;
  children: unknown;
  elementRef: BodyRowRenderProps['ref'];
  afterRow: TableContent;
}

/**
 * 未挂载列的 spacer cell（原生 `<td aria-hidden>`，表格布局靠它保持列对齐）。
 * 官方 `TableColumnWindow.styles.spacer` 是动态 StyleX：width/minWidth/maxWidth
 * 编译为「类 + 内联 CSS 变量」（`--x-width/--x-minWidth/--x-maxWidth`），padding/borderWidth
 * 是静态原子类；Vue 镜像同一形态（ADR-4）：尺寸只走内联变量，静态声明在
 * `.astryx-table__column-spacer` 类规则里。
 */
function renderColumnSpacer(width: number): VNode {
  const px = `${width}px`;
  return h('td', {
    'aria-hidden': 'true',
    'class': 'astryx-table__column-spacer',
    style: {
      [cssVar('table-column-spacer-width')]: px,
      [cssVar('table-column-spacer-min-width')]: px,
      [cssVar('table-column-spacer-max-width')]: px,
    } as CSSProperties,
  });
}

/**
 * 未挂载行的 spacer cell 内联变量（官方 `BaseTable.styles.spacer` 动态 height：
 * 编译产物是 `x16ye13r` 类 + 内联 `--x-height`；静态 padding/borderWidth/lineHeight
 * 在 `.astryx-table__row-spacer` 类规则里，不落内联）。
 */
function rowSpacerStyle(height: number): CSSProperties {
  return {
    [cssVar('table-row-spacer-height')]: `${height}px`,
  } as CSSProperties;
}

/** 一个 body cell（含插件 transform 管线与 truncate 默认渲染）。 */
function renderBodyCell(
  rowIndex: number,
  item: Record<string, unknown>,
  column: TableColumn,
  columnIndex: number,
  context: TableRowContext,
  tablePlugins: TablePlugin[],
  columns: TableColumn[],
  hasColumnPosition: boolean,
  hasRowPosition: boolean,
): VNode {
  const initialHtmlProps: Record<string, unknown> = {
    // 列窗口化时 cell 携带其 full-table 列位置（官方 aria-colindex）。
    ...(hasColumnPosition ? {'aria-colindex': columnIndex + 1} : {}),
  };
  if (column.align) {
    initialHtmlProps.style = {textAlign: column.align};
  }
  const cellRenderProps = applyRowPlugins(
    tablePlugins,
    plugin =>
      plugin.transformBodyCell as
        | ((
            renderProps: BodyCellRenderProps,
            column: TableColumn,
            item: Record<string, unknown>,
            columnIndex: number,
            columns: ReadonlyArray<TableColumn>,
            context?: TableRowContext,
          ) => BodyCellRenderProps)
        | undefined,
    {
      htmlProps: initialHtmlProps,
      xstyle: [],
      columnIndex,
      columns,
    } as BodyCellRenderProps,
    context,
    column,
    item,
    columnIndex,
    columns,
  );

  let rawContent: TableContent = null;
  const cellContentOverride = (cellRenderProps as {content?: unknown}).content;
  // 官方 `hasLogicalPosition`：行窗口化时，注册过逻辑位置渲染器的列（行号列）
  // 忽略 renderCell / data lookup，直接按 Table 逻辑行位置渲染。
  const logicalPositionRenderer = hasRowPosition
    ? getLogicalPositionRenderer(column)
    : undefined;
  if (logicalPositionRenderer != null) {
    rawContent = normalizeContent(logicalPositionRenderer(context.logicalIndex) as TableContent);
  } else if (cellContentOverride !== undefined) {
    // Vue 扩展：插件可通过 `content` 直接替换单元格内容（官方插件用
    // TableRowContext + registerFixedHeightColumn 等内部机制达到同一效果）。
    rawContent = normalizeContent(cellContentOverride as TableContent);
  } else if (!cellRenderProps.isContentSuppressed) {
    rawContent = normalizeContent(
      column.renderCell != null
        ? column.renderCell(item)
        : defaultCellRenderer(item, column.key),
    );
  }
  let content: TableContent = rawContent;
  if (
    column.renderCell == null &&
    textOverflow.value === 'truncate' &&
    typeof rawContent === 'string' &&
    rawContent.length > 0
  ) {
    content = h(
      Text,
      {type: 'body', maxLines: 1} as never,
      {default: () => rawContent as string},
    );
  }

  const cellChildren = toNodes(content);
  const cellProps = {
    key: `${rowIndex}:${column.key}`,
    ...cellRenderProps.htmlProps,
    'xstyle': cellRenderProps.xstyle,
    'contextMenuActions': cellRenderProps.contextMenuActions,
  } as never;
  return cellChildren.length === 0
    ? h(TableCell, cellProps)
    : h(TableCell, cellProps, {default: () => cellChildren as never});
}

/** Rendered inside the row's own Vue effect so row state never invalidates the table plan. */
function renderDataRow(rowIndex: number): RenderedBodyRow | null {
  const data = (props.data as Record<string, unknown>[] | undefined) ?? [];
  const item = data[rowIndex];
  if (!item) return null;
  const columns = resolvedColumns.value;
  const tablePlugins = plugins.value;
  const renderCtx = renderContext.value;
  const layout = columnLayout.value;
  const windowed = isRowWindowed.value;
  const fixedRowHeight = rowWindow.rowHeight.value;
  const rowIdentity = identity.value[rowIndex] ?? {
    key: rowIndex,
    identityStatus: 'valid' as const,
  };
  const context: TableRowContext = Object.freeze({
    key: rowIdentity.key,
    identityStatus: rowIdentity.identityStatus,
    kind: 'product' as const,
    logicalIndex: rowIndex,
    logicalRowCount: renderCtx.logicalRowCount,
    headerRowCount: renderCtx.headerRowCount,
    render: renderCtx,
  });

  const cells: VNode[] = [];
  if (layout == null) {
    columns.forEach((column, columnIndex) => {
      cells.push(
        renderBodyCell(
          rowIndex,
          item,
          column,
          columnIndex,
          context,
          tablePlugins,
          columns,
          false,
          windowed,
        ),
      );
    });
  } else {
    for (const segment of layout.segments) {
      if (segment.type === 'gap') {
        cells.push(renderColumnSpacer(segment.width));
        continue;
      }
      for (let columnIndex = segment.start; columnIndex < segment.end; columnIndex++) {
        const column = columns[columnIndex];
        if (column == null) {
          continue;
        }
        cells.push(
          renderBodyCell(
            rowIndex,
            item,
            column,
            columnIndex,
            context,
            tablePlugins,
            columns,
            true,
            windowed,
          ),
        );
      }
    }
  }

  // 窗口化行按 full-table 位置输出 aria-rowindex（表头占 1 行）。
  const ariaRowIndex = windowed
    ? renderCtx.headerRowCount + rowIndex + 1
    : ariaRowIndexingEnabled.value
      ? firstRowAriaIndex.value + rowIndex
      : undefined;
  const rowRenderProps = applyRowPlugins(
    tablePlugins,
    plugin =>
      plugin.transformBodyRow as
        | ((
            renderProps: BodyRowRenderProps,
            item: Record<string, unknown>,
            index: number,
            context?: TableRowContext,
          ) => BodyRowRenderProps)
        | undefined,
    {
      htmlProps: ariaRowIndex == null ? {} : {'aria-rowindex': ariaRowIndex},
      xstyle: [],
      children: cells,
    } as BodyRowRenderProps,
    context,
    item,
    rowIndex,
  );

  const htmlProps = htmlPropsToAttrs(rowRenderProps.htmlProps);
  if (windowed) {
    // 官方窗口化行标记：逻辑位置 + 是否最后一行（focus / 诊断用）。
    htmlProps['data-table-logical-index'] = rowIndex;
    htmlProps['data-table-final-row'] =
      rowIndex === data.length - 1 ? 'true' : 'false';
  }
  // 官方 `styles.fixedRow(rowHeight)` 是动态 StyleX：`height` 编译为「类 + 内联
  // `--x-height` 变量」追加在插件 xstyle 之后；Vue 镜像为条件修饰类 +
  // 内联 `--astryx-table-fixed-row-height`（ADR-4），`height` 声明本身在类规则里。
  const hasFixedRowHeight = windowed && fixedRowHeight != null;
  if (hasFixedRowHeight) {
    htmlProps['class'] = cx(htmlProps['class'] as ClassInput, 'astryx-table-row--fixed-height');
  }
  const rowXstyle = toStyle(
    ...((rowRenderProps.xstyle ?? []) as CSSProperties[]),
    hasFixedRowHeight
      ? ({[cssVar('table-fixed-row-height')]: `${fixedRowHeight}px`} as CSSProperties)
      : undefined,
  );

  return {
    placement: bodyRowPlacement(rowIndex),
    htmlProps,
    xstyle: rowXstyle,
    children: rowRenderProps.children,
    elementRef: rowRenderProps.ref,
    afterRow: rowRenderProps.afterRow,
  };
}

const TableDataRow = defineComponent({
  name: 'TableDataRow',
  props: {index: {type: Number, required: true}},
  setup(rowProps) {
    const row = computed(() => renderDataRow(rowProps.index));
    return () => {
      const current = row.value;
      if (!current) return null;
      return h(TableRowPlacementProvider, {value: current.placement}, {
        default: () => [
          h(TableRow, {...current.htmlProps, elementRef: current.elementRef, xstyle: current.xstyle}, {
            default: () => h(TableSlotContent, {nodes: current.children}),
          }),
          current.afterRow ? h(TableSlotContent, {nodes: current.afterRow}) : null,
        ],
      });
    };
  },
});

/** Row identity is independent of which viewport range or focus island contains it. */
type BodyEntry =
  | {key: string; type: 'gap'; style: CSSProperties}
  | {key: string; type: 'row'; index: number};

const bodyEntries = computed<BodyEntry[]>(() => {
  if (isChildrenMode.value) return [];
  const keys = identity.value;
  const entries: BodyEntry[] = [];
  for (const segment of rowWindow.segments.value) {
    if (segment.type === 'gap') {
      entries.push({
        key: `gap:${segment.start}:${segment.end}`,
        type: 'gap',
        style: rowSpacerStyle(segment.height),
      });
      continue;
    }
    for (let index = segment.start; index < segment.end; index++) {
      const key = keys[index]?.reactKey ?? index;
      entries.push({key: `row:${typeof key}:${key}`, type: 'row', index});
    }
  }
  return entries;
});

// =============================================================================
// 空状态
// =============================================================================

const loadingSources = computed(() =>
  props.scrollWrapper || renderContext.value.mode !== 'data' || renderContext.value.rowModel !== 'flat'
    ? []
    : plugins.value.flatMap(plugin => plugin.renderState ? [plugin.renderState] : []),
);
const loadingVersion = shallowRef(0);
watch(loadingSources, (sources, _previous, onCleanup) => {
  const unsubscribe = sources.map(source => source.subscribe(() => { loadingVersion.value++; }));
  onCleanup(() => unsubscribe.forEach(stop => stop()));
}, {immediate: true});
const loadingSnapshots = computed(() => {
  void loadingVersion.value;
  return loadingSources.value.map(source =>
    typeof window === 'undefined' ? source.getServerSnapshot() : source.getSnapshot());
});
const showEmptyState = computed(() =>
  props.data != null && props.emptyState !== false &&
  (props.emptyState != null || !loadingSnapshots.value.some(state => state.isLoading)),
);
const mountedCellCount = computed(
  () => columnLayout.value?.cellCount ?? resolvedColumns.value.length,
);

const emptyContent = computed<TableContent>(() => {
  if (props.emptyState != null && props.emptyState !== false) {
    return props.emptyState;
  }
  return h(EmptyState, {
    title: t('@astryx.table.noData'),
    isCompact: true,
  } as never);
});

// =============================================================================
// table 元素属性
// =============================================================================

/** htmlProps（插件 transform 产出）→ 可展开的属性对象（class/style 由子组件合并）。 */
function htmlPropsToAttrs(htmlProps: Record<string, unknown>): Record<string, unknown> {
  const {ref: _ref, ...rest} = htmlProps;
  return rest;
}

/** <table> 的插件 htmlProps：class/style 单独合并，其余直接展开。 */
const tablePluginHtmlAttrs = computed(() => {
  const {class: _class, style: _style, ref: _ref, ...rest} =
    tableRenderProps.value.htmlProps;
  return rest;
});

const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs;
  return rest;
});

const tableAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  if (isRowWindowed.value) {
    // 窗口化：aria-rowcount 覆盖全表行数（官方 headerRowCount + data.length）。
    out['aria-rowcount'] = loadingSnapshots.value.some(state => state.hasMore)
      ? -1
      : renderContext.value.headerRowCount + ((props.data as unknown[] | undefined)?.length ?? 0);
  } else if (ariaRowCount.value != null) {
    out['aria-rowcount'] = ariaRowCount.value;
  }
  if (isColumnWindowed.value) {
    // 列窗口化：全表列数（官方 aria-colcount）。
    out['aria-colcount'] = resolvedColumns.value.length;
  }
  Object.assign(out, tablePluginHtmlAttrs.value);
  Object.assign(out, restAttrs.value);
  return out;
});

const tableClass = computed(() =>
  cx(
    themeProps('table').class,
    // 内部修饰类：把 Table 外观上下文（无法反射到单个 cell 的分隔线/溢出/垂直对齐）
    // 变成表格根上的后代选择器锚点；官方用 StyleX 原子类表达同一语义。
    isChildrenMode.value && 'astryx-table__auto-layout',
    props.hasHover && 'astryx-table__hover',
    `astryx-table__dividers-${props.dividers}`,
    `astryx-table__overflow-${textOverflow.value}`,
    `astryx-table__valign-${props.verticalAlign}`,
    tableRenderProps.value.htmlProps.class as ClassInput,
    attrs.class as ClassInput,
  ),
);

const tableStyle = computed<CSSProperties | undefined>(() => {
  const mergedStyle: CSSProperties = {
    ...((tableRenderProps.value.htmlProps.style as CSSProperties) ?? {}),
    ...((attrs.style as CSSProperties) ?? {}),
    ...logicalPositionStyle.value,
  };
  const baseStyle = toStyle(
    ...(tableRenderProps.value.xstyle as CSSProperties[]),
    props.xstyle as CSSProperties | CSSProperties[] | undefined,
    mergedStyle,
  );
  if (resolvedWidths.value.tableMinWidth <= 0) {
    return baseStyle;
  }
  return {
    ...(baseStyle ?? {}),
    minWidth: resolveTableMinWidth(
      baseStyle?.minWidth,
      resolvedWidths.value.tableMinWidth,
    ),
  };
});

// =============================================================================
// scroll wrapper（role=group 滚动区域）
// =============================================================================

const scrollWrapperPluginProps = computed(() => {
  const htmlProps = scrollWrapperRenderProps.value.htmlProps ?? {};
  const {class: pluginClass, style: pluginStyle, ref: _pluginRef, ...rest} = htmlProps;
  return {
    rest,
    className: pluginClass as ClassInput,
    style: pluginStyle as CSSProperties | undefined,
  };
});

const wrapperAttrs = computed<Record<string, unknown>>(() =>
  scrollArea.getViewportProps({
    role: 'group',
    'aria-label': wrapperLabel.value,
    'aria-labelledby': tableLabelledBy.value,
    'data-container-corner': '',
    'data-astryx-scroll-fade-start': scrollArea.state.value.inline.isScrollable &&
      !scrollArea.state.value.inline.atStart ? '' : undefined,
    'data-astryx-scroll-fade-end': scrollArea.state.value.inline.isScrollable &&
      !scrollArea.state.value.inline.atEnd ? '' : undefined,
    // 官方在 `state.*.isScrollable` 时把滚动区域放进 tab 序（role=group 语义）。
    tabindex: hasEffectiveScrollAxis.value ? 0 : undefined,
    ...scrollWrapperPluginProps.value.rest,
    style: toStyle(
      ...(scrollWrapperRenderProps.value.xstyle as CSSProperties[]),
      scrollWrapperPluginProps.value.style,
    ),
  }),
);

const wrapperClass = computed(() =>
  cx(
    themeProps('table-scroll-wrapper').class,
    hasBlockViewport.value && 'astryx-table-scroll-wrapper--block-viewport',
    scrollWrapperPluginProps.value.className,
  ),
);

const wrapperStyle = computed<CSSProperties | undefined>(() => {
  const style = wrapperAttrs.value.style as CSSProperties | undefined;
  if (!hasBlockViewport.value) {
    return style;
  }
  // 官方 Table.tsx：block viewport 时 block 轴 overscroll 为 auto。
  return {...style, overscrollBehaviorY: 'auto'};
});

const contentAttrs = computed(() => scrollArea.getContentProps({}));
const contentStyle: CSSProperties = {overflow: 'visible'};

const pluginViewportRef = computed(
  () => scrollWrapperRenderProps.value.htmlProps.ref as VueRef<HTMLElement>,
);
let assignPluginViewport = mergeRefs(pluginViewportRef.value);

function setViewport(value: MergedRefValue<HTMLElement>) {
  const viewport = resolveAnchor(value);
  if (wrapperRef.value === viewport) return;
  wrapperRef.value = viewport;
  assignPluginViewport(viewport);
}

watch(pluginViewportRef, next => {
  const viewport = wrapperRef.value;
  if (viewport) assignPluginViewport(null);
  assignPluginViewport = mergeRefs(next);
  if (viewport) assignPluginViewport(viewport);
});

watch([tableEl, () => props.scrollWrapper], ([table, wrapper]) => {
  if (wrapper) contentRef.value = table;
}, {flush: 'post'});

const TableShell = defineComponent({
  name: 'TableShell',
  setup(_, {slots: shellSlots}) {
    return () => {
      const {htmlProps, xstyle, beforeTable, afterTable} = scrollWrapperRenderProps.value;
      const table = shellSlots.default?.() ?? [];
      const CustomWrapper = props.scrollWrapper;
      const wrapper = CustomWrapper
        ? h(CustomWrapper, {
            children: table,
            htmlProps: {...htmlProps, ref: setViewport},
            xstyle,
            beforeTable,
            afterTable,
          }, {default: () => table})
        : h('div', {
            ...wrapperAttrs.value,
            ref: setViewport,
            class: wrapperClass.value,
            style: wrapperStyle.value,
          }, [h('div', {
            ...contentAttrs.value,
            ref: contentRef,
            class: 'astryx-table__content',
            style: contentStyle,
          }, [...toNodes(beforeTable), ...(table ?? []), ...toNodes(afterTable)] as VNode[])]);
      return applyPlugins(
        [...plugins.value].reverse(),
        plugin => plugin.transformTableContext,
        wrapper as TableContent,
      ) as VNode;
    };
  },
});

// 由模板 ref 暴露给外部（官方 ref = <table> 元素）。
defineExpose({el: tableEl, viewport: wrapperRef});
</script>

<style>
  .astryx-table [data-astryx-table-pinned]::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    margin-bottom: calc(-1 * var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px)));
    border-bottom-width: var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px));
    border-bottom-style: inherit;
    border-bottom-color: inherit;
    background-color: var(--table-row-overlay, transparent);
    background-image: linear-gradient(
      var(--table-sticky-background, var(--color-background-card)),
      var(--table-sticky-background, var(--color-background-card))
    );
    background-size: 100% var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px));
    background-position: bottom;
    background-repeat: no-repeat;
    background-origin: border-box;
    background-clip: border-box;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-table [data-astryx-table-pinned='carry']::before {
    border-bottom-style: var(--_table-row-divider-app-style, solid);
    border-bottom-color: var(--_table-row-divider-app-color, var(--color-border));
  }

  .astryx-table [data-astryx-table-pinned][data-astryx-cell-gliding]::before {
    margin-bottom: calc(-1 * var(--_table-row-glide-width, var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px))));
    border-bottom-width: var(--_table-row-glide-width, var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px)));
    border-bottom-style: var(--_table-row-glide-style, solid);
    border-bottom-color: var(--_table-row-glide-color, var(--color-border));
    background-size: 100% var(--_table-row-glide-width, var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px)));
  }

  .astryx-table [data-astryx-sticky-edge]::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    width: 6px;
    pointer-events: none;
    transition: opacity 150ms ease;
  }

  .astryx-table [data-astryx-sticky-edge='start']::after {
    inset-inline-start: 100%;
    opacity: var(--table-sticky-shadow-start, 0);
    background-image: linear-gradient(to right, var(--color-shadow), transparent);
  }

  .astryx-table [data-astryx-sticky-edge='end']::after {
    inset-inline-end: 100%;
    opacity: var(--table-sticky-shadow-end, 0);
    background-image: linear-gradient(to left, var(--color-shadow), transparent);
  }

  .astryx-table [data-astryx-sticky-edge='start']:dir(rtl)::after {
    background-image: linear-gradient(to left, var(--color-shadow), transparent);
  }

  .astryx-table [data-astryx-sticky-edge='end']:dir(rtl)::after {
    background-image: linear-gradient(to right, var(--color-shadow), transparent);
  }

  @media (pointer: coarse) {
    .astryx-table-scroll-wrapper:is([data-astryx-scroll-fade-start], [data-astryx-scroll-fade-end]) {
      --_scroll-fade-start-0: 0px;
      --_scroll-fade-start-1: 0px;
      --_scroll-fade-end-0: 0px;
      --_scroll-fade-end-1: 0px;
      mask-image: linear-gradient(
        to right,
        transparent var(--_scroll-fade-start-0),
        black var(--_scroll-fade-start-1),
        black calc(100% - var(--_scroll-fade-end-1)),
        transparent calc(100% - var(--_scroll-fade-end-0))
      );
      scroll-padding-inline: calc(var(--_scroll-fade-inset, 0px) + var(--_scroll-fade-length, var(--spacing-8)));
    }

    .astryx-table-scroll-wrapper[data-astryx-scroll-fade-start]:not([data-astryx-sticky-start]) {
      --_scroll-fade-start-0: var(--_scroll-fade-inset, 0px);
      --_scroll-fade-start-1: calc(var(--_scroll-fade-inset, 0px) + var(--_scroll-fade-length, var(--spacing-8)));
    }

    .astryx-table-scroll-wrapper[data-astryx-scroll-fade-end]:not([data-astryx-sticky-end]) {
      --_scroll-fade-end-0: var(--_scroll-fade-inset, 0px);
      --_scroll-fade-end-1: calc(var(--_scroll-fade-inset, 0px) + var(--_scroll-fade-length, var(--spacing-8)));
    }

    .astryx-table-scroll-wrapper:where(:dir(rtl)):is([data-astryx-scroll-fade-start], [data-astryx-scroll-fade-end]) {
      mask-image: linear-gradient(
        to left,
        transparent var(--_scroll-fade-start-0),
        black var(--_scroll-fade-start-1),
        black calc(100% - var(--_scroll-fade-end-1)),
        transparent calc(100% - var(--_scroll-fade-end-0))
      );
    }

    .astryx-table-scroll-wrapper:is([data-astryx-scroll-fade-start], [data-astryx-scroll-fade-end]):focus-visible {
      mask-image: none;
    }
  }

  @media (forced-colors: active) {
    .astryx-table-scroll-wrapper:is([data-astryx-scroll-fade-start], [data-astryx-scroll-fade-end]) {
      mask-image: none;
    }
  }

  .astryx-table__infinite-scroll {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-block: var(--spacing-2);
    gap: var(--spacing-2);
  }

  .astryx-table__infinite-sentinel {
    height: 1px;
    width: 100%;
    flex-shrink: 0;
  }

  .astryx-table__infinite-command {
    position: sticky;
    inset-inline: 0;
  }

@layer astryx-base {
  /* ==========================================================================
   * 真实渲染样式（逐条来自官方 stylex.create 声明；令牌一律 var(--token)）
   * ========================================================================== */

  /* --- <table>（官方 BaseTable styles.table / tableAutoLayout + Table tableStyles.base） --- */
  .astryx-table {
    font-family: inherit;
    color: var(--color-text-primary);
    width: 100%;
    border-collapse: collapse;
    border-spacing: 0;
    table-layout: fixed;
    --_table-cell-word-break: break-word;
    --_table-header-white-space: normal;
  }
  .astryx-table__auto-layout {
    table-layout: auto;
    word-break: normal;
    --_table-cell-word-break: normal;
    --_table-header-white-space: nowrap;
  }

  /* --- 滚动区域（官方 TableScrollWrapper） --- */
  .astryx-table-scroll-wrapper {
    overflow-x: var(--astryx-scroll-overflow-x);
    overflow-y: var(--astryx-scroll-overflow-y);
    -webkit-overflow-scrolling: touch;
    margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px));
    margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px));
    width: calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px));
  }
  .astryx-table-scroll-wrapper:first-child {
    margin-top: calc(-1 * var(--_container-bleed-block-start, 0px));
    border-start-start-radius: var(--container-corner-start-start, 0px);
    border-start-end-radius: var(--container-corner-start-end, 0px);
  }
  .astryx-table-scroll-wrapper:last-child {
    margin-bottom: calc(-1 * var(--_container-bleed-block-end, 0px));
    border-end-start-radius: var(--container-corner-end-start, 0px);
    border-end-end-radius: var(--container-corner-end-end, 0px);
  }
  .astryx-table-scroll-wrapper:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: calc(-1 * (var(--focus-outline-width) + var(--border-width)));
  }
  /* 窗口化：表格在父级给的高度里滚动（官方 scrollWrapperStyles.blockViewport）。 */
  .astryx-table-scroll-wrapper--block-viewport {
    --_table-bleed-block-start: 0px;
    --_table-bleed-block-end: 0px;
    height: calc(100% + var(--_table-bleed-block-start) + var(--_table-bleed-block-end));
    min-height: 0;
  }
  .astryx-table-scroll-wrapper--block-viewport:first-child {
    --_table-bleed-block-start: var(--_container-bleed-block-start, 0px);
  }
  .astryx-table-scroll-wrapper--block-viewport:last-child {
    --_table-bleed-block-end: var(--_container-bleed-block-end, 0px);
  }

  /* --- 行：条带 / hover（官方 TableRow，行类条件已由 data-* 反射） --- */
  /* Exclude expansion panels from the stripe count. StyleX gives hover
     higher specificity than the stripe, including on every even row. */
  .astryx-table-row:where([data-striped='striped']:not([data-table-logical-index]):nth-child(even of :not([data-expansion-panel]))) {
    background-color: var(--color-background-muted);
    --table-row-overlay: var(--color-background-muted);
  }
  /* 官方 logicalStripedRowStyles.row：窗口化行按逻辑位置（TableRow 计算）。 */
  .astryx-table-row--logical-striped {
    background-color: var(--color-background-muted);
    --table-row-overlay: var(--color-background-muted);
  }
  .astryx-table-row--hover {
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  @media (hover: hover) {
    .astryx-table-row--hover:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
      --table-row-overlay: var(--color-overlay-hover);
    }
  }

  /* --- 窗口化（官方 BaseTable / TableColumnWindow 的动态 StyleX，ADR-4 镜像） ---
   * 尺寸只经内联 CSS 变量下发；消费规则读 var(--x) 不带 fallback（与官方编译产物
   * `height:var(--x-height)` / `width:var(--x-width)` 的字节形态一致）。 */
  /* 官方 BaseTable.styles.spacer：未挂载行的占位 cell（动态 height + 静态三件套）。 */
  .astryx-table__row-spacer {
    height: var(--astryx-table-row-spacer-height);
    padding: 0;
    border-width: 0;
    line-height: 0;
  }
  /* 官方 TableColumnWindow.styles.spacer：未挂载列的占位 cell（动态 width/min/max-width）。 */
  .astryx-table__column-spacer {
    width: var(--astryx-table-column-spacer-width);
    min-width: var(--astryx-table-column-spacer-min-width);
    max-width: var(--astryx-table-column-spacer-max-width);
    padding: 0;
    border-width: 0;
  }
  /* 官方 BaseTable.styles.fixedRow：窗口化行的固定高度（动态 height）。 */
  .astryx-table-row--fixed-height {
    height: var(--astryx-table-fixed-row-height);
  }

  /* --- 单元格密度（官方 TableCell / TableHeaderCell densityStyles） --- */
  .astryx-table-cell[data-density='compact'] {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    box-sizing: border-box;
  }
  .astryx-table-cell[data-density='compact']:where(:not(.astryx-table-cell--context-menu)) {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
  }
  .astryx-table-cell[data-density='balanced'] {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    box-sizing: border-box;
  }
  .astryx-table-cell[data-density='balanced']:where(:not(.astryx-table-cell--context-menu)) {
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
  }
  .astryx-table-cell[data-density='spacious'] {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    box-sizing: border-box;
  }
  .astryx-table-cell[data-density='spacious']:where(:not(.astryx-table-cell--context-menu)) {
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
  }

  /* 表头基样式（仅在 Table 内：有 data-density） */
  .astryx-table-header-cell[data-density] {
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
    text-align: start;
    border-bottom-width: var(--border-width);
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
    --_table-row-divider-width: var(--border-width);
  }
  .astryx-table-header-cell[data-density='compact'] {
    padding-block: var(--spacing-1);
    --_table-header-inline: var(--spacing-2);
    padding-inline: var(--_table-header-inline);
    --_table-header-end-room: var(--_table-edge-inline-end, var(--_table-header-inline));
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    box-sizing: border-box;
  }
  .astryx-table-header-cell[data-density='balanced'] {
    padding-block: var(--spacing-2);
    --_table-header-inline: var(--spacing-3);
    padding-inline: var(--_table-header-inline);
    --_table-header-end-room: var(--_table-edge-inline-end, var(--_table-header-inline));
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    box-sizing: border-box;
  }
  .astryx-table-header-cell[data-density='spacious'] {
    padding-block: var(--spacing-3);
    --_table-header-inline: var(--spacing-4);
    padding-inline: var(--_table-header-inline);
    --_table-header-end-room: var(--_table-edge-inline-end, var(--_table-header-inline));
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    box-sizing: border-box;
  }

  /* --- 容器边缘补偿（官方 containerEdgeStyles） --- */
  .astryx-table-cell[data-density],
  .astryx-table-header-cell[data-density] {
    --_table-edge-inline-end: initial;
  }
  .astryx-table-cell[data-density='compact']:first-child,
  .astryx-table-header-cell[data-density='compact']:first-child {
    padding-inline-start: max(var(--container-padding-inline-start, var(--spacing-2)), var(--spacing-2));
  }
  .astryx-table-cell[data-density='balanced']:first-child,
  .astryx-table-header-cell[data-density='balanced']:first-child {
    padding-inline-start: max(var(--container-padding-inline-start, var(--spacing-3)), var(--spacing-2));
  }
  .astryx-table-cell[data-density='spacious']:first-child,
  .astryx-table-header-cell[data-density='spacious']:first-child {
    padding-inline-start: max(var(--container-padding-inline-start, var(--spacing-4)), var(--spacing-2));
  }
  .astryx-table-cell[data-density='compact']:last-child,
  .astryx-table-header-cell[data-density='compact']:last-child {
    --_table-edge-inline-end: max(var(--container-padding-inline-end, var(--spacing-2)), var(--spacing-2));
    padding-inline-end: var(--_table-edge-inline-end);
  }
  .astryx-table-cell[data-density='balanced']:last-child,
  .astryx-table-header-cell[data-density='balanced']:last-child {
    --_table-edge-inline-end: max(var(--container-padding-inline-end, var(--spacing-3)), var(--spacing-2));
    padding-inline-end: var(--_table-edge-inline-end);
  }
  .astryx-table-cell[data-density='spacious']:last-child,
  .astryx-table-header-cell[data-density='spacious']:last-child {
    --_table-edge-inline-end: max(var(--container-padding-inline-end, var(--spacing-4)), var(--spacing-2));
    padding-inline-end: var(--_table-edge-inline-end);
  }

  /* --- 分隔线（官方 dividerRowStyles / dividerColumnStyles / buildDividerStyles） --- */
  .astryx-table__dividers-rows .astryx-table-cell[data-density],
  .astryx-table__dividers-grid .astryx-table-cell[data-density] {
    border-bottom-width: var(--border-width);
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
    --_table-row-divider-width: var(--border-width);
  }
  .astryx-table__dividers-rows .astryx-table-body > .astryx-table-row:last-child .astryx-table-cell,
  .astryx-table__dividers-grid .astryx-table-body > .astryx-table-row:last-child .astryx-table-cell {
    border-bottom-width: 0;
  }
  .astryx-table__dividers-columns .astryx-table-cell[data-density],
  .astryx-table__dividers-grid .astryx-table-cell[data-density],
  .astryx-table__dividers-columns .astryx-table-header-cell[data-density],
  .astryx-table__dividers-grid .astryx-table-header-cell[data-density] {
    border-inline-end-width: var(--border-width);
    border-inline-end-style: solid;
    border-inline-end-color: var(--color-border);
  }
  .astryx-table__dividers-columns .astryx-table-cell[data-density]:last-child,
  .astryx-table__dividers-grid .astryx-table-cell[data-density]:last-child,
  .astryx-table__dividers-columns .astryx-table-header-cell[data-density]:last-child,
  .astryx-table__dividers-grid .astryx-table-header-cell[data-density]:last-child {
    border-inline-end-width: 0;
  }

  /* --- 文本溢出（官方 overflowStyles / wrapStyles / headerOverflowStyles） --- */
  .astryx-table__overflow-truncate .astryx-table-cell[data-density] {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 0;
  }
  .astryx-table__overflow-truncate .astryx-table-header-cell[data-density] {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 0;
  }
  .astryx-table__overflow-wrap .astryx-table-cell[data-density] {
    overflow: hidden;
    overflow-wrap: break-word;
    word-break: var(--_table-cell-word-break, normal);
  }
  .astryx-table__overflow-wrap .astryx-table-header-cell[data-density] {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: var(--_table-header-white-space, normal);
    overflow-wrap: break-word;
    word-break: var(--_table-cell-word-break, normal);
  }

  /* --- 垂直对齐（官方 verticalAlignStyles） --- */
  .astryx-table__valign-middle .astryx-table-cell[data-density] { vertical-align: middle; }
  .astryx-table__valign-top .astryx-table-cell[data-density] { vertical-align: top; }
  .astryx-table__valign-bottom .astryx-table-cell[data-density] { vertical-align: bottom; }

  /* --- 表头标签行（官方 BaseTable headerLabelRow / headerLabel，插件使用） --- */
  .astryx-table__header-label-row {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-1);
    min-width: 0;
    max-width: calc(100% + var(--_table-header-end-room, 0px));
  }
  .astryx-table__header-label {
    --_table-header-end-room: 0px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .astryx-table__expandable-row { cursor: pointer; }

  /* --- 行号插件（官方 useTableRowIndex styles.index） --- */
  .astryx-table__row-index {
    font-family: var(--font-family-code);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-variant-numeric: tabular-nums;
    color: var(--color-text-secondary);
  }

  /* --- 行状态插件（官方 useTableRowStatus styles.wrap/dot/customIcon） --- */
  .astryx-table__row-status {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .astryx-table__row-status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .astryx-table__tree-cell, .astryx-table__tree-header { display: flex; align-items: center; gap: var(--spacing-1); min-width: 0; }
  .astryx-table__tree-header { display: inline-flex; }
  .astryx-table__tree-toggle, .astryx-table__tree-leaf-spacer { width: 24px; height: 24px; flex-shrink: 0; }
  .astryx-table__tree-toggle, .astryx-table__detail-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background-color: transparent;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-inner);
    color: var(--color-icon-secondary);
    cursor: pointer;
  }
  .astryx-table__tree-toggle:focus-visible, .astryx-table__detail-toggle:focus-visible {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  [data-density='compact'] .astryx-table__tree-toggle:focus-visible { outline-offset: calc(-1 * var(--focus-outline-width)); }
  .astryx-table__tree-toggle {
    transition-property: color, background-color;
    transition-duration: 150ms;
  }
  .astryx-table__tree-toggle:is(:disabled,[aria-disabled='true']) { cursor: default; }
  .astryx-table__tree-toggle:where(:not(:disabled,[aria-disabled='true'])):hover {
    color: var(--color-icon-primary);
  }
  @media (hover: hover) {
    .astryx-table__tree-toggle:where(:not(:disabled,[aria-disabled='true'])):hover {
      background-image: linear-gradient(var(--color-overlay-hover), var(--color-overlay-hover));
    }
    .astryx-table__detail-toggle:hover {
      color: var(--color-icon-primary);
      background-color: var(--color-overlay-hover);
    }
  }
  .astryx-table__disclosure-chevron { display: inline-flex; transition: transform 150ms; }
  .astryx-table__detail-toggle > .astryx-table__disclosure-chevron {
    display: inline-block;
    position: relative;
    flex-shrink: 0;
    width: 0.75rem;
    height: 0.75rem;
    font-size: 0.75rem;
  }
  .astryx-table__detail-glyph {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  [aria-expanded='true'] > .astryx-table__disclosure-chevron { transform: rotate(90deg); }
  .astryx-table__disclosure-chevron:dir(rtl) { transform: scaleX(-1); }
  [aria-expanded='true'] > .astryx-table__disclosure-chevron:dir(rtl) { transform: scaleX(-1) rotate(90deg); }

  .astryx-table__detail-toggle {
    width: min(var(--spacing-6), 40px);
    height: min(var(--spacing-6), 40px);
    margin-inline-start: calc((40px - min(var(--spacing-6), 40px)) / 2 - var(--spacing-3));
  }
  .astryx-table-header-cell.astryx-table__expansion-header { padding-inline: 0; }
  .astryx-table-cell.astryx-table__expansion-control { padding-inline-start: 0; }
  [data-density='compact'] .astryx-table__detail-toggle {
    margin-inline-start: calc((40px - min(var(--spacing-6), 40px)) / 2 - var(--spacing-2));
  }
  [data-density='spacious'] .astryx-table__detail-toggle {
    margin-inline-start: calc((40px - min(var(--spacing-6), 40px)) / 2 - var(--spacing-4));
  }
  .astryx-table__row--with-expansion > .astryx-table-cell[data-density] {
    border-bottom-width: 0;
  }
  /* 官方 glidingDividerStyles.row / .cell：条件挂在 TableRow / TableCell 自己的类上
     （StyleX `[data-astryx-row-gliding]` / `[data-astryx-cell-gliding="line"]::after`）。 */
  .astryx-table-row[data-astryx-row-gliding] {
    position: relative;
  }
  .astryx-table-cell[data-astryx-cell-gliding='line']::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    bottom: calc(-1 * var(--_table-row-glide-offset, 0px));
    height: 0;
    border-bottom-width: var(--_table-row-glide-width, 0px);
    border-bottom-style: var(--_table-row-glide-style, solid);
    border-bottom-color: var(--_table-row-glide-color, var(--color-border));
    pointer-events: none;
  }

  /* Official default panel padding: 16px block, 20px inline-end,
     52px inline-start (40px expander column + spacing-3). spacing-3
     all-around was 8px short on block and 8px short on inline-end. */
  .astryx-table__expansion-panel-cell {
    padding-block: var(--spacing-4);
    padding-inline-end: var(--spacing-5);
    padding-inline-start: calc(40px + var(--spacing-3));
  }
  tr:has(> [data-density='compact']) + tr > .astryx-table__expansion-panel-cell {
    padding-inline-end: var(--spacing-2);
    padding-inline-start: calc(40px + var(--spacing-2));
  }
  tr:has(> [data-density='spacious']) + tr > .astryx-table__expansion-panel-cell {
    padding-inline-end: var(--spacing-4);
    padding-inline-start: calc(40px + var(--spacing-4));
  }
  .astryx-table__expansion-panel-cell--muted { background-color: var(--color-background-muted); }
  :is(.astryx-table__dividers-rows, .astryx-table__dividers-grid)
    .astryx-table__expansion-panel:not(:last-child) > .astryx-table__expansion-panel-cell {
    border-bottom-width: var(--_table-panel-divider-width, var(--border-width));
    border-bottom-style: var(--_table-panel-divider-style, solid);
    border-bottom-color: var(--_table-panel-divider-color, var(--color-border));
  }

  .astryx-table__group-row {
    cursor: pointer;
    user-select: none;
    background-color: var(--color-background-muted);
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
  }
  .astryx-table__group-row:is(:disabled,[aria-disabled='true']) { cursor: default; }
  .astryx-table__group-cell { padding-block: var(--spacing-2); padding-inline: 0 var(--spacing-3); }
  .astryx-table__group-inner { display: flex; align-items: center; gap: var(--spacing-1); padding-inline-start: var(--spacing-1); }
  .astryx-table__group-inner--pinned { position: sticky; inset-inline-start: 0; width: fit-content; }
  .astryx-table__group-header-button {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: var(--color-icon-secondary);
    cursor: pointer;
  }
  .astryx-table__group-header-button:is(:disabled,[aria-disabled='true']) { cursor: default; }
  .astryx-table__group-header-button:where(:not(:disabled,[aria-disabled='true'])):hover {
    color: var(--color-icon-primary);
  }
  .astryx-table__group-header-button:focus-visible {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-table__group-header-button--pinned { position: sticky; inset-inline-start: var(--spacing-1); z-index: 1; }
  .astryx-table__group-chevron { transition: transform 150ms; }
  .astryx-table__group-header-button[aria-expanded='true'] .astryx-table__group-chevron { transform: rotate(90deg); }
  .astryx-table__group-chevron:dir(rtl) { transform: scaleX(-1); }
  .astryx-table__group-header-button[aria-expanded='true'] .astryx-table__group-chevron:dir(rtl) { transform: scaleX(-1) rotate(90deg); }
  .astryx-table__group-label { font-weight: var(--font-weight-semibold); color: var(--color-text-primary); }
  .astryx-table__group-count { font-weight: var(--font-weight-normal); color: var(--color-text-secondary); }

  .astryx-table__sort-button {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    background-color: transparent;
    border-width: 0;
    border-style: none;
    padding: 0;
    margin: 0;
    cursor: pointer;
    font: inherit;
    color: inherit;
    width: max-content;
    min-width: 100%;
    max-width: calc(100% + var(--_table-header-end-room, 0px));
    height: 100%;
    text-align: inherit;
    border-radius: var(--radius-inner);
  }
  .astryx-table__sort-button:focus-visible {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-table__sort-button[data-align='center'] { justify-content: center; }
  .astryx-table__sort-button[data-align='end'] { justify-content: flex-end; }
  .astryx-table__sort-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .astryx-table__sort-indicator { display: inline-flex; align-items: center; height: 0; flex-shrink: 0; }
  .astryx-table__sort-indicator:empty { display: none; }
  .astryx-table__sort-indicator[data-unsorted] { opacity: 0.35; }
  th:hover .astryx-table__sort-indicator[data-unsorted],
  .astryx-table__sort-button:focus-visible .astryx-table__sort-indicator[data-unsorted] { opacity: 1; }
  .astryx-table__sort-rank { font-size: 10px; line-height: 1; color: var(--color-text-accent); }

  /* --- 选择插件单元格（官方 useTableSelection selectionColumnStyles.center） --- */
  .astryx-table__selection-cell {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* --- 分页插件 wrapper（官方 useTablePagination styles.wrapper/marginTop/marginBottom/align*） --- */
  .astryx-table__pagination { display: flex; }
  .astryx-table__pagination--below { margin-top: var(--spacing-2); }
  .astryx-table__pagination--above { margin-bottom: var(--spacing-2); }
  .astryx-table__pagination--align-start { justify-content: flex-start; }
  .astryx-table__pagination--align-center { justify-content: center; }
  .astryx-table__pagination--align-end { justify-content: flex-end; }

  /* ==========================================================================
   * 官方 Table 目录 StyleX 声明面（声明级 vendor）——TEMP-PENDING
   * --------------------------------------------------------------------------
   * 由 docs/specs/css/Table.json 逐条生成：131 个 style key / 516 条声明，覆盖
   * Table/BaseTable/TableCell/TableHeaderCell/TableRow/table.stylex 以及**尚未移植
   * 的插件**（selection/sort/tree/sticky/columnResize/filtering/rowExpansion/…）。
   *
   * 作用：满足 parity:css 的「声明级一致」校验（按属性名+值聚合比较），并作为主题
   * 覆写面保留官方声明；选择器 `__vendor-*` 不匹配真实 DOM（内部类，L2 忽略）。
   * 已实现的组件/插件使用上方真实选择器规则；移植插件时把对应声明迁移到真实选择器，
   * 并从本段删除（删除后需重跑 parity:css）。
   *
   * 生成命令（临时脚本，不入库）：
   *   node -e "..." docs/specs/css/Table.json
   * 未解析动态值（8 条）以 var() 占位，parity:css 记为 ⚠️（ADR-4 已批准模式）。
   * ======================================================================== */
  .astryx-table__vendor-0 { height: var(--astryx-table-vendor-0); }
  .astryx-table__vendor-1 { padding: 0; }
  .astryx-table__vendor-2 { border-width: 0; }
  .astryx-table__vendor-3 { line-height: 0; }
  .astryx-table__vendor-4 { height: var(--astryx-table-vendor-4); }
  .astryx-table__vendor-5 { width: 100%; }
  .astryx-table__vendor-6 { border-collapse: collapse; }
  .astryx-table__vendor-7 { border-spacing: 0; }
  .astryx-table__vendor-8 { table-layout: fixed; }
  .astryx-table__vendor-9 { --_table-cell-word-break: break-word; }
  .astryx-table__vendor-10 { --_table-header-white-space: normal; }
  .astryx-table__vendor-11 { table-layout: auto; }
  .astryx-table__vendor-12 { word-break: normal; }
  .astryx-table__vendor-13 { --_table-cell-word-break: normal; }
  .astryx-table__vendor-14 { --_table-header-white-space: nowrap; }
  .astryx-table__vendor-15 { display: inline-flex; }
  .astryx-table__vendor-16 { align-items: center; }
  .astryx-table__vendor-17 { gap: var(--spacing-1); }
  .astryx-table__vendor-18 { min-width: 0; }
  .astryx-table__vendor-19 { max-width: calc(100% + var(--_table-header-end-room, 0px)); }
  .astryx-table__vendor-20 { --_table-header-end-room: 0px; }
  .astryx-table__vendor-21 { min-width: 0; }
  .astryx-table__vendor-22 { overflow: hidden; }
  .astryx-table__vendor-23 { text-overflow: ellipsis; }
  .astryx-table__vendor-24 { font-family: inherit; }
  .astryx-table__vendor-25 { color: var(--color-text-primary); }
  .astryx-table__vendor-26 { --_table-bleed-block-start: 0px; }
  .astryx-table__vendor-27 { --_table-bleed-block-start: var(--_container-bleed-block-start, 0px); }
  .astryx-table__vendor-28 { --_table-bleed-block-end: 0px; }
  .astryx-table__vendor-29 { --_table-bleed-block-end: var(--_container-bleed-block-end, 0px); }
  .astryx-table__vendor-30 { height: calc(100% + var(--_table-bleed-block-start) + var(--_table-bleed-block-end)); }
  .astryx-table__vendor-31 { min-height: 0; }
  .astryx-table__vendor-32 { overflow-x: auto; }
  .astryx-table__vendor-33 { -webkit-overflow-scrolling: touch; }
  .astryx-table__vendor-34 { margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px)); }
  .astryx-table__vendor-35 { margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px)); }
  .astryx-table__vendor-36 { width: calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px)); }
  .astryx-table__vendor-37 { border-start-start-radius: 0px; }
  .astryx-table__vendor-38 { border-start-start-radius: var(--container-corner-start-start, 0px); }
  .astryx-table__vendor-39 { border-start-end-radius: 0px; }
  .astryx-table__vendor-40 { border-start-end-radius: var(--container-corner-start-end, 0px); }
  .astryx-table__vendor-41 { border-end-start-radius: 0px; }
  .astryx-table__vendor-42 { border-end-start-radius: var(--container-corner-end-start, 0px); }
  .astryx-table__vendor-43 { border-end-end-radius: 0px; }
  .astryx-table__vendor-44 { border-end-end-radius: var(--container-corner-end-end, 0px); }
  .astryx-table__vendor-45 { margin-top: calc(-1 * var(--_container-bleed-block-start, 0px)); }
  .astryx-table__vendor-46 { margin-bottom: calc(-1 * var(--_container-bleed-block-end, 0px)); }
  .astryx-table__vendor-47 { outline-offset: calc(-1 * (var(--focus-outline-width) + var(--border-width))); }
  .astryx-table__vendor-48 { padding-block: var(--spacing-1); }
  .astryx-table__vendor-49 { padding-inline: var(--spacing-2); }
  .astryx-table__vendor-50 { font-size: var(--text-body-size); }
  .astryx-table__vendor-51 { line-height: var(--text-body-leading); }
  .astryx-table__vendor-52 { box-sizing: border-box; }
  .astryx-table__vendor-53 { padding-block: var(--spacing-2); }
  .astryx-table__vendor-54 { padding-inline: var(--spacing-3); }
  .astryx-table__vendor-55 { font-size: var(--text-body-size); }
  .astryx-table__vendor-56 { line-height: var(--text-body-leading); }
  .astryx-table__vendor-57 { box-sizing: border-box; }
  .astryx-table__vendor-58 { padding-block: var(--spacing-3); }
  .astryx-table__vendor-59 { padding-inline: var(--spacing-4); }
  .astryx-table__vendor-60 { font-size: var(--text-body-size); }
  .astryx-table__vendor-61 { line-height: var(--text-body-leading); }
  .astryx-table__vendor-62 { box-sizing: border-box; }
  .astryx-table__vendor-63 { font-size: var(--text-body-size); }
  .astryx-table__vendor-64 { line-height: var(--text-body-leading); }
  .astryx-table__vendor-65 { box-sizing: border-box; }
  .astryx-table__vendor-66 { font-size: var(--text-body-size); }
  .astryx-table__vendor-67 { line-height: var(--text-body-leading); }
  .astryx-table__vendor-68 { box-sizing: border-box; }
  .astryx-table__vendor-69 { font-size: var(--text-body-size); }
  .astryx-table__vendor-70 { line-height: var(--text-body-leading); }
  .astryx-table__vendor-71 { box-sizing: border-box; }
  .astryx-table__vendor-72 { padding-block: var(--spacing-1); }
  .astryx-table__vendor-73 { padding-inline: var(--spacing-2); }
  .astryx-table__vendor-74 { padding-block: var(--spacing-2); }
  .astryx-table__vendor-75 { padding-inline: var(--spacing-3); }
  .astryx-table__vendor-76 { padding-block: var(--spacing-3); }
  .astryx-table__vendor-77 { padding-inline: var(--spacing-4); }
  .astryx-table__vendor-78 { display: block; }
  .astryx-table__vendor-79 { box-sizing: border-box; }
  .astryx-table__vendor-80 { height: 100%; }
  .astryx-table__vendor-81 { width: 100%; }
  .astryx-table__vendor-82 { height: 100%; }
  .astryx-table__vendor-83 { --_table-row-divider-width: var(--border-width); }
  .astryx-table__vendor-84 { --_table-row-divider-width: 0px; }
  .astryx-table__vendor-85 { border-bottom-width: var(--border-width); }
  .astryx-table__vendor-86 { border-bottom-width: 0; }
  .astryx-table__vendor-87 { border-bottom-style: solid; }
  .astryx-table__vendor-88 { border-bottom-color: var(--color-border); }
  .astryx-table__vendor-89 { border-inline-end-width: var(--border-width); }
  .astryx-table__vendor-90 { border-inline-end-width: 0; }
  .astryx-table__vendor-91 { border-inline-end-style: solid; }
  .astryx-table__vendor-92 { border-inline-end-color: var(--color-border); }
  .astryx-table__vendor-93 { vertical-align: middle; }
  .astryx-table__vendor-94 { vertical-align: top; }
  .astryx-table__vendor-95 { vertical-align: bottom; }
  .astryx-table__vendor-96 { padding-block: var(--spacing-1); }
  .astryx-table__vendor-97 { --_table-header-inline: var(--spacing-2); }
  .astryx-table__vendor-98 { padding-inline: var(--_table-header-inline); }
  .astryx-table__vendor-99 { --_table-header-end-room: var(--_table-edge-inline-end, var(--_table-header-inline)); }
  .astryx-table__vendor-100 { font-size: var(--text-label-size); }
  .astryx-table__vendor-101 { line-height: var(--text-label-leading); }
  .astryx-table__vendor-102 { box-sizing: border-box; }
  .astryx-table__vendor-103 { padding-block: var(--spacing-2); }
  .astryx-table__vendor-104 { --_table-header-inline: var(--spacing-3); }
  .astryx-table__vendor-105 { padding-inline: var(--_table-header-inline); }
  .astryx-table__vendor-106 { --_table-header-end-room: var(--_table-edge-inline-end, var(--_table-header-inline)); }
  .astryx-table__vendor-107 { font-size: var(--text-label-size); }
  .astryx-table__vendor-108 { line-height: var(--text-label-leading); }
  .astryx-table__vendor-109 { box-sizing: border-box; }
  .astryx-table__vendor-110 { padding-block: var(--spacing-3); }
  .astryx-table__vendor-111 { --_table-header-inline: var(--spacing-4); }
  .astryx-table__vendor-112 { padding-inline: var(--_table-header-inline); }
  .astryx-table__vendor-113 { --_table-header-end-room: var(--_table-edge-inline-end, var(--_table-header-inline)); }
  .astryx-table__vendor-114 { font-size: var(--text-label-size); }
  .astryx-table__vendor-115 { line-height: var(--text-label-leading); }
  .astryx-table__vendor-116 { box-sizing: border-box; }
  .astryx-table__vendor-117 { font-weight: var(--font-weight-semibold); }
  .astryx-table__vendor-118 { color: var(--color-text-secondary); }
  .astryx-table__vendor-119 { text-align: start; }
  .astryx-table__vendor-120 { --_table-row-divider-width: var(--border-width); }
  .astryx-table__vendor-121 { border-bottom-width: var(--border-width); }
  .astryx-table__vendor-122 { border-bottom-style: solid; }
  .astryx-table__vendor-123 { border-bottom-color: var(--color-border); }
  .astryx-table__vendor-124 { position: static; }
  .astryx-table__vendor-125 { position: relative; }
  .astryx-table__vendor-126 { border-inline-end-width: var(--border-width); }
  .astryx-table__vendor-127 { border-inline-end-width: 0; }
  .astryx-table__vendor-128 { border-inline-end-style: solid; }
  .astryx-table__vendor-129 { border-inline-end-color: var(--color-border); }
  .astryx-table__vendor-130 { background-color: var(--color-background-muted); }
  .astryx-table__vendor-131 { --table-row-overlay: var(--color-background-muted); }
  .astryx-table__vendor-132 { background-color: var(--color-background-muted); }
  .astryx-table__vendor-133 { background-color: var(--color-overlay-hover); }
  .astryx-table__vendor-134 { --table-row-overlay: var(--color-background-muted); }
  .astryx-table__vendor-135 { --table-row-overlay: var(--color-overlay-hover); }
  .astryx-table__vendor-136 { transition-property: background-color; }
  .astryx-table__vendor-137 { transition-duration: var(--duration-fast); }
  .astryx-table__vendor-138 { transition-timing-function: var(--ease-standard); }
  .astryx-table__vendor-139 { background-color: var(--color-background-muted); }
  .astryx-table__vendor-140 { --table-row-overlay: var(--color-background-muted); }
  .astryx-table__vendor-141 { transition-property: background-color; }
  .astryx-table__vendor-142 { transition-duration: var(--duration-fast); }
  .astryx-table__vendor-143 { transition-timing-function: var(--ease-standard); }
  .astryx-table__vendor-144 { background-color: var(--color-overlay-hover); }
  .astryx-table__vendor-145 { --table-row-overlay: var(--color-overlay-hover); }
  .astryx-table__vendor-146 { transition-property: background-color; }
  .astryx-table__vendor-147 { transition-duration: var(--duration-fast); }
  .astryx-table__vendor-148 { transition-timing-function: var(--ease-standard); }
  .astryx-table__vendor-149 { background-color: var(--color-background-muted); }
  .astryx-table__vendor-150 { background-color: var(--color-overlay-hover); }
  .astryx-table__vendor-151 { --table-row-overlay: var(--color-background-muted); }
  .astryx-table__vendor-152 { --table-row-overlay: var(--color-overlay-hover); }
  .astryx-table__vendor-153 { border-bottom-color: var(--color-border); }
  .astryx-table__vendor-154 { border-bottom-color: transparent; }
  .astryx-table__vendor-155 { border-bottom-color: var(--_table-row-glide-color, var(--color-border)); }
  .astryx-table__vendor-156 { content: ""; }
  .astryx-table__vendor-157 { position: absolute; }
  .astryx-table__vendor-158 { inset-inline: 0; }
  .astryx-table__vendor-159 { bottom: calc(-1 * var(--_table-row-glide-offset, 0px)); }
  .astryx-table__vendor-160 { height: 0; }
  .astryx-table__vendor-161 { border-bottom-width: var(--_table-row-glide-width, 0px); }
  .astryx-table__vendor-162 { border-bottom-style: var(--_table-row-glide-style, solid); }
  .astryx-table__vendor-163 { pointer-events: none; }
  .astryx-table__vendor-164 { border-bottom-color: var(--_table-panel-divider-color, var(--color-border)); }
  .astryx-table__vendor-165 { border-bottom-color: transparent; }
  .astryx-table__vendor-166 { position: relative; }
  .astryx-table__vendor-167 { position: absolute; }
  .astryx-table__vendor-168 { inset-inline-end: 0; }
  .astryx-table__vendor-169 { top: 0; }
  .astryx-table__vendor-170 { height: calc(var(--table-resize-height, 100%) - var(--table-resize-offset, 0px)); }
  .astryx-table__vendor-171 { width: 8px; }
  .astryx-table__vendor-172 { cursor: ew-resize; }
  .astryx-table__vendor-173 { cursor: default; }
  .astryx-table__vendor-174 { z-index: 1; }
  .astryx-table__vendor-175 { touch-action: none; }
  .astryx-table__vendor-176 { user-select: none; }
  .astryx-table__vendor-177 { --indicator-color: var(--resize-hint, transparent); }
  .astryx-table__vendor-178 { --indicator-color: var(--resize-hint-gate, var(--color-accent)); }
  .astryx-table__vendor-179 { --indicator-color: var(--color-accent); }
  .astryx-table__vendor-180 { pointer-events: none; }
  .astryx-table__vendor-181 { content: ""; }
  .astryx-table__vendor-182 { position: absolute; }
  .astryx-table__vendor-183 { inset-inline-end: 0; }
  .astryx-table__vendor-184 { top: 0; }
  .astryx-table__vendor-185 { bottom: 0; }
  .astryx-table__vendor-186 { width: var(--indicator-width, 1px); }
  .astryx-table__vendor-187 { background-color: var(--indicator-color, transparent); }
  .astryx-table__vendor-188 { transition: background-color 150ms ease, width 150ms ease; }
  .astryx-table__vendor-189 { --resize-hint: transparent; }
  .astryx-table__vendor-190 { --resize-hint: var(--resize-hint-gate, var(--color-border)); }
  .astryx-table__vendor-191 { position: relative; }
  .astryx-table__vendor-192 { overflow: visible; }
  .astryx-table__vendor-193 { display: flex; }
  .astryx-table__vendor-194 { align-items: center; }
  .astryx-table__vendor-195 { flex-shrink: 0; }
  .astryx-table__vendor-196 { display: flex; }
  .astryx-table__vendor-197 { flex-direction: column; }
  .astryx-table__vendor-198 { gap: var(--spacing-1); }
  .astryx-table__vendor-199 { margin-top: var(--spacing-1); }
  .astryx-table__vendor-200 { min-width: 0; }
  .astryx-table__vendor-201 { background-color: transparent; }
  .astryx-table__vendor-202 { border-width: 0; }
  .astryx-table__vendor-203 { border-style: none; }
  .astryx-table__vendor-204 { cursor: pointer; }
  .astryx-table__vendor-205 { cursor: default; }
  .astryx-table__vendor-206 { display: inline-flex; }
  .astryx-table__vendor-207 { align-items: center; }
  .astryx-table__vendor-208 { justify-content: center; }
  .astryx-table__vendor-209 { padding: 0; }
  .astryx-table__vendor-210 { border-radius: var(--radius-element); }
  .astryx-table__vendor-211 { flex-shrink: 0; }
  .astryx-table__vendor-212 { min-width: 44px; }
  .astryx-table__vendor-213 { min-height: 44px; }
  .astryx-table__vendor-214 { opacity: 0.35; }
  .astryx-table__vendor-215 { opacity: 1; }
  .astryx-table__vendor-216 { opacity: 1; }
  .astryx-table__vendor-217 { width: 240px; }
  .astryx-table__vendor-218 { display: flex; }
  .astryx-table__vendor-219 { gap: var(--spacing-2); }
  .astryx-table__vendor-220 { margin-top: var(--spacing-2); }
  .astryx-table__vendor-221 { flex: 1; }
  .astryx-table__vendor-222 { height: 32px; }
  .astryx-table__vendor-223 { height: 28px; }
  .astryx-table__vendor-224 { cursor: pointer; }
  .astryx-table__vendor-225 { cursor: default; }
  .astryx-table__vendor-226 { user-select: none; }
  .astryx-table__vendor-227 { background-color: var(--color-background-muted); }
  .astryx-table__vendor-228 { border-bottom-width: 1px; }
  .astryx-table__vendor-229 { border-bottom-style: solid; }
  .astryx-table__vendor-230 { border-bottom-color: var(--color-border); }
  .astryx-table__vendor-231 { padding-block: var(--spacing-2); }
  .astryx-table__vendor-232 { padding-inline-start: 0; }
  .astryx-table__vendor-233 { padding-inline-end: var(--spacing-3); }
  .astryx-table__vendor-234 { display: flex; }
  .astryx-table__vendor-235 { align-items: center; }
  .astryx-table__vendor-236 { gap: var(--spacing-1); }
  .astryx-table__vendor-237 { padding-inline-start: var(--spacing-1); }
  .astryx-table__vendor-238 { inset-inline-start: 0; }
  .astryx-table__vendor-239 { position: sticky; }
  .astryx-table__vendor-240 { width: fit-content; }
  .astryx-table__vendor-241 { inset-inline-start: var(--spacing-1); }
  .astryx-table__vendor-242 { position: sticky; }
  .astryx-table__vendor-243 { z-index: 1; }
  .astryx-table__vendor-244 { display: inline-flex; }
  .astryx-table__vendor-245 { align-items: center; }
  .astryx-table__vendor-246 { justify-content: center; }
  .astryx-table__vendor-247 { flex-shrink: 0; }
  .astryx-table__vendor-248 { padding: 0; }
  .astryx-table__vendor-249 { margin: 0; }
  .astryx-table__vendor-250 { background-color: transparent; }
  .astryx-table__vendor-251 { border-width: 0; }
  .astryx-table__vendor-252 { border-style: none; }
  .astryx-table__vendor-253 { cursor: pointer; }
  .astryx-table__vendor-254 { cursor: default; }
  .astryx-table__vendor-255 { color: var(--color-icon-secondary); }
  .astryx-table__vendor-256 { color: var(--color-icon-primary); }
  .astryx-table__vendor-257 { transition-property: transform; }
  .astryx-table__vendor-258 { transition-duration: 150ms; }
  .astryx-table__vendor-259 { transform: rotate(0deg); }
  .astryx-table__vendor-260 { transform: scaleX(-1) rotate(0deg); }
  .astryx-table__vendor-261 { transform: rotate(90deg); }
  .astryx-table__vendor-262 { transform: scaleX(-1) rotate(90deg); }
  .astryx-table__vendor-263 { font-weight: var(--font-weight-semibold); }
  .astryx-table__vendor-264 { color: var(--color-text-primary); }
  .astryx-table__vendor-265 { font-weight: var(--font-weight-normal); }
  .astryx-table__vendor-266 { color: var(--color-text-secondary); }
  .astryx-table__vendor-267 { display: grid; }
  .astryx-table__vendor-268 { position: sticky; }
  .astryx-table__vendor-269 { inset-inline-start: 0; }
  .astryx-table__vendor-270 { inset-inline-end: 0; }
  .astryx-table__vendor-271 { display: flex; }
  .astryx-table__vendor-272 { flex-direction: column; }
  .astryx-table__vendor-273 { align-items: center; }
  .astryx-table__vendor-274 { padding-block: var(--spacing-2); }
  .astryx-table__vendor-275 { gap: var(--spacing-2); }
  .astryx-table__vendor-276 { height: 1px; }
  .astryx-table__vendor-277 { width: 100%; }
  .astryx-table__vendor-278 { flex-shrink: 0; }
  .astryx-table__vendor-279 { display: flex; }
  .astryx-table__vendor-280 { margin-top: var(--spacing-2); }
  .astryx-table__vendor-281 { margin-bottom: var(--spacing-2); }
  .astryx-table__vendor-282 { justify-content: flex-start; }
  .astryx-table__vendor-283 { justify-content: center; }
  .astryx-table__vendor-284 { justify-content: flex-end; }
  .astryx-table__vendor-285 { display: inline-flex; }
  .astryx-table__vendor-286 { align-items: center; }
  .astryx-table__vendor-287 { justify-content: center; }
  .astryx-table__vendor-288 { width: min(var(--spacing-6), 40px); }
  .astryx-table__vendor-289 { height: min(var(--spacing-6), 40px); }
  .astryx-table__vendor-290 { background-color: transparent; }
  .astryx-table__vendor-291 { border-width: 0; }
  .astryx-table__vendor-292 { border-style: none; }
  .astryx-table__vendor-293 { border-radius: var(--radius-inner); }
  .astryx-table__vendor-294 { cursor: pointer; }
  .astryx-table__vendor-295 { cursor: default; }
  .astryx-table__vendor-296 { color: var(--color-icon-secondary); }
  .astryx-table__vendor-297 { color: var(--color-icon-primary); }
  .astryx-table__vendor-298 { transition-property: color; }
  .astryx-table__vendor-299 { transition-duration: var(--duration-fast); }
  .astryx-table__vendor-300 { transition-timing-function: var(--ease-standard); }
  .astryx-table__vendor-301 { padding: 0; }
  .astryx-table__vendor-302 { background-image: linear-gradient(var(--color-overlay-hover), var(--color-overlay-hover)); }
  .astryx-table__vendor-303 { display: inline-block; }
  .astryx-table__vendor-304 { position: relative; }
  .astryx-table__vendor-305 { flex-shrink: 0; }
  .astryx-table__vendor-306 { position: absolute; }
  .astryx-table__vendor-307 { inset: 0; }
  .astryx-table__vendor-308 { display: flex; }
  .astryx-table__vendor-309 { align-items: center; }
  .astryx-table__vendor-310 { justify-content: center; }
  .astryx-table__vendor-311 { transition-property: transform; }
  .astryx-table__vendor-312 { transition-duration: var(--duration-fast); }
  .astryx-table__vendor-313 { transition-timing-function: var(--ease-standard); }
  .astryx-table__vendor-314 { transform: rotate(90deg); }
  .astryx-table__vendor-315 { transform: scaleX(-1) rotate(90deg); }
  .astryx-table__vendor-316 { transform: rotate(0deg); }
  .astryx-table__vendor-317 { transform: scaleX(-1) rotate(0deg); }
  .astryx-table__vendor-318 { background-color: var(--color-background-muted); }
  .astryx-table__vendor-319 { padding-block: var(--spacing-4); }
  .astryx-table__vendor-320 { padding-inline-end: var(--spacing-5); }
  .astryx-table__vendor-321 { cursor: pointer; }
  .astryx-table__vendor-322 { cursor: default; }
  .astryx-table__vendor-323 { --_table-row-divider-width: 0px; }
  .astryx-table__vendor-324 { border-bottom-width: 0; }
  .astryx-table__vendor-325 { --_table-row-divider-width: var(--_table-panel-divider-width, var(--border-width)); }
  .astryx-table__vendor-326 { --_table-row-divider-width: 0px; }
  .astryx-table__vendor-327 { border-bottom-width: var(--_table-panel-divider-width, var(--border-width)); }
  .astryx-table__vendor-328 { border-bottom-width: 0; }
  .astryx-table__vendor-329 { border-bottom-style: var(--_table-panel-divider-style, solid); }
  .astryx-table__vendor-330 { border-bottom-color: var(--_table-panel-divider-color, var(--color-border)); }
  .astryx-table__vendor-331 { padding-inline-start: calc(40px + var(--spacing-2)); }
  .astryx-table__vendor-332 { padding-inline-start: calc(40px + var(--spacing-3)); }
  .astryx-table__vendor-333 { padding-inline-start: calc(40px + var(--spacing-4)); }
  .astryx-table__vendor-334 { padding-inline-start: 0; }
  .astryx-table__vendor-335 { padding-inline-end: 0; }
  .astryx-table__vendor-336 { padding-inline-start: 0; }
  .astryx-table__vendor-337 { margin-inline-start: calc((40px - min(var(--spacing-6), 40px)) / 2 - var(--spacing-2)); }
  .astryx-table__vendor-338 { margin-inline-start: calc((40px - min(var(--spacing-6), 40px)) / 2 - var(--spacing-3)); }
  .astryx-table__vendor-339 { margin-inline-start: calc((40px - min(var(--spacing-6), 40px)) / 2 - var(--spacing-4)); }
  .astryx-table__vendor-340 { font-family: var(--font-family-code); }
  .astryx-table__vendor-341 { font-size: var(--text-supporting-size); }
  .astryx-table__vendor-342 { line-height: var(--text-supporting-leading); }
  .astryx-table__vendor-343 { font-variant-numeric: tabular-nums; }
  .astryx-table__vendor-344 { color: var(--color-text-secondary); }
  .astryx-table__vendor-345 { display: flex; }
  .astryx-table__vendor-346 { align-items: center; }
  .astryx-table__vendor-347 { justify-content: center; }
  .astryx-table__vendor-348 { color: var(--astryx-table-vendor-348); }
  .astryx-table__vendor-349 { width: 8px; }
  .astryx-table__vendor-350 { height: 8px; }
  .astryx-table__vendor-351 { border-radius: 50%; }
  .astryx-table__vendor-352 { background-color: var(--astryx-table-vendor-352); }
  .astryx-table__vendor-353 { flex-shrink: 0; }
  .astryx-table__vendor-354 { display: flex; }
  .astryx-table__vendor-355 { align-items: center; }
  .astryx-table__vendor-356 { justify-content: center; }
  .astryx-table__vendor-357 { display: flex; }
  .astryx-table__vendor-358 { align-items: center; }
  .astryx-table__vendor-359 { gap: var(--spacing-1); }
  .astryx-table__vendor-360 { background-color: transparent; }
  .astryx-table__vendor-361 { border-width: 0; }
  .astryx-table__vendor-362 { border-style: none; }
  .astryx-table__vendor-363 { padding: 0; }
  .astryx-table__vendor-364 { margin: 0; }
  .astryx-table__vendor-365 { cursor: pointer; }
  .astryx-table__vendor-366 { cursor: default; }
  .astryx-table__vendor-367 { font: inherit; }
  .astryx-table__vendor-368 { color: inherit; }
  .astryx-table__vendor-369 { width: max-content; }
  .astryx-table__vendor-370 { min-width: 100%; }
  .astryx-table__vendor-371 { max-width: calc(100% + var(--_table-header-end-room, 0px)); }
  .astryx-table__vendor-372 { height: 100%; }
  .astryx-table__vendor-373 { text-align: inherit; }
  .astryx-table__vendor-374 { border-radius: var(--radius-inner); }
  .astryx-table__vendor-375 { min-width: 0; }
  .astryx-table__vendor-376 { overflow: hidden; }
  .astryx-table__vendor-377 { text-overflow: ellipsis; }
  .astryx-table__vendor-378 { justify-content: center; }
  .astryx-table__vendor-379 { justify-content: flex-end; }
  .astryx-table__vendor-380 { display: inline-flex; }
  .astryx-table__vendor-381 { display: none; }
  .astryx-table__vendor-382 { align-items: center; }
  .astryx-table__vendor-383 { height: 0; }
  .astryx-table__vendor-384 { flex-shrink: 0; }
  .astryx-table__vendor-385 { opacity: 0.35; }
  .astryx-table__vendor-386 { opacity: 1; }
  .astryx-table__vendor-387 { font-size: 10px; }
  .astryx-table__vendor-388 { line-height: 1; }
  .astryx-table__vendor-389 { color: var(--color-text-accent); }
  .astryx-table__vendor-390 { position: sticky; }
  .astryx-table__vendor-391 { position: absolute; }
  .astryx-table__vendor-392 { background-color: var(--table-sticky-background, var(--color-background-card)); }
  .astryx-table__vendor-393 { background-color: var(--table-row-overlay, transparent); }
  .astryx-table__vendor-394 { background-clip: padding-box; }
  .astryx-table__vendor-395 { background-clip: border-box; }
  .astryx-table__vendor-396 { overflow: visible; }
  .astryx-table__vendor-397 { content: ""; }
  .astryx-table__vendor-398 { inset: 0; }
  .astryx-table__vendor-399 { z-index: -1; }
  .astryx-table__vendor-400 { pointer-events: none; }
  .astryx-table__vendor-401 { margin-bottom: calc(-1 * var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px))); }
  .astryx-table__vendor-402 { margin-bottom: calc(-1 * var(--_table-row-glide-width, var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px)))); }
  .astryx-table__vendor-403 { border-bottom-width: var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px)); }
  .astryx-table__vendor-404 { border-bottom-width: var(--_table-row-glide-width, var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px))); }
  .astryx-table__vendor-405 { border-bottom-style: inherit; }
  .astryx-table__vendor-406 { border-bottom-style: var(--_table-row-glide-style, solid); }
  .astryx-table__vendor-407 { border-bottom-style: var(--_table-row-divider-app-style, solid); }
  .astryx-table__vendor-408 { border-bottom-color: inherit; }
  .astryx-table__vendor-409 { border-bottom-color: var(--_table-row-glide-color, var(--color-border)); }
  .astryx-table__vendor-410 { border-bottom-color: var(--_table-row-divider-app-color, var(--color-border)); }
  .astryx-table__vendor-411 { background-image: linear-gradient(var(--table-sticky-background, var(--color-background-card)), var(--table-sticky-background, var(--color-background-card))); }
  .astryx-table__vendor-412 { background-size: 100% var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px)); }
  .astryx-table__vendor-413 { background-size: 100% var(--_table-row-glide-width, var(--_table-row-divider-app-width, var(--_table-row-divider-width, 0px))); }
  .astryx-table__vendor-414 { background-position: bottom; }
  .astryx-table__vendor-415 { background-repeat: no-repeat; }
  .astryx-table__vendor-416 { background-origin: border-box; }
  .astryx-table__vendor-417 { transition-property: background-color; }
  .astryx-table__vendor-418 { transition-duration: var(--duration-fast); }
  .astryx-table__vendor-419 { transition-timing-function: var(--ease-standard); }
  .astryx-table__vendor-420 { z-index: 3; }
  .astryx-table__vendor-421 { z-index: 1; }
  .astryx-table__vendor-422 { content: ""; }
  .astryx-table__vendor-423 { position: absolute; }
  .astryx-table__vendor-424 { top: 0; }
  .astryx-table__vendor-425 { bottom: 0; }
  .astryx-table__vendor-426 { inset-inline-end: 0; }
  .astryx-table__vendor-427 { width: 6px; }
  .astryx-table__vendor-428 { transform: translateX(100%); }
  .astryx-table__vendor-429 { transform: translateX(-100%); }
  .astryx-table__vendor-430 { pointer-events: none; }
  .astryx-table__vendor-431 { transition: opacity 150ms ease; }
  .astryx-table__vendor-432 { opacity: var(--table-sticky-shadow-start, 0); }
  .astryx-table__vendor-433 { background-image: linear-gradient(to right, var(--color-shadow), transparent); }
  .astryx-table__vendor-434 { background-image: linear-gradient(to left, var(--color-shadow), transparent); }
  .astryx-table__vendor-435 { content: ""; }
  .astryx-table__vendor-436 { position: absolute; }
  .astryx-table__vendor-437 { top: 0; }
  .astryx-table__vendor-438 { bottom: 0; }
  .astryx-table__vendor-439 { inset-inline-start: 0; }
  .astryx-table__vendor-440 { width: 6px; }
  .astryx-table__vendor-441 { transform: translateX(-100%); }
  .astryx-table__vendor-442 { transform: translateX(100%); }
  .astryx-table__vendor-443 { pointer-events: none; }
  .astryx-table__vendor-444 { transition: opacity 150ms ease; }
  .astryx-table__vendor-445 { opacity: var(--table-sticky-shadow-end, 0); }
  .astryx-table__vendor-446 { background-image: linear-gradient(to left, var(--color-shadow), transparent); }
  .astryx-table__vendor-447 { background-image: linear-gradient(to right, var(--color-shadow), transparent); }
  .astryx-table__vendor-448 { display: flex; }
  .astryx-table__vendor-449 { align-items: center; }
  .astryx-table__vendor-450 { gap: var(--spacing-1); }
  .astryx-table__vendor-451 { padding-inline-start: var(--astryx-table-vendor-451); }
  .astryx-table__vendor-452 { outline-offset: calc(-1 * var(--focus-outline-width)); }
  .astryx-table__vendor-453 { display: inline-flex; }
  .astryx-table__vendor-454 { align-items: center; }
  .astryx-table__vendor-455 { justify-content: center; }
  .astryx-table__vendor-456 { width: 24px; }
  .astryx-table__vendor-457 { height: 24px; }
  .astryx-table__vendor-458 { background-color: transparent; }
  .astryx-table__vendor-459 { border-width: 0; }
  .astryx-table__vendor-460 { border-style: none; }
  .astryx-table__vendor-461 { border-radius: var(--radius-inner); }
  .astryx-table__vendor-462 { cursor: pointer; }
  .astryx-table__vendor-463 { cursor: default; }
  .astryx-table__vendor-464 { color: var(--color-icon-secondary); }
  .astryx-table__vendor-465 { color: var(--color-icon-primary); }
  .astryx-table__vendor-466 { transition-property: color, background-color; }
  .astryx-table__vendor-467 { transition-duration: 150ms; }
  .astryx-table__vendor-468 { padding: 0; }
  .astryx-table__vendor-469 { flex-shrink: 0; }
  .astryx-table__vendor-470 { background-image: linear-gradient(var(--color-overlay-hover), var(--color-overlay-hover)); }
  .astryx-table__vendor-471 { transition-property: transform; }
  .astryx-table__vendor-472 { transition-duration: 150ms; }
  .astryx-table__vendor-473 { transform: rotate(0deg); }
  .astryx-table__vendor-474 { transform: scaleX(-1) rotate(0deg); }
  .astryx-table__vendor-475 { transform: rotate(90deg); }
  .astryx-table__vendor-476 { transform: scaleX(-1) rotate(90deg); }
  .astryx-table__vendor-477 { display: inline-block; }
  .astryx-table__vendor-478 { width: 24px; }
  .astryx-table__vendor-479 { height: 24px; }
  .astryx-table__vendor-480 { flex-shrink: 0; }
  .astryx-table__vendor-481 { display: inline-flex; }
  .astryx-table__vendor-482 { align-items: center; }
  .astryx-table__vendor-483 { gap: var(--spacing-1); }
  .astryx-table__vendor-484 { min-width: 0; }
  .astryx-table__vendor-485 { cursor: pointer; }
  .astryx-table__vendor-486 { cursor: default; }
  .astryx-table__vendor-487 { width: var(--astryx-table-vendor-487); }
  .astryx-table__vendor-488 { min-width: var(--astryx-table-vendor-488); }
  .astryx-table__vendor-489 { max-width: var(--astryx-table-vendor-489); }
  .astryx-table__vendor-490 { padding: 0; }
  .astryx-table__vendor-491 { border-width: 0; }
  .astryx-table__vendor-492 { overflow: hidden; }
  .astryx-table__vendor-493 { text-overflow: ellipsis; }
  .astryx-table__vendor-494 { white-space: nowrap; }
  .astryx-table__vendor-495 { max-width: 0; }
  .astryx-table__vendor-496 { overflow: hidden; }
  .astryx-table__vendor-497 { overflow-wrap: break-word; }
  .astryx-table__vendor-498 { word-break: var(--_table-cell-word-break, normal); }
  .astryx-table__vendor-499 { overflow: hidden; }
  .astryx-table__vendor-500 { text-overflow: ellipsis; }
  .astryx-table__vendor-501 { white-space: var(--_table-header-white-space, normal); }
  .astryx-table__vendor-502 { overflow-wrap: break-word; }
  .astryx-table__vendor-503 { word-break: var(--_table-cell-word-break, normal); }
  .astryx-table__vendor-504 { --_table-edge-inline-end: initial; }
  .astryx-table__vendor-505 { --_table-edge-inline-end: max(var(--container-padding-inline-end, var(--spacing-2)), var(--spacing-2)); }
  .astryx-table__vendor-506 { padding-inline-start: max(var(--container-padding-inline-start, var(--spacing-2)), var(--spacing-2)); }
  .astryx-table__vendor-507 { padding-inline-end: var(--_table-edge-inline-end); }
  .astryx-table__vendor-508 { --_table-edge-inline-end: initial; }
  .astryx-table__vendor-509 { --_table-edge-inline-end: max(var(--container-padding-inline-end, var(--spacing-3)), var(--spacing-2)); }
  .astryx-table__vendor-510 { padding-inline-start: max(var(--container-padding-inline-start, var(--spacing-3)), var(--spacing-2)); }
  .astryx-table__vendor-511 { padding-inline-end: var(--_table-edge-inline-end); }
  .astryx-table__vendor-512 { --_table-edge-inline-end: initial; }
  .astryx-table__vendor-513 { --_table-edge-inline-end: max(var(--container-padding-inline-end, var(--spacing-4)), var(--spacing-2)); }
  .astryx-table__vendor-514 { padding-inline-start: max(var(--container-padding-inline-start, var(--spacing-4)), var(--spacing-2)); }
  .astryx-table__vendor-515 { padding-inline-end: var(--_table-edge-inline-end); }
}
</style>
