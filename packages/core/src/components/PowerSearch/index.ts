// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/PowerSearch/index.ts 的导出集合

/**
 * @file index.ts
 * @input PowerSearch / PowerSearchToken / PowerSearchFilterEditor SFC、类型、工具
 * @output 与官方 PowerSearch/index.ts 对齐的导出集合
 * @position 组件入口；由 packages/core/src/index.ts 重新导出（Lead 统一生成）。
 */

export {default as PowerSearch} from './PowerSearch.vue';
export type {
  PowerSearchPresentation,
  PowerSearchProps,
  PowerSearchSize,
  PowerSearchContent,
} from './PowerSearch.types';

export {default as PowerSearchToken} from './PowerSearchToken.vue';
export type {PowerSearchTokenProps} from './PowerSearch.types';

export {default as PowerSearchFilterEditor} from './PowerSearchFilterEditor.vue';
export type {PowerSearchEditorProps} from './PowerSearch.types';

export {resolveOperatorLabel} from './resolveOperatorLabel';

export {
  createPowerSearchConfig,
  usePowerSearchConfig,
} from './powerSearchConfig';
export type {FieldDefinition, InferData} from './powerSearchConfig';

export type {
  // Config types
  PowerSearchConfig,
  PowerSearchField,
  PowerSearchOperator,
  PowerSearchOperatorBase,
  PowerSearchOperatorWithLabel,
  PowerSearchOperatorWithI18nKey,

  // Operator value types
  OperatorValue,
  EmptyOperatorValue,
  StringOperatorValue,
  StringListOperatorValue,
  IntegerOperatorValue,
  FloatOperatorValue,
  TimeOperatorValue,
  DateAbsoluteOperatorValue,
  DateRelativeOperatorValue,
  DateRangeOperatorValue,
  EnumOperatorValue,
  EnumListOperatorValue,
  EntityListOperatorValue,
  CustomOperatorValue,
  NestedOperatorValue,

  // Filter value types
  FilterValue,
  FilterValueEmpty,
  FilterValueString,
  FilterValueStringList,
  FilterValueInteger,
  FilterValueFloat,
  FilterValueTime,
  FilterValueDateAbsolute,
  FilterValueDateRelative,
  FilterValueDateRange,
  FilterValueEnum,
  FilterValueEnumList,
  FilterValueEntityList,
  FilterValueCustom,
  FilterValueNested,

  // Filter types
  PowerSearchFilter,
  PartialFilter,

  // Supporting types
  EnumItem,
  PowerSearchEntity,
  DateTimeRange,
  DateTimeRangePart,
  DateRangeFilterPreset,
  RelativeDateFilterPreset,
  OperatorTokenizationConfig,
  PowerSearchChangeType,
  PowerSearchHandle,

  // Component override types
  PowerSearchComponentOverride,
  PowerSearchComponents,

  // Internal auxiliary data（官方类型文件导出）
  PowerSearchItem,
  PowerSearchAuxData,
} from './PowerSearch.types';

// Vue 增补：内部格式化/date zone 工具（官方 utils.ts 子路径导出 formatFilterValue）
export {
  formatFilterValue,
  formatTokenValueText,
  formatTokenLabel,
  formatTokenText,
  tokenTextKeepsParts,
  resolveDateZone,
} from './format';
export type {InternalConfig} from './internalConfig';
