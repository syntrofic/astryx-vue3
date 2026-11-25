// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {SearchableItem, SearchSource} from './Typeahead.types';

export interface CreateStaticSourceOptions<T extends SearchableItem = SearchableItem> {
  /** Additional terms checked alongside the result's label. */
  keywords?: (item: T) => string[];
}

/** Create a synchronous source that matches labels and keywords by substring. */
export function createStaticSource<T extends SearchableItem>(
  items: T[],
  options?: CreateStaticSourceOptions<T>,
): SearchSource<T> {
  const keywords = options?.keywords;
  return {
    bootstrap: () => items,
    search(query) {
      const lower = query.toLowerCase().trim();
      if (lower === '') return items;
      return items.filter(item =>
        item.label.toLowerCase().includes(lower) ||
        keywords?.(item).some(term => term.toLowerCase().includes(lower)),
      );
    },
  };
}
