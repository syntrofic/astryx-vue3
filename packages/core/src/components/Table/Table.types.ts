// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/types.ts + Table.tsx + TableContext.ts 的类型部分

/**
 * @file Table.types.ts
 * @input 官方 Table 目录公开类型（types.ts、Table.tsx、TableContext.ts、各插件类型）
 * @output Table 家族全部公共类型；与官方 `.d.ts` 逐条对齐
 * @position Table 模块类型中心；各子组件 types 文件从本文件 re-export。
 *
 * Vue 映射（ADR-5）：
 * - React `ReactNode` → `VNodeChild`（`TableContent` 别名；字符串 / 数字 / VNode / 数组均可，
 *   经 `TableSlotContent` 渲染位直出）。函数型 children / render prop → 作用域插槽或函数 prop。
 * - `StyleXStyles` → `XStyle`（普通 CSS 属性对象或数组）。
 * - `React.Ref` → `defineExpose` / 模板 ref。
 * - `HTMLAttributes<...>` 保留为 DOM 属性记录类型，用于插件 transform 的 `htmlProps`。
 */

import type {Component, CSSProperties, Ref, VNode, VNodeChild} from 'vue';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';
import type {PixelWidth} from '../../utils/pixelWidth';
import type {TableVirtualizationCapability} from './windowing/tableVirtualization';

/**
 * 可渲染内容（官方 `ReactNode` 的 Vue 投影）：字符串 / 数字 / VNode / 数组。
 * 渲染经 `TableSlotContent`（渲染位直出），与上游 ReactNode 语义一致。
 */
export type TableContent = VNodeChild;

/** 行数据必须满足的对象形状（官方的 `T extends Record<string, unknown>`）。 */
export type TableRowData = Record<string, unknown>;

// =============================================================================
// Column width
// =============================================================================

/**
 * A proportional (fr-like) column width.
 * Use the `proportional()` helper to create.
 */
export interface ProportionalWidth {
  type: 'proportional';
  value: number;
  /** Minimum width in pixels. Prevents the column from shrinking below this size. */
  minWidth?: number;
}

export type {PixelWidth} from '../../utils/pixelWidth';

/** Column width — either proportional or fixed pixel */
export type ColumnWidth = ProportionalWidth | PixelWidth;

// =============================================================================
// Sortable column config
// =============================================================================

/** Sortable column configuration. Added to TableColumn<T> via the `sortable` field. */
export interface TableSortableColumnConfig {
  /**
   * The sort key for this column. Must match a key used in TableSortState.
   * @default column.key — if omitted, uses the column's `key` property
   */
  sortKey?: string;
}

// =============================================================================
// Column Alignment / Row Vertical Alignment
// =============================================================================

/** Horizontal text alignment for a table column. @default 'start' */
export type TableColumnAlign = 'start' | 'center' | 'end';

/** Row vertical alignment. Controls `vertical-align` on `<td>` elements. @default 'middle' */
export type TableVerticalAlign = 'middle' | 'top' | 'bottom';

// =============================================================================
// Column Definition
// =============================================================================

/**
 * Column definition for data-driven table rendering.
 *
 * @template T - The row data type
 */
export interface TableColumn<T extends Record<string, unknown> = TableRowData> {
  /** Unique key identifying this column. Used as key and to access data. */
  key: string;
  /** Header text displayed in `<th>`. Defaults to capitalized `key`. */
  header?: VNodeChild;
  /**
   * Column width. Use `proportional()` for flexible columns or `pixel()` for fixed.
   * Omitted = proportional(1) with a compact 60px readability floor.
   */
  width?: ColumnWidth;
  /** Horizontal text alignment for this column. Applied to both `<th>` and `<td>`. @default 'start' */
  align?: TableColumnAlign;
  /** Whether this column can be resized by dragging its header border. @default true */
  resizable?: boolean;
  /** Sortable configuration for this column. */
  sortable?: boolean | TableSortableColumnConfig;
  /** Filter configuration for this column (PowerSearch field reference). */
  filter?: TableFilterFieldRef | string;
  /** Custom cell renderer. Receives the row item and returns rich content. */
  renderCell?: (item: T) => VNodeChild;
}

// =============================================================================
// Plugin render props (transform targets)
// =============================================================================

/** DOM 属性记录（插件 transform 的 `htmlProps`）。 */
export type TableHtmlProps = Record<string, unknown> & {
  class?: unknown;
  style?: unknown;
  ref?: unknown;
};

/** Props passed through the plugin pipeline for the `<table>` element */
export interface TableRenderProps {
  htmlProps: TableHtmlProps;
  xstyle: XStyle[];
}

