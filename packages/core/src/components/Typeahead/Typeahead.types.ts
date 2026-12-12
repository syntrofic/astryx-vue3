// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Typeahead/types.ts + Typeahead.tsx +
//           BaseTypeahead.tsx + TypeaheadItem.tsx（类型面）

/**
 * @file Typeahead.types.ts
 * @input 官方 SearchableItem / SearchContext / SearchSource / Typeahead /
 *        BaseTypeahead / TypeaheadItem 的 Props 与 Handle
 * @output Typeahead 家族公共类型
 * @position Typeahead 模块类型唯一来源
 *
 * Vue 映射（ADR-5）：
 * - `searchSource` 仍是 prop（对象含 search/bootstrap/cancel）；fixtures 用
 *   普通对象（SSR 关闭态不会调用 search）；
 * - `item.element` / `renderItem` / `icon` 等内容型 → VNode / 组件 / 插槽；
 * - `handleRef` 提供焦点与列表控制，Vue 模板引用也暴露常用操作。
 */

import type {Component, VNode, VNodeChild} from 'vue';
import type {
  FieldContainerStyleProps,
  FieldControlStyleProps,
} from '../Field';
import type {SizeValue, XStyle} from '../../utils';
import type {VueRef} from '../../composables/useMergedRefs';

export type TypeaheadContent = VNodeChild | Component;

/** 官方 SearchableItem（最小条目接口）。 */
export interface SearchableItem<TAuxData = unknown> {
  id: string;
  label: string;
  /** Pre-rendered content used by the default result row. */
  element?: TypeaheadContent;
  /**
   * The item's secondary control as one node the caller renders and names;
   * the same key with the same type as `SelectorOptionData.action`
   * (`spec:AST-058`). 固定官方 0.7.17 的 typeahead 面板与 Tokenizer
   * bottom-sheet 行都暂不渲染它，只在开发期警告；缺省与 `null` 同义。
   */
  action?: TypeaheadContent;
  /** 分组名（BaseTypeahead 按它渲染组标题）。 */
  auxiliaryData?: TAuxData;
}

/** 官方 SearchContext（search 的第二个参数）。 */
export interface SearchContext<T extends SearchableItem = SearchableItem> {
  /** 在 `search()` settle 之前先展示一批评分结果。 */
  update(items: T[]): void;
}

/** 官方 SearchSource。 */
export interface SearchSource<T extends SearchableItem = SearchableItem> {
  search(query: string, context?: SearchContext<T>): Promise<T[]> | T[];
  bootstrap(): Promise<T[]> | T[];
  cancel?(): void;
}

export type TypeaheadSize = 'sm' | 'md' | 'lg';
export type TypeaheadStatusType = 'warning' | 'error' | 'success';
export type TypeaheadVariant = 'input' | 'secondary' | 'ghost';

export interface TypeaheadStatus {
  type: TypeaheadStatusType;
  message?: string;
}

/** 官方 BaseTypeaheadHandle。 */
export interface BaseTypeaheadHandle {
  focus: () => void;
  blur: () => void;
  open: () => void;
  close: () => void;
  el?: HTMLInputElement | null;
  isOpen?: () => boolean;
  setQuery?: (query: string) => void;
  /** @internal Clear the input with pick semantics, without scheduling another search. */
  clearQueryForSelection?: () => void;
}

/** Information passed to a listbox menu renderer. Render the listbox once. */
export interface BaseTypeaheadListboxMenuInfo {
  listbox: VNode;
  query: string;
  isBusy: boolean;
  isEmptySearch: boolean;
  close: () => void;
}

export interface BaseTypeaheadDialogMenuInfo {
  query: string;
  close: () => void;
}

export type BaseTypeaheadMenu =
  | {
      /** @internal Optional explicit id. Otherwise each instance uses a hydration-stable Vue id. */
      id?: string;
      role: 'listbox';
      render?: (info: BaseTypeaheadListboxMenuInfo) => TypeaheadContent;
    }
  | {
      /** @internal Vue adaptation: a caller-owned dialog may supply its layer id. */
      id?: string;
      role: 'dialog';
      /** The dialog's accessible name. */
      label: string;
      render: (info: BaseTypeaheadDialogMenuInfo) => TypeaheadContent;
    };

export type TypeaheadValue<T extends SearchableItem = SearchableItem> = string | T | null;
type ChangeValue<T extends SearchableItem> = {change(value: TypeaheadValue<T>): void}['change'];

/** 官方 BaseTypeaheadProps 的 Vue 投影。 */
export interface BaseTypeaheadProps<T extends SearchableItem = SearchableItem> {
  searchSource: SearchSource<T>;
  value?: TypeaheadValue<T>;
  onChange?: ChangeValue<T>;
  onChangeQuery?: (query: string) => void;
  placeholder?: string;
  size?: TypeaheadSize;
  isDisabled?: boolean;
  isFocusableDisabled?: boolean;
  hasAutoFocus?: boolean;
  hasEntriesOnFocus?: boolean;
  minQueryLength?: number;
  /** @internal Entries derived from the query after search settles or below the search threshold. */
  __queryEntries?: (query: string, results: T[]) => T[];
  debounceMs?: number;
  maxMenuItems?: number;
  emptySearchText?: TypeaheadContent;
  renderItem?: (item: T) => TypeaheadContent;
  inputId?: string;
  inputTabIndex?: number;
  inputXStyle?: XStyle;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  menuWidth?: number;
  menu?: BaseTypeaheadMenu;
  anchorRef?: ((el: HTMLElement | null) => void) | {current: HTMLElement | null};
  handleRef?: VueRef<BaseTypeaheadHandle>;
  xstyle?: XStyle;
  onOpenChange?: (isOpen: boolean) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
}

/** 官方 TypeaheadProps 的 Vue 投影。 */
export interface TypeaheadProps<T extends SearchableItem = SearchableItem>
  extends FieldContainerStyleProps,
    FieldControlStyleProps {
  label: string;
  searchSource: SearchSource<T>;
  value?: TypeaheadValue<T>;
  isLabelHidden?: boolean;
  description?: string;
  isOptional?: boolean;
  isRequired?: boolean;
  isDisabled?: boolean;
  disabledMessage?: string;
  placeholder?: string;
  size?: TypeaheadSize;
  status?: TypeaheadStatus;
  statusVariant?: 'attached' | 'detached' | 'tooltip';
  labelTooltip?: string;
  width?: SizeValue;
  startIcon?: TypeaheadContent;
  hasClear?: boolean;
  hasAutoFocus?: boolean;
  hasEntriesOnFocus?: boolean;
  minQueryLength?: number;
  debounceMs?: number;
  maxMenuItems?: number;
  emptySearchText?: TypeaheadContent;
  renderItem?: (item: T) => TypeaheadContent;
  onChange?: ChangeValue<T>;
  onChangeQuery?: (query: string) => void;
  onOpenChange?: (isOpen: boolean) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  handleRef?: VueRef<BaseTypeaheadHandle>;
  menu?: BaseTypeaheadMenu;
  'data-testid'?: string;
}

/** 官方 TypeaheadItemProps 的 Vue 投影。 */
export interface TypeaheadItemProps<T extends SearchableItem = SearchableItem> {
  item: T;
  icon?: TypeaheadContent;
  description?: string;
  isDisabled?: boolean;
  /** 无效（官方同）：分组用 item.auxiliaryData.group。 */
  group?: string;
  className?: string;
  xstyle?: XStyle;
}
