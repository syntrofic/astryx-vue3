// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue equivalent of Astryx 0.7.23 Typeahead/OpeningQueryContext.

import {inject, provide, type InjectionKey} from 'vue';

const key: InjectionKey<() => string | undefined> =
  Symbol.for('astryx.context.OpeningQueryContext.v1');

/** Only the outer field owns the text a value-only overflow row carried. */
export function provideOpeningQuery(read: () => string | undefined): void {
  provide(key, read);
}

export function useOpeningQuery(): string | undefined {
  const read = inject(key, undefined);
  provideOpeningQuery(() => undefined);
  return read?.();
}