/** Props passed through the plugin pipeline for the header `<tr>` */
export interface HeaderRowRenderProps {
  htmlProps: TableHtmlProps;
  xstyle: XStyle[];
  children: TableContent;
}

/**
 * Props passed through the plugin pipeline for each `<th>`.
 *
 * Named slots so multiple plugins can contribute content without conflicts:
 * `before | content | after`, plus `overlay` (absolutely positioned) and `below`.
 */
export interface HeaderCellRenderProps {
  htmlProps: TableHtmlProps;
  xstyle: XStyle[];
  /** Content rendered before the header label. */
  before?: TableContent;
  /** The header label content. Initialized from `column.header ?? column.key`. */
  content?: TableContent;
  /** Content rendered after the header label (e.g. sort icon). */
  after?: TableContent;
  /** Absolutely positioned overlay content (e.g. resize handle). */
  overlay?: TableContent;
  /** Content rendered below the header label row (e.g. inline filter controls). */
  below?: TableContent;
  /** Right-click context-menu actions for this header cell. */
  contextMenuActions?: TableContextActions;
  /** Index of this column within the final, ordered list of rendered columns. */
  columnIndex?: number;
  /** The full, final ordered list of columns being rendered. */
  columns?: ReadonlyArray<TableColumn<Record<string, unknown>>>;
}

/** Props passed through the plugin pipeline for each body `<tr>` */
export interface BodyRowRenderProps {
  htmlProps: TableHtmlProps;
  xstyle: XStyle[];
  children: TableContent;
  /** Ref for the `<tr>` element. */
  ref?: VueRef<HTMLTableRowElement>;
  /** Extra content rendered as a sibling immediately after this row's `<tr>`. */
  afterRow?: TableContent;
}

/** Props passed through the plugin pipeline for each body `<td>` */
export interface BodyCellRenderProps {
  htmlProps: TableHtmlProps;
  xstyle: XStyle[];
  /** Right-click context-menu actions for this body cell. */
  contextMenuActions?: TableContextActions;
  /** Index of this cell's column within the final ordered column list. */
  columnIndex?: number;
  /** The full, final ordered column list. */
  columns?: ReadonlyArray<TableColumn<Record<string, unknown>>>;
  /** When true, the cell renders empty (a plugin will replace it in transformBodyRow). */
  isContentSuppressed?: boolean;
}

/** Props passed through the plugin pipeline for the scroll-wrapper region. */
export interface ScrollWrapperRenderProps {
  htmlProps: TableHtmlProps;
  xstyle: XStyle[];
  /** Content rendered before the `<table>`, inside the scroll container. */
  beforeTable?: VNodeChild;
  /** Content rendered after the `<table>`, inside the scroll container. */
  afterTable?: VNodeChild;
}

// =============================================================================
// Context-menu actions
// =============================================================================

/** A single right-click context-menu action contributed by a plugin. */
export interface TableContextAction {
  /** Stable identifier, unique within a single menu. */
  id: string;
  /** Visible label for the menu item. */
  label: VNodeChild;
  /** Optional leading icon. */
  icon?: VNodeChild;
  /** Invoked when the item is selected. */
  onSelect: () => void;
  /** When true, the item is rendered but not selectable. */
  disabled?: boolean;
  /** Group key used to cluster related actions and insert a divider between groups. */
  group?: string;
  /** When true, the item renders as checked (e.g. the active sort direction). */
  checked?: boolean;
  /** Visual variant. `'destructive'` renders the action in the error color. @default 'default' */
  variant?: 'default' | 'destructive';
}

/** Context-menu actions for a cell — a static array or a lazy getter. */
export type TableContextActions =
  | TableContextAction[]
  | (() => TableContextAction[]);

// =============================================================================
// Plugin Interface
// =============================================================================

/** Immutable facts about the table that Table passes to row, cell and scroll-wrapper transforms. */
export interface TableRenderContext {
  /** The branch Table renders: `data` rows from `data`, or caller `children`. */
  readonly mode: 'data' | 'children';
  /** The row model the plugins admit. */
  readonly rowModel: 'flat' | 'tree' | 'grouped' | 'detail' | 'custom';
  /** The number of product rows in the complete `data` input. */
  readonly logicalRowCount: number;
  /** The number of header rows: 1 when Table renders a header, else 0. */
  readonly headerRowCount: number;
  /** The scroll container around the `<table>`. Its reference is stable.
   * （官方 `React.RefObject<HTMLDivElement | null>`；Vue 映射为只读 Ref。） */
  readonly viewport: Readonly<Ref<HTMLDivElement | null>>;
  /** Whether loading chrome can use the owned scroll wrapper. */
  readonly isLoadingAdmitted?: boolean;
  /** Whether the owned scroll wrapper is the block viewport. */
  readonly hasBlockViewport?: boolean;
}

