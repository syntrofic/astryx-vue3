// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/types.ts（443 行）
//         + PowerSearch.tsx 的 Props 类型

/**
 * @file PowerSearch.types.ts
 * @input 官方 types.ts / PowerSearch.tsx / usePowerSearchConfig.ts 的类型面
 * @output PowerSearch 全家桶公共类型
 * @position PowerSearch 模块类型唯一来源；PowerSearch.vue / index.ts 使用
 *
 * Vue 映射（ADR-5）：
 * - `ReactNode` 内容型 prop → `VNodeChild | Component`；
 * - `components.Token` / `components.Editor` 覆盖组件 → Vue `Component`；
 * - `onChange(filters, changeType, index)` → `emit('change', ...)`；
 * - `handleRef` 和 Vue 模板引用均提供焦点控制；
 * - `BaseProps<HTMLElement>` 的 className/style/id/aria/data-* 走 attrs 透传。
 */

import type {Component, VNodeChild} from 'vue';
import type {SearchSource, SearchableItem} from '../Typeahead';
import type {TokenizerOverflowBehavior} from '../Tokenizer';
import type {InputStatus, InputSize} from '../Field';
import type {FieldStatusPlacement} from '../Field';
import type {XStyle} from '../../utils';
import type {VueRef} from '../../composables/useMergedRefs';

// =============================================================================
// Operator Value Types — define what kind of editor to show
// =============================================================================

export interface EmptyOperatorValue {
  readonly type: 'empty';
}

export interface StringOperatorValue {
  readonly type: 'string';
  /** When provided, shows a typeahead instead of a plain text input. */
  readonly searchSource?: SearchSource;
  /** Allow arbitrary strings not in the search source. @default false */
  readonly isArbitraryStringAllowed?: boolean;
}

export interface StringListOperatorValue {
  readonly type: 'string_list';
  /** When provided, shows a tokenizer with search. */
  readonly searchSource?: SearchSource;
  /** Allow arbitrary strings not in the search source. @default false */
  readonly isArbitraryStringAllowed?: boolean;
  /** Tokenization config for paste behavior. */
  readonly tokenization?: OperatorTokenizationConfig;
}

export interface IntegerOperatorValue {
  readonly type: 'integer';
  readonly minValue?: number;
  readonly maxValue?: number;
  readonly units?: string;
}

export interface FloatOperatorValue {
  readonly type: 'float';
  readonly minValue?: number;
  readonly maxValue?: number;
  readonly units?: string;
}

export interface TimeOperatorValue {
  readonly type: 'time';
  readonly minValue?: string;
  readonly maxValue?: string;
}

export interface DateAbsoluteOperatorValue {
  readonly type: 'date_absolute';
  /**
   * True or unset: the value is a calendar day, edited with a date picker.
   * False: the value is an instant with a time of day.
   */
  readonly isDateOnly?: boolean;
}

export interface DateRelativeOperatorValue {
  readonly type: 'date_relative';
  /** Allow past dates. @default true */
  readonly isPastAllowed?: boolean;
  /** Allow future dates. @default true */
  readonly isFutureAllowed?: boolean;
}

export interface DateRangeOperatorValue {
  readonly type: 'date_range';
  /** Preset date ranges (e.g. "Last 7 days"). */
  readonly intervalDatePresets?: ReadonlyArray<DateRangeFilterPreset>;
  /** Preset relative dates. */
  readonly relativeDatePresets?: ReadonlyArray<RelativeDateFilterPreset>;
}

export interface EnumItem {
  readonly value: string;
  readonly label: string;
  readonly icon?: PowerSearchContent;
}

export interface EnumOperatorValue {
  readonly type: 'enum';
  readonly values: ReadonlyArray<EnumItem>;
}

export interface EnumListOperatorValue {
  readonly type: 'enum_list';
  readonly values: ReadonlyArray<EnumItem>;
}

export interface EntityListOperatorValue {
  readonly type: 'entity_list';
  /** Search source for entities. */
  readonly searchSource?: SearchSource;
  /** Allow arbitrary strings not in the search source. @default false */
  readonly isArbitraryStringAllowed?: boolean;
  /** Tokenization config for paste behavior. */
  readonly tokenization?: OperatorTokenizationConfig;
  /** Custom renderer for items in the search dropdown. */
  readonly renderItem?: (item: SearchableItem) => PowerSearchContent;
}

