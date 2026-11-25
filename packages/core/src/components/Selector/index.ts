// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Selector/index.ts 的导出集合

/**
 * @file index.ts
 * @input Selector / SelectorOption SFC、types、hooks
 * @output 与官方 Selector/index.ts 对齐的导出集合
 * @position Selector 模块入口（官方 `@astryxdesign/core/Selector` 子路径）。
 *
 * 官方导出：Selector / SelectorOption / SelectorProps / SelectorPresentation /
 * SelectorSize / SelectorStatus / SelectorStatusType / SelectorOptionType /
 * SelectorOptionData / SelectorDivider / SelectorSection /
 * useCombobox / useSelectedItemOffset。
 *
 * Vue 增补：SelectorVariant（官方在 Selector.tsx 内 export，未从 index 导出，
 * 但 public .d.ts 可见）、SelectorStatusPlacement、SelectorHandle、SelectorEmits。
 */

import Selector from './Selector.vue';
import SelectorOption from './SelectorOption.vue';

// 官方复合用法（Selector.Option 之类官方没有；这里保持两份具名导出）
export {Selector, SelectorOption};
export {default as SelectorControl} from './SelectorControl.vue';

export type {
  SelectorProps,
  SelectorPropsBase,
  SelectorPropsClearable,
  SelectorPropsNonClearable,
  SelectorResolvedProps,
  SelectorPresentation,
  SelectorSize,
  SelectorVariant,
  SelectorStatus,
  SelectorStatusType,
  SelectorStatusPlacement,
  SelectorEmits,
  SelectorHandle,
} from './Selector.types';

export type {
  SelectorOptionType,
  SelectorOptionData,
  SelectorDivider,
  SelectorSection,
  SelectorOptionProps,
  SelectorContent,
  SelectorIcon,
} from './SelectorOption.types';

// 官方 index 从 './hooks' 导出这两个 hook（CommandPalette 等复用）。
export {useCombobox, useTypeahead} from './hooks';
export {useSelectedItemOffset, type UseSelectedItemOffsetOptions, type UseSelectedItemOffsetResult} from './useSelectedItemOffset';

// Vue 增补：官方内部工具（MultiSelector / CommandPalette 等跨目录复用需要
// 经公开入口；官方对应 `src/Selector/utils.ts`，不在 index.ts 导出集合内）。
export {
  getSelectableOptionEntries,
  type SelectableOptionEntry,
} from './selectableOptionEntries';
export {getSelectableOptions, isDivider, isOptionData, isSection, normalizeOption} from './utils';
export type {
  ComboboxFieldHandlers,
  ComboboxFieldProps,
  ComboboxListboxProps,
  ComboboxOptionProps,
  UseComboboxFieldOptions,
  UseComboboxOptions,
  UseComboboxResult,
  UseTypeaheadOptions,
  UseTypeaheadReturn,
  SelectorIdSet,
} from './hooks';