/** Immutable facts about one body row that Table passes to its transforms. */
export interface TableRowContext {
  /** The row's key: its `idKey` value, or its index when there is no `idKey`. */
  readonly key: string | number | undefined;
  /** Whether the key is a usable identity. */
  readonly identityStatus: 'valid' | 'missing' | 'invalid' | 'duplicate';
  /** `product` for a row of a flat dataset; `unknown` for another row model. */
  readonly kind: 'product' | 'synthetic' | 'unknown';
  /** The zero-based position of the row in the complete `data` input. */
  readonly logicalIndex: number;
  /** The number of product rows in the complete `data` input. */
  readonly logicalRowCount: number;
  /** The number of header rows: 1 when Table renders a header, else 0. */
  readonly headerRowCount: number;
  /** The table's render context. */
  readonly render: TableRenderContext;
}

/** An observable loading source a plugin hands to Table. */
export interface TablePluginRenderState {
  subscribe(onChange: () => void): () => void;
  getSnapshot(): Readonly<{isLoading: boolean; hasMore?: boolean}>;
  getServerSnapshot(): Readonly<{isLoading: boolean; hasMore?: boolean}>;
}

/** Table plugin — transforms render props at each structural level. */
export interface TablePlugin<T extends Record<string, unknown> = TableRowData> {
  /** The row model this plugin's body transforms keep. */
  readonly rowModel?: TableRenderContext['rowModel'];
  /** A loading source Table reads before it builds the sections. */
  readonly renderState?: TablePluginRenderState;
  /** Transform the column definitions before rendering. */
  transformColumns?: (columns: TableColumn<T>[]) => TableColumn<T>[];
  /** Transform the root `<table>` element props */
  transformTable?: (props: TableRenderProps) => TableRenderProps;
  /** Transform the header `<tr>` props */
  transformHeaderRow?: (props: HeaderRowRenderProps) => HeaderRowRenderProps;
  /** Transform each `<th>` props. */
  transformHeaderCell?: (
    props: HeaderCellRenderProps,
    column: TableColumn<T>,
    columnIndex: number,
    columns: ReadonlyArray<TableColumn<T>>,
  ) => HeaderCellRenderProps;
  /** Transform each body `<tr>` props. */
  transformBodyRow?: (
    props: BodyRowRenderProps,
    item: T,
    index: number,
    context?: TableRowContext,
  ) => BodyRowRenderProps;
  /** Transform each body `<td>` props. */
  transformBodyCell?: (
    props: BodyCellRenderProps,
    column: TableColumn<T>,
    item: T,
    columnIndex: number,
    columns: ReadonlyArray<TableColumn<T>>,
    context?: TableRowContext,
  ) => BodyCellRenderProps;
  /** Transform the scroll-wrapper region. */
  transformScrollWrapper?: (
    props: ScrollWrapperRenderProps,
    context?: TableRenderContext,
  ) => ScrollWrapperRenderProps;
  /** Wrap the table output in context providers. */
  transformTableContext?: (children: TableContent) => TableContent;
}

// =============================================================================
// BaseTable / Table props
// =============================================================================

/** 窗口化能力（不透明对象；定义见 windowing/tableVirtualization）。 */
export type {TableVirtualizationCapability} from './windowing/tableVirtualization';

/**
 * Props for the unstyled BaseTable component.
 *
 * @template T - The row data type
 */