/** 官方 custom Editor 组件的 Vue 投影（props 与官方逐条对齐）。 */
export interface PowerSearchCustomValueEditorProps {
  isDisabled?: boolean;
  onChange: (value: string | null) => void;
  /** Commit once in a popover, or stage a value for the sheet or nested editor. */
  onSave?: (value: string | null) => void;
  placeholder: string;
  value: string | null;
}

export interface CustomOperatorValue {
  readonly type: 'custom';
  /** Custom editor component. */
  readonly Editor: Component<PowerSearchCustomValueEditorProps>;
  /** Convert JSON value to display string. */
  readonly getString: (value: string) => string;
}

export interface NestedOperatorValue {
  readonly type: 'nested';
}

export type OperatorValue =
  | EmptyOperatorValue
  | StringOperatorValue
  | StringListOperatorValue
  | IntegerOperatorValue
  | FloatOperatorValue
  | TimeOperatorValue
  | DateAbsoluteOperatorValue
  | DateRelativeOperatorValue
  | DateRangeOperatorValue
  | EnumOperatorValue
  | EnumListOperatorValue
  | EntityListOperatorValue
  | CustomOperatorValue
  | NestedOperatorValue;

// =============================================================================
// Filter Value Types — the actual stored values
// =============================================================================

export interface FilterValueEmpty {
  readonly type: 'empty';
}

export interface FilterValueString {
  readonly type: 'string';
  readonly value: string;
}

export interface FilterValueStringList {
  readonly type: 'string_list';
  readonly value: ReadonlyArray<string>;
}

export interface FilterValueInteger {
  readonly type: 'integer';
  readonly value: number;
}

export interface FilterValueFloat {
  readonly type: 'float';
  readonly value: number;
}

export interface FilterValueTime {
  readonly type: 'time';
  readonly value: string;
}

export interface FilterValueDateAbsolute {
  readonly type: 'date_absolute';
  readonly unixSeconds: number;
}

export interface FilterValueDateRelative {
  readonly type: 'date_relative';
  readonly value: string;
}

export interface FilterValueDateRange {
  readonly type: 'date_range';
  readonly value: DateTimeRange;
}

export interface FilterValueEnum {
  readonly type: 'enum';
  readonly value: string;
}

export interface FilterValueEnumList {
  readonly type: 'enum_list';
  readonly value: ReadonlyArray<string>;
}

export interface PowerSearchEntity {
  readonly id: string;
  readonly label: string;
  readonly photo?: string;
}

export interface FilterValueEntityList {
  readonly type: 'entity_list';
  readonly value: ReadonlyArray<PowerSearchEntity>;
}

export interface FilterValueCustom {
  readonly type: 'custom';
  /** Custom values are stored as JSON strings. */
  readonly value: string;
}

export interface FilterValueNested {
  readonly type: 'nested';
  readonly value: ReadonlyArray<PowerSearchFilter>;
}

export type FilterValue =
  | FilterValueEmpty
  | FilterValueString
  | FilterValueStringList
  | FilterValueInteger
  | FilterValueFloat
  | FilterValueTime
  | FilterValueDateAbsolute
  | FilterValueDateRelative
  | FilterValueDateRange
  | FilterValueEnum
  | FilterValueEnumList
  | FilterValueEntityList
  | FilterValueCustom
  | FilterValueNested;

// =============================================================================
// Supporting Types
// =============================================================================

export interface OperatorTokenizationConfig {
  /** Regex to apply to pasted text. */
  readonly regex?: string;
  /** Sort tokens after tokenizing. */
  readonly sort?: boolean;
}

export type DateTimeRangePart =
  | {readonly type: 'NOW'}
  | {readonly type: 'ABSOLUTE'; readonly unixSeconds: number}
  | {
      readonly type: 'RELATIVE';
      readonly backValue: number;
      readonly unit:
        | 'second'
        | 'minute'
        | 'hour'
        | 'day'
        | 'week'
        | 'month'
        | 'year';
      readonly anchorKey?: string;
    };

export interface DateTimeRange {
  readonly start: DateTimeRangePart;
  readonly end: DateTimeRangePart;
}

export interface DateRangeFilterPreset {
  readonly label: string;
  readonly value: DateTimeRange;
}

export interface RelativeDateFilterPreset {
  readonly label: string;
  readonly value: string;
}

// =============================================================================
// Config Types
// =============================================================================

export interface PowerSearchOperatorBase {
  readonly key: string;
  readonly value: OperatorValue;
  /** Suggest complete filters for typed text without a field prefix. */
  readonly isValueOnlyMatchAllowed?: boolean;
}

