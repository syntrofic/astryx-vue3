// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/utils.ts

/**
 * @file utils.ts
 * @output Utility functions for Selector
 * @position Utilities; used by Selector.vue / MultiSelector
 */

import type {SelectorOptionType, SelectorOptionData} from './SelectorOption.types';
import {getSelectableOptionEntries} from './selectableOptionEntries';

export {
  isOptionData,
  isDivider,
  isSection,
  normalizeOption,
} from './optionShape';

/** Get all selectable options (flattening sections). */
export function getSelectableOptions(
  options: readonly SelectorOptionType[],
): SelectorOptionData[] {
  return getSelectableOptionEntries(options).map(entry => entry.item);
}
