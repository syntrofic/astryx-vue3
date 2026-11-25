// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Typeahead/BaseTypeaheadFocusContext.ts

/**
 * @file BaseTypeaheadFocusContext.ts
 * @output BaseTypeahead 的内部焦点接线 context（不公开导出）
 * @position Typeahead/Tokenizer 组合字段提供，BaseTypeahead 读取。
 */

import {inject, provide, type InjectionKey, type Ref} from 'vue';

export interface BaseTypeaheadFocusWiring {
  inputReturnTarget?: () => HTMLElement | null;
  menuFocusReturn?: Ref<boolean>;
  pressedOpener?: Ref<HTMLElement | null>;
}

const key: InjectionKey<BaseTypeaheadFocusWiring | null> =
  Symbol('BaseTypeaheadFocusContext');

export function provideBaseTypeaheadFocus(wiring: BaseTypeaheadFocusWiring): void {
  provide(key, wiring);
}

export function useBaseTypeaheadFocus(): BaseTypeaheadFocusWiring | null {
  return inject(key, null);
}

/** 与官方 `<BaseTypeaheadFocusContext value={null}>` 相同：嵌套 typeahead 不继承外层接线。 */
export function resetBaseTypeaheadFocusForChildren(): void {
  provide(key, null);
}
