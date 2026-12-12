// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 的 i18n 生成英文目录（PowerSearch 家族 +
// 复用的 Tokenizer key）。

/**
 * @file PowerSearch.strings.ts
 * @input 共享 i18n 层（`useComponentTranslator` / `useLocale` / shipped english）
 * @output `usePowerSearchStrings()` —— PowerSearch 全家族文案的翻译门面，
 *   按消费模块分组（search / sheet / editor / valueEditor / format）
 * @position 替代旧的 `PowerSearch.i18n.ts` 英文 shim。文案的单一来源是共享
 *   `i18n` 子系统的 per-component 英文 catalog（官方 `generated-english/`），
 *   随最近的 `InternationalizationProvider` locale 生效；无 Provider 时回退英文。
 *
 * 与官方的结构差异（见 docs/parity/PowerSearch.md 偏差 8）：
 * 官方按源文件各自 `registerEnglishFallback` + 各自 `useComponentTranslator()`；
 * Vue 版按 DateInput 的既有做法收敛为本目录唯一门面——一处注册 8 份英文
 * catalog（PowerSearch 目录 7 份 + Tokenizer 1 份，后者提供 `@astryx.tokenizer.*`
 * 的 3 个复用 key），消费模块只拿自己那一组。
 *
 * 纯函数模块（`format.ts` / `resolveOperatorLabel.ts`）不读 Provider：
 * `format.ts` 接收本文件的 `PowerSearchFormatStrings` + `locale` 参数；
 * `resolveOperatorLabel` 接收 `TranslatorFn`（自定义 operator 可命名任意
 * Astryx key，官方同样注册整份英文并接收 translator）。
 */

import type {Locale, TranslatorFn} from '../../i18n';
import {
  registerEnglishFallback,
  useComponentTranslator,
  useLocale,
} from '../../i18n';
import powerSearchEnglish from '../../i18n/generated-english/PowerSearch/PowerSearch.generated';
import powerSearchBottomSheetEnglish from '../../i18n/generated-english/PowerSearch/PowerSearchBottomSheet.generated';
import powerSearchEditPopoverEnglish from '../../i18n/generated-english/PowerSearch/PowerSearchEditPopover.generated';
import powerSearchValueEditorEnglish from '../../i18n/generated-english/PowerSearch/PowerSearchValueEditor.generated';
import formatFilterValueEnglish from '../../i18n/generated-english/PowerSearch/formatFilterValue.generated';
import formatTokenValueEnglish from '../../i18n/generated-english/PowerSearch/formatTokenValue.generated';
import usePowerSearchConfigEnglish from '../../i18n/generated-english/PowerSearch/usePowerSearchConfig.generated';
import tokenizerEnglish from '../../i18n/generated-english/Tokenizer/Tokenizer.generated';

// 官方模式：模块只注册自己命名的英文（per-component generated map）。
registerEnglishFallback(powerSearchEnglish);
registerEnglishFallback(powerSearchBottomSheetEnglish);
registerEnglishFallback(powerSearchEditPopoverEnglish);
registerEnglishFallback(powerSearchValueEditorEnglish);
registerEnglishFallback(formatFilterValueEnglish);
registerEnglishFallback(formatTokenValueEnglish);
registerEnglishFallback(usePowerSearchConfigEnglish);
registerEnglishFallback(tokenizerEnglish);

/** `PowerSearch.vue`（主 tokenizer）消费的文案。 */
export interface PowerSearchSearchStrings {
  /** `@astryx.powersearch.label`（无 `label` prop 时的字段 label）。 */
  readonly label: string;
  /** `@astryx.powersearch.placeholder`。 */
  readonly placeholder: string;
  /** `@astryx.powersearch.editor.apply`（popover 的保存按钮文案）。 */
  readonly saveButtonLabel: string;
  /** `@astryx.powersearch.resultCount`：`{count, number} result(s)`。 */
  readonly resultCount: (count: number) => string;
  /** `@astryx.powersearch.editableFiltersRemoved`（clear-all 播报）。 */
  readonly editableFiltersRemoved: string;
  /** `@astryx.powersearch.allFiltersRemoved`（clear-all 播报）。 */
  readonly allFiltersRemoved: string;
  /** `@astryx.tokenizer.clearAll`。 */
  readonly clearAll: string;
  /** `@astryx.tokenizer.tokenAdded`。 */
  readonly tokenAdded: (label: string) => string;
  /** `@astryx.tokenizer.tokenRemoved`。 */
  readonly tokenRemoved: (label: string) => string;
}

