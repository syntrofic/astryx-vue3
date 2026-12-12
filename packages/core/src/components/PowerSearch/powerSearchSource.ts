// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/usePowerSearchSource.ts（300 行）

/**
 * @file powerSearchSource.ts
 * @input InternalConfig + maxTypedResults + translator（共享 i18n）
 * @output field 选择 typeahead 的 SearchSource（+ id → item 缓存）
 * @position PowerSearch.vue 使用；缓存让 `change(itemId)` 能取回
 *   auxiliaryData（Vue 版 BaseTypeahead 的 change 事件只回传 item id）。
 *
 * i18n 接线：官方 `usePowerSearchSource` 在 hook 内取 `useComponentTranslator()`；
 * Vue 版拆成纯函数，由调用方传 `strings.t`（`usePowerSearchStrings()`）。
 */

import type {TranslatorFn} from '../../i18n';
import type {SearchSource} from '../Typeahead';
import {
  getLoadedValueOnlyMatches, hasValueOnlyOptIn, loadValueOnlyMatches,
  startValueOnlyMatchesLoad, type ValueOnlyMatchModule, type ValueOnlyPending,
} from './valueOnlyMatchLoader';
import type {
  FilterValue,
  PowerSearchConfig,
  PowerSearchItem,
  PowerSearchOperator,
} from './PowerSearch.types';
import {resolveOperatorLabel} from './resolveOperatorLabel';
import {createInternalConfig} from './internalConfig';
import type {InternalConfig} from './internalConfig';

interface ValueMatch {
  displayValue: string;
  filterValue: FilterValue;
  /** Whether to wrap the display value in quotes (arbitrary string values). */
  quoted: boolean;
}

/** 官方 `resolveValueMatches`。 */
function resolveValueMatches(
  operator: PowerSearchOperator,
  rawValue: string,
): ValueMatch[] {
  const opType = operator.value.type;

  if (opType === 'string') {
    return [
      {
        displayValue: rawValue,
        filterValue: {type: 'string', value: rawValue},
        quoted: true,
      },
    ];
  }

  if (opType === 'string_list') {
    return [
      {
        displayValue: rawValue,
        filterValue: {type: 'string_list', value: [rawValue]},
        quoted: true,
      },
    ];
  }

  if (opType === 'enum') {
    const lower = rawValue.toLowerCase();
    return operator.value.values
      .filter(item => item.label.toLowerCase().includes(lower))
      .map(item => ({
        displayValue: item.label,
        filterValue: {type: 'enum', value: item.value},
        quoted: false,
      }));
  }

  if (opType === 'enum_list') {
    const lower = rawValue.toLowerCase();
    return operator.value.values
      .filter(item => item.label.toLowerCase().includes(lower))
      .map(item => ({
        displayValue: item.label,
        filterValue: {type: 'enum_list', value: [item.value]},
        quoted: false,
      }));
  }

  return [];
}

/**
 * 官方 `groupItems(items, {ungroupedFirst: true})`：
 * 无 group 的条目在前，其后按 group 首次出现顺序分组，组内保持原顺序。
 */
export function groupFieldItems(
  items: ReadonlyArray<PowerSearchItem>,
): PowerSearchItem[] {
  const ungrouped: PowerSearchItem[] = [];
  const groups = new Map<string, PowerSearchItem[]>();
  for (const item of items) {
    const group = item.auxiliaryData?.group;
    if (group == null || group === '') {
      ungrouped.push(item);
      continue;
    }
    const list = groups.get(group);
    if (list == null) {
      groups.set(group, [item]);
    } else {
      list.push(item);
    }
  }
  return [...ungrouped, ...[...groups.values()].flat()];
}

function buildFieldItems(config: InternalConfig): PowerSearchItem[] {
  const items: PowerSearchItem[] = [];
  for (const field of config.getVisibleFields()) {
    const defaultOp = config.getDefaultOperator(field.key);
    items.push({
      id: field.key,
      label: field.label,
      auxiliaryData: {
        fieldKey: field.key,
        operatorKey: defaultOp?.key,
        group: field.group,
      },
    });
  }
  return groupFieldItems(items);
}

