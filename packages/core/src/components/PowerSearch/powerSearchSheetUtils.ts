// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/powerSearchSheetUtils.ts 的
// content-search / field 匹配子集（fieldMatchesQuery / createSheetSuggestionSource）

/**
 * @file powerSearchSheetUtils.ts
 * @input InternalConfig + 字段 typeahead 的 SearchSource
 * @output bottom-sheet 呈现的纯查询辅助：字段搜索匹配、content-search 的同步
 *   建议源（把 popover 的字段建议作为内容搜索行）
 * @position PowerSearch bottom-sheet 呈现的纯逻辑；与 React 渲染无关。
 *
 * 同时维护 Filters 行的稳定标识，避免重排或克隆时把焦点交到不同项。
 */

import {filterSignature} from './powerSearchSheetDraft';
import type {SearchSource} from '../Typeahead';
import type {InternalConfig} from './internalConfig';
import type {PowerSearchField, PowerSearchFilter, PowerSearchItem} from './PowerSearch.types';

/** 官方 `fieldMatchesQuery`：label 或 `typeaheadAliases` 包含查询（小写）。 */
export function fieldMatchesQuery(
  field: PowerSearchField,
  normalizedQuery: string,
): boolean {
  if (normalizedQuery === '') {
    return true;
  }
  if (field.label.toLowerCase().includes(normalizedQuery)) {
    return true;
  }
  return (
    field.typeaheadAliases?.some(alias =>
      alias.toLowerCase().includes(normalizedQuery),
    ) ?? false
  );
}

/** 同步建议源；sheet 就地渲染结果（官方同名接口）。 */
export interface SheetSuggestionSource {
  search(query: string): PowerSearchItem[];
  bootstrap(): PowerSearchItem[];
}

/**
 * 官方 `createSheetSuggestionSource`：把字段 typeahead 源当作 content-search
 * 的建议行，去掉 config 已经不认识的字段；源同步返回，Promise（目前没有）
 * 视为无结果而不是旧列表。
 */
export function createSheetSuggestionSource(
  config: InternalConfig,
  source: SearchSource<PowerSearchItem>,
): SheetSuggestionSource {
  const isEditable = (item: PowerSearchItem): boolean => {
    const aux = item.auxiliaryData;
    return aux != null && config.getField(aux.fieldKey) != null;
  };
  const settle = (
    results: PowerSearchItem[] | Promise<PowerSearchItem[]>,
  ): PowerSearchItem[] => (Array.isArray(results) ? results.filter(isEditable) : []);
  return {
    search: query => settle(source.search(query)),
    bootstrap: () => settle(source.bootstrap()),
  };
}


/** Carry stable row keys through moves, removals, and structurally equal clones. */
export function createFilterIdentities() {
  const byObject = new WeakMap<PowerSearchFilter, number>();
  let previousBySignature = new Map<string, number[]>();
  let nextId = 0;
  return (filters: ReadonlyArray<PowerSearchFilter>): number[] => {
    const used = new Set<number>();
    const ids = filters.map(filter => {
      const known = byObject.get(filter);
      if (known === undefined || used.has(known)) return undefined;
      used.add(known);
      return known;
    });
    const bySignature = new Map<string, number[]>();
    const result = filters.map((filter, index) => {
      const signature = filterSignature(filter);
      const id = ids[index] ?? previousBySignature.get(signature)?.find(key => !used.has(key)) ?? nextId++;
      used.add(id);
      byObject.set(filter, id);
      const signatures = bySignature.get(signature) ?? [];
      signatures.push(id);
      bySignature.set(signature, signatures);
      return id;
    });
    previousBySignature = bySignature;
    return result;
  };
}


/** Resolve a recorded filter without applying edits to ambiguous clones. */
export function resolveFilterIdentityIndex(
  filters: ReadonlyArray<PowerSearchFilter>,
  source: PowerSearchFilter,
  signature: string,
  preferredIndex: number,
): number | undefined {
  const identity = filters.indexOf(source);
  if (identity >= 0) return identity;
  const preferred = filters[preferredIndex];
  if (preferred && filterSignature(preferred) === signature) return preferredIndex;
  const matches = filters.flatMap((filter, index) => filterSignature(filter) === signature ? [index] : []);
  return matches.length === 1 ? matches[0] : undefined;
}
