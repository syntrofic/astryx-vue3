// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/powerSearchSheetUtils.ts 的
// content-search / field 匹配子集（fieldMatchesQuery / createSheetSuggestionSource）

/**
 * @file powerSearchSheetUtils.ts
 * @input InternalConfig + 字段 typeahead 的 SearchSource
 * @output bottom-sheet 呈现的纯查询辅助：字段搜索匹配、content-search 的同步和异步
 *   建议源（把 popover 的字段建议作为内容搜索行）
 * @position PowerSearch bottom-sheet 呈现的纯逻辑；与 React 渲染无关。
 *
 * 同时维护 Filters 行的稳定标识，避免重排或克隆时把焦点交到不同项。
 */

import {filterSignature} from './powerSearchSheetDraft';
import type {SearchContext, SearchSource} from '../Typeahead';
import type {InternalConfig} from './internalConfig';
import type {
  PowerSearchField,
  PowerSearchFilter,
  PowerSearchItem,
  PowerSearchOperator,
} from './PowerSearch.types';

/**
 * 官方 `isSupportedOperator`：value 步是否用 sheet 自带控件（选择行或
 * popover 编辑器的 sheet 呈现）编辑该操作符的值。`nested` 是唯一例外：
 * 它由 popover 的内建 NestedEditor 在 value 步正文中渲染，因此每个操作符
 * 都能打开可编辑的 value 步，没有任何字段被落下。
 */
export function isSupportedOperator(operator: PowerSearchOperator): boolean {
  return operator.value.type !== 'nested';
}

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

export interface SheetSuggestionSource {
  /**
   * Answers as the typeahead's source does: a list, or a promise for the
   * final list with partial lists through `context.update` meanwhile.
   */
  search(
    query: string,
    context?: SearchContext<PowerSearchItem>,
  ): PowerSearchItem[] | Promise<PowerSearchItem[]>;
  bootstrap(): PowerSearchItem[];
  /** Cancels the query still waiting on a source, if any. */
  cancel(): void;
}

/**
 * The field typeahead source as the content search's rows: the popover
 * presentation's own suggestions, minus any whose field the config no longer
 * knows, in every partial and final list.
 */
export function createSheetSuggestionSource(
  config: InternalConfig,
  source: SearchSource<PowerSearchItem>,
): SheetSuggestionSource {
  // Every suggestion whose field the config knows is offered: the value step
  // edits every operator, `nested` included.
  const isEditable = (item: PowerSearchItem): boolean => {
    const aux = item.auxiliaryData;
    return aux != null && config.getField(aux.fieldKey) != null;
  };
  const editable = (items: PowerSearchItem[]): PowerSearchItem[] =>
    items.filter(isEditable);
  return {
    search(query, context): PowerSearchItem[] | Promise<PowerSearchItem[]> {
      const results = source.search(
        query,
        context == null
          ? undefined
          : {update: items => context.update(editable(items))},
      );
      return Array.isArray(results)
        ? editable(results)
        : results.then(editable);
    },
    bootstrap() {
      const results = source.bootstrap();
      return Array.isArray(results) ? editable(results) : [];
    },
    cancel() {
      source.cancel?.();
    },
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

/**
 * 官方 `nearestEditableIndex`（逐条照抄）：删除 `removedIndex` 处的 filter
 * 后，焦点应落在**剩余行中最近的可编辑行**，距离相同时偏好被删位置**之后**
 * 的行。`isRowButton` 是 Filters sheet 自己判定「行是不是按钮」的规则：
 * 字段可交互且 filter 非只读（`nested` 或过期 filter 的行也是按钮）。
 *
 * 距离在被删后的新数组下标空间中度量（与官方一致：`nextFilters` 是删除后
 * 的列表，`removedIndex` 是删除前的下标）。
 */
export function nearestEditableIndex(
  nextFilters: ReadonlyArray<PowerSearchFilter>,
  removedIndex: number,
  isRowButton: (filter: PowerSearchFilter) => boolean = filter =>
    !filter.isReadOnly,
): number | undefined {
  const editableIndices = nextFilters.flatMap((candidate, candidateIndex) =>
    isRowButton(candidate) ? [candidateIndex] : [],
  );
  return editableIndices.reduce<number | undefined>((nearest, candidate) => {
    if (nearest == null) {
      return candidate;
    }
    const candidateDistance = Math.abs(candidate - removedIndex);
    const nearestDistance = Math.abs(nearest - removedIndex);
    if (candidateDistance < nearestDistance) {
      return candidate;
    }
    if (
      candidateDistance === nearestDistance &&
      candidate >= removedIndex &&
      nearest < removedIndex
    ) {
      return candidate;
    }
    return nearest;
  }, undefined);
}