/** `PowerSearchBottomSheet.vue`（触摸呈现）消费的文案。 */
export interface PowerSearchSheetStrings {
  readonly filtersTitle: string;
  readonly addFilter: string;
  readonly done: string;
  readonly clearAll: string;
  /** 与 `editor.cancel` 同 key：官方防丢确认里复用同一文案。 */
  readonly cancel: string;
  /** 与 `editor.apply` 同 key。 */
  readonly apply: string;
  /** 与 `editor.operator` 同 key。 */
  readonly operator: string;
  /** 与 `search.placeholder` 同 key（content-search 输入框）。 */
  readonly placeholder: string;
  readonly noFilters: string;
  readonly noFiltersInDraft: string;
  readonly noFiltersDescription: string;
  readonly noMatchingFields: string;
  readonly searchFields: string;
  readonly searchFieldsPlaceholder: string;
  readonly search: string;
  readonly searchResults: string;
  readonly noResults: string;
  readonly tryDifferentSearch: string;
  readonly ungroupedFields: string;
  readonly clearAllTitle: string;
  readonly clearAllDescription: string;
  readonly clearAllCancel: string;
  readonly clearAllConfirm: string;
  readonly discardTitle: string;
  readonly discardDescription: string;
  readonly keepEditing: string;
  readonly discardConfirm: string;
  /** `@astryx.powersearch.sheet.fieldOperator`：`{field} {operator}`。 */
  readonly fieldOperator: (field: string, operator: string) => string;
  /** `@astryx.powersearch.sheet.labelValue`：`{label} {value}`。 */
  readonly labelValue: (label: string, value: string) => string;
  /** `@astryx.powersearch.sheet.removeFilter`：`Remove {field} filter`。 */
  readonly removeFilter: (field: string) => string;
  /** 与 `search.tokenAdded` 同 key。 */
  readonly tokenAdded: (label: string) => string;
  /** 与 `search.tokenRemoved` 同 key。 */
  readonly tokenRemoved: (label: string) => string;
  /** 与 `search.editableFiltersRemoved` 同 key。 */
  readonly editableFiltersRemoved: string;
  /** 与 `search.allFiltersRemoved` 同 key。 */
  readonly allFiltersRemoved: string;
}

/** `PowerSearchEditPopover.vue`（popover 编辑器）消费的文案。 */
export interface PowerSearchEditorStrings {
  readonly field: string;
  readonly group: string;
  readonly operator: string;
  readonly cancel: string;
  readonly apply: string;
  readonly delete: string;
}

/** `PowerSearchValueEditor.vue`（按值类型分发的编辑器）消费的文案。 */
export interface PowerSearchValueEditorStrings {
  readonly value: string;
  readonly values: string;
  readonly searchPlaceholder: string;
  readonly enterValuePlaceholder: string;
  readonly addValuesPlaceholder: string;
  readonly enterNumberPlaceholder: string;
  readonly time: string;
  readonly date: string;
  readonly relativeDate: string;
  readonly dateRange: string;
  readonly selectValuesPlaceholder: string;
  readonly entities: string;
  /** `@astryx.powersearch.sheet.relativeDaysAgo`。 */
  readonly relativeDaysAgo: (count: number) => string;
  /** `@astryx.powersearch.sheet.relativeDaysFromNow`。 */
  readonly relativeDaysFromNow: (count: number) => string;
  /** `@astryx.powersearch.sheet.relativeWeeksAgo`。 */
  readonly relativeWeeksAgo: (count: number) => string;
  /** `@astryx.powersearch.sheet.relativeWeeksFromNow`。 */
  readonly relativeWeeksFromNow: (count: number) => string;
  /** `@astryx.powersearch.sheet.relativeMonthsAgo`。 */
  readonly relativeMonthsAgo: (count: number) => string;
  /** `@astryx.powersearch.sheet.relativeMonthsFromNow`。 */
  readonly relativeMonthsFromNow: (count: number) => string;
}

/**
 * `format.ts` 纯函数消费的文案（`{count, number}` + plural 全在共享 i18n
 * 的 ICU 子集里求值，不在本组件内）。
 */
export interface PowerSearchFormatStrings {
  readonly t?: TranslatorFn;
  /** `@astryx.powersearch.valueEditor.itemsCount`。 */
  readonly itemsCount: (count: number) => string;
  /** `@astryx.powersearch.valueEditor.entitiesCount`。 */
  readonly entitiesCount: (count: number) => string;
  /** `@astryx.powersearch.valueEditor.filtersCount`。 */
  readonly filtersCount: (count: number) => string;
  /** `@astryx.powersearch.valueEditor.dateRange`。 */
  readonly dateRange: string;
  /** `@astryx.powersearch.token.fieldOperator`：`{field}: {operator}`。 */
  readonly fieldOperator: (field: string, operator: string) => string;
  /** `@astryx.powersearch.token.labelValue`：`{label} {value}`。 */
  readonly labelValue: (label: string, value: string) => string;
}

