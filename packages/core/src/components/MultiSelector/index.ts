// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/MultiSelector/index.ts 的导出集合

/**
 * @file index.ts
 * @input MultiSelector SFC + 类型
 * @output 与官方 MultiSelector/index.ts 对齐的导出集合
 */

export {useMultiCombobox} from './hooks';
export type {MultiComboboxCell, UseMultiComboboxOptions, UseMultiComboboxResult} from './hooks';
export {default as MultiSelector} from './MultiSelector.vue';
export type {
  MultiSelectorProps,
  MultiSelectorPresentation,
  MultiSelectorSize,
  MultiSelectorStatusType,
  MultiSelectorStatus,
  MultiSelectorSelectedItem,
  MultiSelectorRenderTriggerProps,
  MultiSelectorHandle,
  MultiSelectorChange,
  MultiSelectorOptionType,
  MultiSelectorOptionData,
  MultiSelectorDivider,
  MultiSelectorSection,
} from './MultiSelector.types';