/**
 * Operator variant that provides its label as raw text. The consumer owns
 * translation of that string.
 */
export interface PowerSearchOperatorWithLabel extends PowerSearchOperatorBase {
  readonly label: string;
  readonly i18nKey?: never;
}

/**
 * Operator variant that references a translation-catalog key.
 */
export interface PowerSearchOperatorWithI18nKey
  extends PowerSearchOperatorBase {
  readonly i18nKey: string;
  readonly label?: never;
}

export type PowerSearchOperator =
  | PowerSearchOperatorWithLabel
  | PowerSearchOperatorWithI18nKey;

export interface PowerSearchField {
  readonly key: string;
  readonly label: string;
  readonly operators: ReadonlyArray<PowerSearchOperator>;
  /** Icon displayed next to the field name. */
  readonly icon?: PowerSearchContent;
  /** Default operator key when the field is selected. */
  readonly defaultOperator?: string;
  /** Group label for organizing fields. */
  readonly group?: string;
  /** Description text for the field. */
  readonly description?: string;
  /** Alternative strings that match this field in typeahead. */
  readonly typeaheadAliases?: ReadonlyArray<string>;
  /** Minimum query length before this field appears in typeahead. */
  readonly typeaheadMinQueryLength?: number;
  /** Whether to show this field as a "value match" in typeahead. @default true */
  readonly isValueMatchAllowed?: boolean;
}

export interface PowerSearchConfig {
  readonly name: string;
  readonly fields: ReadonlyArray<PowerSearchField>;
  /** Key of the field used for content/text search. */
  readonly contentSearchFieldKey?: string;
}

// =============================================================================
// Filter Types
// =============================================================================

export interface PowerSearchFilter {
  readonly field: string;
  readonly operator: string;
  readonly value: FilterValue;
  /** Prevent editing this filter. */
  readonly isReadOnly?: boolean;
}

export interface PartialFilter {
  readonly field: string;
  readonly operator?: string;
  readonly value?: FilterValue;
  readonly isReadOnly?: boolean;
}

// =============================================================================
// Change & Handle Types
// =============================================================================

export type PowerSearchChangeType = 'add' | 'edit' | 'remove';

export interface PowerSearchHandle {
  /** Focus the typeahead input. */
  focusTypeahead(): void;
  /** Blur the typeahead input. */
  blurTypeahead(): void;
}

// =============================================================================
// Internal auxiliary data for tokenizer items
// =============================================================================

export interface PowerSearchAuxData {
  readonly fieldKey: string;
  readonly operatorKey?: string;
  readonly filterValue?: FilterValue;
  /** Index in the filters array (for editing/removing). */
  readonly filterIndex?: number;
  /** Section heading for field-browser entries. */
  readonly group?: string;
  /** Query that opens an overflow row in the operator editor. */
  readonly openingQuery?: string;
}

export type PowerSearchItem = SearchableItem<PowerSearchAuxData>;

// =============================================================================
// Components Map — per-type overrides for token and editor rendering
// =============================================================================

/**
 * Props for a custom Token component.
 */
export interface PowerSearchTokenProps {
  readonly config: PowerSearchConfig;
  readonly filter: PowerSearchFilter;
  readonly field: PowerSearchField;
  readonly operator: PowerSearchOperator;
  readonly maxLength: number;
  readonly onClick?: () => void;
  readonly onRemove?: () => void;
  readonly isDisabled?: boolean;
  /** The zone the field reads date values in; see PowerSearch `timezoneID`. */
  readonly timezoneID?: string;
}

/**
 * Props for a custom Editor component.
 */
export interface PowerSearchEditorProps {
  readonly config: PowerSearchConfig;
  readonly filter: PartialFilter;
  readonly mode: 'create' | 'edit';
  readonly onSave: (filter: PowerSearchFilter | null) => void;
  readonly onCancel: () => void;
  readonly saveButtonLabel?: string;
  readonly isReadOnly?: boolean;
  readonly timezoneID?: string;
}

export interface PowerSearchComponentOverride {
  /** Replaces the full token pill for filters of this type. */
  readonly Token?: Component<PowerSearchTokenProps>;
  /** Replaces the full editor popover content for filters of this type. */
  readonly Editor?: Component<PowerSearchEditorProps>;
}

export type PowerSearchComponents = Partial<
  Record<OperatorValue['type'], PowerSearchComponentOverride>
>;

// =============================================================================
// PowerSearch props
// =============================================================================

export type PowerSearchSize = 'sm' | 'md' | 'lg';

