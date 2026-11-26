// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Typeahead/trailingKeyDown.tsx

/**
 * @file trailingKeyDown.ts
 * @input Vue injection context
 * @output TrailingKeyDown provider / consumer
 * @position Package-internal; Tokenizer passes its consumer `onKeyDown` through
 *   it so BaseTypeahead calls it on the combobox input after built-in key
 *   handling. The consumer observes every key and cannot cancel navigation,
 *   selection, or token editing.
 */

import {inject, provide, type InjectionKey} from 'vue';

export type TrailingKeyDown = ((event: KeyboardEvent) => void) | undefined;

const key: InjectionKey<TrailingKeyDown> = Symbol('TrailingKeyDownContext');

export function provideTrailingKeyDown(handler: TrailingKeyDown): void {
  provide(key, handler);
}

/** The consumer key handler BaseTypeahead runs after its own, if any. */
export function useTrailingKeyDown(): TrailingKeyDown {
  return inject(key, undefined);
}