/**
 * PowerSearch 全家族文案。字段是 getter：每次读取都经当前 Provider 的
 * translator 求值，因此模板/计算属性中的 locale 切换是响应式的。
 */
export interface PowerSearchStrings {
  /** 当前 Provider 绑定的 translator（`resolveOperatorLabel` 等任意-key 查询用）。 */
  readonly t: TranslatorFn;
  /** 当前 Provider locale（数字/日期格式化）。 */
  readonly locale: Locale;
  /** `PowerSearch.vue`。 */
  readonly search: PowerSearchSearchStrings;
  /** `PowerSearchBottomSheet.vue`。 */
  readonly sheet: PowerSearchSheetStrings;
  /** `PowerSearchEditPopover.vue`。 */
  readonly editor: PowerSearchEditorStrings;
  /** `PowerSearchValueEditor.vue`。 */
  readonly valueEditor: PowerSearchValueEditorStrings;
  /** `format.ts` 纯函数。 */
  readonly format: PowerSearchFormatStrings;
}

/**
 * 用给定 translator/locale 组装文案门面。
 * - 组件内用 `usePowerSearchStrings()`（跟随 Provider）；
 * - 测试/非 setup 代码用 `createPowerSearchStrings(getResolve('en', {}))`。
 */
export function createPowerSearchStrings(
  t: TranslatorFn,
  getLocale: () => Locale = () => 'en',
): PowerSearchStrings {
  return {
    t,
    get locale(): Locale {
      return getLocale();
    },
    search: {
      get label() {
        return t('@astryx.powersearch.label');
      },
      get placeholder() {
        return t('@astryx.powersearch.placeholder');
      },
      get saveButtonLabel() {
        return t('@astryx.powersearch.editor.apply');
      },
      resultCount: count =>
        t('@astryx.powersearch.resultCount', {count}),
      get editableFiltersRemoved() {
        return t('@astryx.powersearch.editableFiltersRemoved');
      },
      get allFiltersRemoved() {
        return t('@astryx.powersearch.allFiltersRemoved');
      },
      get clearAll() {
        return t('@astryx.tokenizer.clearAll');
      },
      tokenAdded: label => t('@astryx.tokenizer.tokenAdded', {label}),
      tokenRemoved: label => t('@astryx.tokenizer.tokenRemoved', {label}),
    },
    sheet: {
      get filtersTitle() {
        return t('@astryx.powersearch.sheet.filtersTitle');
      },
      get addFilter() {
        return t('@astryx.powersearch.sheet.addFilter');
      },
      get done() {
        return t('@astryx.powersearch.sheet.done');
      },
      get clearAll() {
        return t('@astryx.powersearch.sheet.clearAll');
      },
      get cancel() {
        return t('@astryx.powersearch.editor.cancel');
      },
      get apply() {
        return t('@astryx.powersearch.editor.apply');
      },
      get operator() {
        return t('@astryx.powersearch.editor.operator');
      },
      get placeholder() {
        return t('@astryx.powersearch.placeholder');
      },
      get noFilters() {
        return t('@astryx.powersearch.sheet.noFilters');
      },
      get noFiltersInDraft() {
        return t('@astryx.powersearch.sheet.noFiltersInDraft');
      },
      get noFiltersDescription() {
        return t('@astryx.powersearch.sheet.noFiltersDescription');
      },
      get noMatchingFields() {
        return t('@astryx.powersearch.sheet.noMatchingFields');
      },
      get searchFields() {
        return t('@astryx.powersearch.sheet.searchFields');
      },
      get searchFieldsPlaceholder() {
        return t('@astryx.powersearch.sheet.searchFieldsPlaceholder');
      },
      get search() {
        return t('@astryx.powersearch.sheet.search');
      },
      get searchResults() {
        return t('@astryx.powersearch.sheet.searchResults');
      },
      get noResults() {
        return t('@astryx.powersearch.sheet.noResults');
      },
      get tryDifferentSearch() {
        return t('@astryx.powersearch.sheet.tryDifferentSearch');
      },
      get ungroupedFields() {
        return t('@astryx.powersearch.sheet.ungroupedFields');
      },
      get clearAllTitle() {
        return t('@astryx.powersearch.sheet.clearAllTitle');
      },
      get clearAllDescription() {
        return t('@astryx.powersearch.sheet.clearAllDescription');
      },
      get clearAllCancel() {
        return t('@astryx.powersearch.sheet.clearAllCancel');
      },
      get clearAllConfirm() {
        return t('@astryx.powersearch.sheet.clearAllConfirm');
      },
      get discardTitle() {
        return t('@astryx.powersearch.sheet.discardTitle');
      },
      get discardDescription() {
        return t('@astryx.powersearch.sheet.discardDescription');
      },
      get keepEditing() {
        return t('@astryx.powersearch.sheet.keepEditing');
      },
      get discardConfirm() {
        return t('@astryx.powersearch.sheet.discardConfirm');
      },
      fieldOperator: (field, operator) =>
        t('@astryx.powersearch.sheet.fieldOperator', {field, operator}),
      labelValue: (label, value) =>
        t('@astryx.powersearch.sheet.labelValue', {label, value}),
      removeFilter: field =>
        t('@astryx.powersearch.sheet.removeFilter', {field}),
      tokenAdded: label => t('@astryx.tokenizer.tokenAdded', {label}),
      tokenRemoved: label => t('@astryx.tokenizer.tokenRemoved', {label}),
      get editableFiltersRemoved() {
        return t('@astryx.powersearch.editableFiltersRemoved');
      },
      get allFiltersRemoved() {
        return t('@astryx.powersearch.allFiltersRemoved');
      },
    },
    editor: {
      get field() {
        return t('@astryx.powersearch.editor.field');
      },
      get group() {
        return t('@astryx.powersearch.editor.group');
      },
      get operator() {
        return t('@astryx.powersearch.editor.operator');
      },
      get cancel() {
        return t('@astryx.powersearch.editor.cancel');
      },
      get apply() {
        return t('@astryx.powersearch.editor.apply');
      },
      get delete() {
        return t('@astryx.powersearch.editor.delete');
      },
    },
    valueEditor: {
      get value() {
        return t('@astryx.powersearch.valueEditor.value');
      },
      get values() {
        return t('@astryx.powersearch.valueEditor.values');
      },
      get searchPlaceholder() {
        return t('@astryx.powersearch.valueEditor.searchPlaceholder');
      },
      get enterValuePlaceholder() {
        return t('@astryx.powersearch.valueEditor.enterValuePlaceholder');
      },
      get addValuesPlaceholder() {
        return t('@astryx.powersearch.valueEditor.addValuesPlaceholder');
      },
      get enterNumberPlaceholder() {
        return t('@astryx.powersearch.valueEditor.enterNumberPlaceholder');
      },
      get time() {
        return t('@astryx.powersearch.valueEditor.time');
      },
      get date() {
        return t('@astryx.powersearch.valueEditor.date');
      },
      get relativeDate() {
        return t('@astryx.powersearch.valueEditor.relativeDate');
      },
      get dateRange() {
        return t('@astryx.powersearch.valueEditor.dateRange');
      },
      get selectValuesPlaceholder() {
        return t('@astryx.powersearch.valueEditor.selectValuesPlaceholder');
      },
      get entities() {
        return t('@astryx.powersearch.valueEditor.entities');
      },
      relativeDaysAgo: count =>
        t('@astryx.powersearch.sheet.relativeDaysAgo', {count}),
      relativeDaysFromNow: count =>
        t('@astryx.powersearch.sheet.relativeDaysFromNow', {count}),
      relativeWeeksAgo: count =>
        t('@astryx.powersearch.sheet.relativeWeeksAgo', {count}),
      relativeWeeksFromNow: count =>
        t('@astryx.powersearch.sheet.relativeWeeksFromNow', {count}),
      relativeMonthsAgo: count =>
        t('@astryx.powersearch.sheet.relativeMonthsAgo', {count}),
      relativeMonthsFromNow: count =>
        t('@astryx.powersearch.sheet.relativeMonthsFromNow', {count}),
    },
    format: {
      t,
      itemsCount: count =>
        t('@astryx.powersearch.valueEditor.itemsCount', {count}),
      entitiesCount: count =>
        t('@astryx.powersearch.valueEditor.entitiesCount', {count}),
      filtersCount: count =>
        t('@astryx.powersearch.valueEditor.filtersCount', {count}),
      get dateRange() {
        return t('@astryx.powersearch.valueEditor.dateRange');
      },
      fieldOperator: (field, operator) =>
        t('@astryx.powersearch.token.fieldOperator', {field, operator}),
      labelValue: (label, value) =>
        t('@astryx.powersearch.token.labelValue', {label, value}),
    },
  };
}

/**
 * PowerSearch 文案（在 setup 内调用）。跟随最近的
 * `InternationalizationProvider`：translator 在调用点读上下文，静态文案是
 * getter，因此 Provider 切换 locale 时模板/计算属性会重新求值。
 */
export function usePowerSearchStrings(): PowerSearchStrings {
  const t = useComponentTranslator();
  const locale = useLocale();
  return createPowerSearchStrings(t, () => locale.value);
}
