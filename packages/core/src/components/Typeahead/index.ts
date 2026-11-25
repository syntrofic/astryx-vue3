// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Typeahead/index.ts 的导出集合

/**
 * @file index.ts
 * @input BaseTypeahead / Typeahead / TypeaheadItem SFC + 类型 + 工具
 * @output 与官方 Typeahead/index.ts 对齐的导出集合
 */

// 共享类型
export type {
  SearchableItem,
  SearchContext,
  SearchSource,
  TypeaheadContent,
  TypeaheadSize,
  TypeaheadStatus,
  TypeaheadStatusType,
  TypeaheadProps,
} from './Typeahead.types';

// 搜索源工具
export {createStaticSource} from './createStaticSource';
export type {CreateStaticSourceOptions} from './createStaticSource';

// 无样式内核
export {default as BaseTypeahead} from './BaseTypeahead.vue';
export type {
  BaseTypeaheadProps,
  BaseTypeaheadMenu,
  BaseTypeaheadHandle,
  BaseTypeaheadListboxMenuInfo,
  BaseTypeaheadDialogMenuInfo,
} from './Typeahead.types';

// 带样式组件
export {default as Typeahead} from './Typeahead.vue';

// 结果行
export {default as TypeaheadItem} from './TypeaheadItem.vue';
export type {TypeaheadItemProps} from './Typeahead.types';

export type {TypeaheadValue} from './Typeahead.types';

// Package-internal Tokenizer composition.
export {provideCommittedChoices} from './committedChoicesKey';
export {provideTypeaheadBusyIndicator} from './busyIndicatorLane';
export {readEmptyResultText} from './readEmptyResultText';