export interface PowerSearchSource {
  /** 官方 SearchSource（供 BaseTypeahead 使用）。 */
  source: SearchSource<PowerSearchItem>;
  /** 最近一次 search/bootstrap 返回过的条目（id → item）。 */
  itemById: Map<string, PowerSearchItem>;
}

/**
 * 官方 `usePowerSearchSource` 的纯函数版本。
 * `maxTypedResults` 只截断非空 query 的查询结果；空 query 浏览不截断
 * （PowerSearch 视图本身有 1000 行安全上限）。
 * `translator` 来自 `usePowerSearchStrings().t`（字段 operator 标签文案）。
 */
export function createPowerSearchSource(
  config: InternalConfig,
  maxTypedResults: number,
  translator: TranslatorFn,
  valueOnly?: {maxSourceItems: number; presentation?: 'popover' | 'sheet'},
): PowerSearchSource {
  const byId = new Map<string, PowerSearchItem>();
  const remember = (items: ReadonlyArray<PowerSearchItem>): PowerSearchItem[] => {
    for (const item of items) {
      byId.set(item.id, item);
    }
    return [...items];
  };
  const allItems = buildFieldItems(config);

  const opLabel = (operator: PowerSearchOperator): string =>
    resolveOperatorLabel(operator, translator);

  const pending: ValueOnlyPending = {query: null, loading: null};
  const hasOptIn = hasValueOnlyOptIn(config);
  const cancel = () => {
    const request = pending.query;
    pending.query = null;
    pending.loading = null;
    request?.cancel();
  };
  const source: SearchSource<PowerSearchItem> = {
    cancel,
    search(query, context) {
      cancel();
      const lower = query.toLowerCase().trim();
      if (lower === '') {
        return remember(allItems);
      }

      const results: PowerSearchItem[] = [];
      const seen = new Set<string>();

      for (const field of config.getVisibleFields()) {
        if (
          field.typeaheadMinQueryLength != null &&
          lower.length < field.typeaheadMinQueryLength
        ) {
          continue;
        }

        const fieldMatches =
          field.label.toLowerCase().includes(lower) ||
          field.typeaheadAliases?.some(alias =>
            alias.toLowerCase().includes(lower),
          );

        if (fieldMatches) {
          const defaultOp = config.getDefaultOperator(field.key);
          const fieldId = field.key;
          if (!seen.has(fieldId)) {
            seen.add(fieldId);
            results.push({
              id: fieldId,
              label: field.label,
              auxiliaryData: {
                fieldKey: field.key,
                operatorKey: defaultOp?.key,
              },
            });
          }
        }

        for (const operator of field.operators) {
          const combinedLabel = `${field.label} ${opLabel(operator)}`.toLowerCase();
          if (combinedLabel.includes(lower)) {
            const id = `${field.key}:${operator.key}`;
            if (!seen.has(id)) {
              seen.add(id);
              results.push({
                id,
                label: `${field.label} ${opLabel(operator)}`,
                auxiliaryData: {
                  fieldKey: field.key,
                  operatorKey: operator.key,
                },
              });
            }
          }
        }
      }

      // Field + operator + value suggestions（string / enum 值类型）
      for (const field of config.getVisibleFields()) {
        if (field.isValueMatchAllowed === false) {
          continue;
        }

        const fieldLabel = field.label.toLowerCase();

        let hasExactOperatorMatch = false;
        for (const operator of field.operators) {
          const prefix = `${fieldLabel} ${opLabel(operator).toLowerCase()} `;
          if (lower.startsWith(prefix) && lower.length > prefix.length) {
            const rawValue = query.slice(prefix.length);
            const matches = resolveValueMatches(operator, rawValue);
            if (matches.length > 0) {
              hasExactOperatorMatch = true;
            }
            for (const match of matches) {
              const id = `${field.key}:${operator.key}:value:${match.displayValue}`;
              if (!seen.has(id)) {
                seen.add(id);
                results.push({
                  id,
                  label: `${field.label} ${opLabel(operator)} ${
                    match.quoted
                      ? `"${match.displayValue}"`
                      : match.displayValue
                  }`,
                  auxiliaryData: {
                    fieldKey: field.key,
                    operatorKey: operator.key,
                    filterValue: match.filterValue,
                  },
                });
              }
            }
          }
        }

        const fieldPrefix = `${fieldLabel} `;
        if (
          !hasExactOperatorMatch &&
          lower.startsWith(fieldPrefix) &&
          lower.length > fieldPrefix.length
        ) {
          const remainder = lower.slice(fieldPrefix.length);
          const isOperatorPrefix = field.operators.some(operator =>
            opLabel(operator).toLowerCase().startsWith(remainder),
          );
          if (!isOperatorPrefix) {
            const rawValue = query.slice(fieldPrefix.length);
            for (const operator of field.operators) {
              const matches = resolveValueMatches(operator, rawValue);
              for (const match of matches) {
                const id = `${field.key}:${operator.key}:value:${match.displayValue}`;
                if (!seen.has(id)) {
                  seen.add(id);
                  results.push({
                    id,
                    label: `${field.label} ${opLabel(operator)} ${
                      match.quoted
                        ? `"${match.displayValue}"`
                        : match.displayValue
                    }`,
                    auxiliaryData: {
                      fieldKey: field.key,
                      operatorKey: operator.key,
                      filterValue: match.filterValue,
                    },
                  });
                }
              }
            }
          }
        }
      }

      // contentSearchFieldKey：查询既非精确 field 也非精确 field+operator 时，
      // 在结果最前面插入内容搜索条目。
      const contentFieldKey = config.config.contentSearchFieldKey;
      const hasExactMatch = config
        .getVisibleFields()
        .some(
          field =>
            field.label.toLowerCase() === lower ||
            field.operators.some(
              operator =>
                `${field.label} ${opLabel(operator)}`.toLowerCase() === lower,
            ),
        );
      let hasContentSearchRow = false;
      if (contentFieldKey && !hasExactMatch) {
        const contentField = config.getField(contentFieldKey);
        const contentOp = config.getDefaultOperator(contentFieldKey);
        if (contentField && contentOp) {
          hasContentSearchRow = true;
          results.unshift({
            id: `__content_search__:${query}`,
            label: `"${query}"`,
            auxiliaryData: {
              fieldKey: contentFieldKey,
              operatorKey: contentOp.key,
              filterValue: {type: 'string', value: query},
            },
          });
        }
      }

      const typedRows = remember(results.slice(0, maxTypedResults));
      if (!hasOptIn || !valueOnly) return typedRows;
      const answer = (module: ValueOnlyMatchModule) => {
        const rows = module.withValueOnlyMatches({
          config, query, t: translator, typedRows, hasContentSearchRow,
          maxSourceItems: valueOnly.maxSourceItems, pending,
          context: context && {update: items => context.update(remember(items))},
        });
        return Array.isArray(rows) ? remember(rows) : rows.then(remember);
      };
      const ready = getLoadedValueOnlyMatches();
      if (ready) return answer(ready);
      const token = {};
      pending.loading = token;
      context?.update(typedRows);
      return loadValueOnlyMatches().then(module => {
        if (pending.loading !== token) throw new Error('The value-only query was superseded.');
        pending.loading = null;
        return answer(module);
      }, () => typedRows);
    },

    bootstrap(): PowerSearchItem[] {
      if (valueOnly && hasOptIn && valueOnly.presentation !== 'sheet') {
        startValueOnlyMatchesLoad();
      }
      return remember(allItems);
    },
  };

  return {source, itemById: byId};
}

/** 从 config 直接构建（不缓存）的便捷形式，供测试/工具使用。 */
export function buildSourceFromConfig(
  config: PowerSearchConfig,
  maxTypedResults: number,
  translator: TranslatorFn,
): PowerSearchSource {
  return createPowerSearchSource(
    createInternalConfig(config),
    maxTypedResults,
    translator,
    {maxSourceItems: 10},
  );
}
