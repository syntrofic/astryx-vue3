// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/optionShape.ts

/**
 * @file optionShape.ts
 * @input Selector option values
 * @output The option type guards and `normalizeOption`
 * @position Internal; re-exported by utils.ts / index.ts
 */

import type {
  SelectorOptionType,
  SelectorOptionData,
  SelectorDivider,
  SelectorSection,
} from './SelectorOption.types';

/** Type guard: check if option is a selectable option (string or OptionData). */
export function isOptionData(
  option: SelectorOptionType,
): option is SelectorOptionData | string {
  if (typeof option === 'string') {
    return true;
  }
  return !('type' in option);
}

/** Type guard: check if option is a divider. */
export function isDivider(option: SelectorOptionType): option is SelectorDivider {
  return typeof option === 'object' && 'type' in option && option.type === 'divider';
}

/** Type guard: check if option is a section. */
export function isSection(option: SelectorOptionType): option is SelectorSection {
  return typeof option === 'object' && 'type' in option && option.type === 'section';
}

/** Normalize string or option to consistent shape. */
export function normalizeOption(
  option: string | SelectorOptionData,
): SelectorOptionData {
  if (typeof option === 'string') {
    return {value: option, label: option};
  }
  return {
    ...option,
    label: option.label ?? option.value,
  };
}