/** How PowerSearch presents filter editing; see `PowerSearchProps.presentation`. */
export type PowerSearchPresentation = 'popover' | 'bottom-sheet' | 'adaptive';

/** `startIcon` / `endContent` / `field.icon` 接受的内容型取值。 */
export type PowerSearchContent = VNodeChild | Component;

export interface PowerSearchProps {
  /** PowerSearch configuration defining available fields and operators. */
  config: PowerSearchConfig;
  /** Currently active filters. */
  filters: ReadonlyArray<PowerSearchFilter>;
  /** Called after the user adds, edits, or removes a filter. */
  onChange?: (filters: ReadonlyArray<PowerSearchFilter>, changeType: PowerSearchChangeType, index: number) => void;
  /** Focus or blur the currently presented search control. */
  handleRef?: VueRef<PowerSearchHandle>;
  /** Accessible label. @default 'Search' */
  label?: string;
  /** Visually hide the label. @default true */
  isLabelHidden?: boolean;
  /** Placeholder text. @default 'Search…' */
  placeholder?: string;
  /** Auto-focus on mount. @default false */
  hasAutoFocus?: boolean;
  /** Show clear button. @default true */
  hasClear?: boolean;
  /** Whether the input is read-only. @default false */
  isReadOnly?: boolean;
  /** Whether the input is disabled. @default false */
  isDisabled?: boolean;
  /** Explains why the search control is disabled. */
  disabledMessage?: string;
  /** Icon to display at the start of the input. */
  startIcon?: PowerSearchContent;
  /** Fires when focus enters the search input from outside. */
  onFocus?: (event: FocusEvent) => void;
  /** Fires when focus leaves the search input entirely. */
  onBlur?: (event: FocusEvent) => void;
  /** Validation status. */
  status?: InputStatus;
  /**
   * How the status message is placed relative to the input.
   * @default 'attached'
   */
  statusVariant?: FieldStatusPlacement;
  /** Max width for dropdown menu. */
  menuWidth?: number;
  /** Max display length for filter token values. @default 40 */
  maxTokenLength?: number;
  /** Max suggestions in string and entity value typeaheads. @default 10 */
  maxOperatorMenuItems?: number;
  /**
   * Max ranked results shown for a non-empty query.
   * @default 10
   */
  maxSearchResults?: number;
  /** Label for the save button in edit popover. @default 'Apply' */
  popoverSaveButtonLabel?: string;
  /**
   * IANA zone a date-only `date_absolute` value, and each absolute part of a
   * `date_range`, is read and written in.
   */
  timezoneID?: string;
  /**
   * Controls how tokens overflow when the container is too narrow.
   * @default 'none'
   */
  tokenOverflowBehavior?: TokenizerOverflowBehavior;
  /** Content to display at the end of the input row. */
  endContent?: PowerSearchContent;
  /**
   * Number of results matching the current filters.
   * When a number, formatted as "N results". When a string, displayed as-is.
   */
  resultCount?: number | string;
  /** Size of the search input. @default 'md' */
  size?: PowerSearchSize;
  /**
   * Per-type component overrides for token and editor rendering.
   * TEMP-PENDING: Vue 版接受该 prop，但覆盖组件以 Vue `Component` 渲染。
   */
  components?: PowerSearchComponents;
  /**
   * How the field presents filter editing.
   * - `'popover'`：所有设备都用 popover 呈现；
   * - `'bottom-sheet'`：所有设备都用 sheet 呈现；
   * - `'adaptive'`：紧凑视口 + 粗主指针（手机）用 sheet，否则 popover。
   * 服务端/水合首帧 adaptive 解析为 popover（官方 notCompact）。
   * 见 docs/parity/PowerSearch.md 的切换矩阵。
   * @default 'adaptive'
   */
  presentation?: PowerSearchPresentation;
  /**
   * `data-testid`（官方 BaseProps）。Vue 侧同名 attr 会被映射为驼峰
   * `dataTestid`（组件内部读取两者）；落到 combobox input / sheet trigger 上。
   */
  'data-testid'?: string;
  /** `data-testid` 的 Vue 驼峰别名（编译器把 `data-testid` attr 解析到此）。 */
  dataTestid?: string;
  /** 调用方样式（官方 xstyle → Vue 内联样式）。 */
  xstyle?: XStyle;
}

/** 内部使用：SizeValue 与 InputSize 的桥接（官方 useSize(sizeProp,'md')）。 */
export type PowerSearchResolvedSize = InputSize;