export interface BaseTableProps<T extends Record<string, unknown> = TableRowData> {
  /** Geometry-only windowing capability or list (TEMP-PENDING: 见 README §5）。 */
  virtualization?:
    | TableVirtualizationCapability
    | ReadonlyArray<TableVirtualizationCapability>;
  /** Array of data items to render as rows */
  data?: T[];
  /** Column definitions. If omitted, auto-generated from data keys. */
  columns?: TableColumn<T>[];
  /**
   * Row key: a property name, a custom extractor, or omitted (falls back to index).
   */
  idKey?: (keyof T & string) | ((item: T) => string | number);
  /** Plugins to transform render props at each level */
  plugins?: TablePlugin<T>[] | Record<string, TablePlugin<T>>;
  /** ARIA row index (1-based) assigned to the first rendered body row. @default 1 */
  rowIndexStart?: number;
  /** Total number of body rows across all pages/windows (aria-rowcount). */
  rowCount?: number;
  /** Children mode — render `<tr>`/`<td>` directly instead of data-driven. */
  children?: TableContent;
  /**
   * Optional wrapper rendered around the `<table>` element.
   * Used by `Table` to add a horizontal scroll container.
   */
  scrollWrapper?: Component<{
    children: VNodeChild;
    htmlProps?: TableHtmlProps;
    xstyle?: XStyle[];
    beforeTable?: VNodeChild;
    afterTable?: VNodeChild;
  }>;
  /**
   * How default-rendered cell text behaves when it exceeds column width.
   * @default 'wrap'
   */
  textOverflow?: 'wrap' | 'truncate';
  /**
   * Content displayed when `data` is an empty array.
   * - omit — default compact "No data" empty state
   * - content — custom content
   * - `false` — disabled (empty `<tbody>`)
   *
   * 注：类型保留 `TableContent`（unknown）而非 `| false` —— Vue 会把含 `false`
   * 字面量的 prop 运行时推断为 Boolean，缺省时被强制转成 false，导致默认空状态
   * 丢失；文档与行为仍支持显式传 `false`。
   */
  emptyState?: TableContent;
}

/** Row density controlling padding and font size */
export type TableDensity = 'compact' | 'balanced' | 'spacious';

/** Divider style between cells */
export type TableDividers = 'rows' | 'columns' | 'grid' | 'none';

/** How cell text behaves when it exceeds column width */
export type TableTextOverflow = 'wrap' | 'truncate';

/** Props for the styled Table component. */
export interface TableProps<T extends Record<string, unknown> = TableRowData>
  extends Omit<BaseTableProps<T>, 'plugins' | 'virtualization'> {
  /** Row density. @default 'balanced' */
  density?: TableDensity;
  /** Divider style. @default 'rows' */
  dividers?: TableDividers;
  /** Striped even rows. @default false */
  isStriped?: boolean;
  /** Hover highlight on rows. @default false */
  hasHover?: boolean;
  /** Vertical alignment for body row cells. @default 'middle' */
  verticalAlign?: TableVerticalAlign;
  /** How cell text behaves when it exceeds column width. @default 'wrap' */
  textOverflow?: TableTextOverflow;
  /** Named plugins to extend table behavior */
  plugins?: Record<string, TablePlugin<T>>;
  /** Windowing opt-in (TEMP-PENDING: 最小实现，见 README §5）。 */
  virtualization?:
    | TableVirtualizationCapability
    | ReadonlyArray<TableVirtualizationCapability>;
  /** 普通 CSS 属性对象/数组，合并进内联样式（ADR-5）。 */
  xstyle?: XStyle | XStyle[];
}

/** TableContext 的值（Table → TableRow/TableCell/TableHeaderCell 的样式上下文）。 */
export interface TableContextValue {
  density: TableDensity;
  dividers: TableDividers;
  isStriped: boolean;
  hasHover: boolean;
  verticalAlign: TableVerticalAlign;
  textOverflow: TableTextOverflow;
}

/** 表格行的条带位置（TableRowPlacementContext）。 */
export type TableRowParity = 'odd' | 'even';

/** `TableRowPlacementContext` 的值。 */
export interface TableRowPlacement {
  /** The row sits in a table body (not a header or footer). */
  isBodyRow: boolean;
  /** The row's stripe, or null when its position is not known for sure. */
  parity: TableRowParity | null;
}

/** Table 行级状态（官方 `TableRowStatus`，见 plugins/rowStatus）。 */
export interface TableRowStatus {
  color: string;
  icon?: string;
  label: string;
}

/** 语义化行状态（通过主题解析）。 */
export interface TableSemanticRowStatus {
  status: 'success' | 'warning' | 'error';
  color?: never;
  icon?: never;
  label: string;
}

// =============================================================================
// Filtering types
// =============================================================================

/** A filter value（string / number / string 数组）。 */
export type TableFilterValue = string | number | string[];

/** Reference to a PowerSearch field. */
export interface TableFilterFieldRef {
  /** Key of the PowerSearchField in the searchConfig. */
  field: string;
  /** Key of the operator on that field. When omitted, uses the field's defaultOperator. */
  operator?: string;
}

/** Table 过滤值集合（按列 key）。 */
export type TableFilterState = Record<string, TableFilterValue | undefined>;

/** 过滤控件的展示形态。 */
export type TableFilterVariant = 'popover' | 'inline' | 'inline-compact';

/** Vue 侧共享的 CSS 属性记录（xstyle 归一化结果）。 */
export type TableCssStyle = CSSProperties;

/** 可渲染节点集合（内部使用）。 */
export type TableRenderableNode = VNode | string | number | null | undefined;
