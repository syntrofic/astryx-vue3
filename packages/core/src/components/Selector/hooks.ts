// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/hooks.ts（874 行的行为子集）
//           + src/hooks/useTypeahead.ts + src/utils/typeaheadMatch.ts
//           + src/utils/enabledEdgeIndex.ts

/**
 * @file hooks.ts
 * @input 选项列表 / 受控值 / 打开状态
 * @output useSelectorIds / useCombobox / useTypeahead / typeaheadMatch 工具
 * @position Selector 家族内部行为核心；MultiSelector / ComplexSelector 复用
 *
 * 已移植（逐条对齐官方）：
 * - useCombobox 的键盘模型（ArrowUp/Down/Home/End/PageUp/PageDown/Enter/Space/
 *   Escape/Tab/Delete/Backspace + 打开瞬间落点、禁用项跳过、开/关循环规则）；
 * - useTypeahead（750ms buffer、同字母循环、NFD 折叠、精确匹配优先、Space 规则）；
 * - React id 形状（`_R_0_` / `_R_0H1_`）以保证 L2 对悬空 aria 引用（listbox id）
 *   的归一化与官方一致（Vue `useId()` 产出 `v-N`；映射后悬空引用值相同）。
 *
 * 与官方的差异见 docs/parity/Selector.md。
 */

import {onScopeDispose, ref, toValue, useId, watch, type MaybeRefOrGetter, type Ref} from 'vue';
import {isImeKeyEvent} from '../../composables/platform';
import {useHighlightedOptionScroll} from '../../composables/useHighlightedOptionScroll';
import type {SelectorOptionData} from './SelectorOption.types';

// =============================================================================
// useSelectorIds —— React 形状的 useId
// =============================================================================

/**
 * 官方 id 形状：第一个 `useId()` 是 `_R_0_`，同组件后续调用是 `_R_0H1_`、
 * `_R_0H2_` …（React 19 SSR 的 base32 子编号）。
 *
 * 为什么不是直接用 `useId()`：浮层关闭时 SSR 只输出惰性 `<template>`，
 * `aria-controls={listboxId}` 是**悬空引用**；L2 只归一化「文档中存在的 id」，
 * 悬空引用会逐字符比较。映射成 React 同形值是仅有的无损对齐方式（同
 * `Layer/layerId.ts` 的做法，区别是本组件一次生成整组 id）。
 */
export interface SelectorIdSet {
  readonly triggerId: string;
  readonly listboxId: string;
  readonly descriptionId: string;
  readonly statusMessageId: string;
  readonly fieldLabelId: string;
  readonly inputLabelId: string;
  readonly readOnlyDescriptionId: string;
  readonly requiredDescriptionId: string;
  readonly searchId: string;
  readonly valueTextId: string;
}

export function useSelectorIds(
  callerId: string | undefined,
  overrides: Partial<SelectorIdSet> = {},
): SelectorIdSet {
  const base = useId();
  const match = /^v-(\d+)$/.exec(base);
  const root = match == null ? base.replace(/^v-/, '') : match[1];
  const make = (suffix: string) => `_R_${root}${suffix}_`;
  const ids: SelectorIdSet = {
    triggerId: callerId ?? make(''),
    listboxId: make('H1'),
    descriptionId: make('H2'),
    statusMessageId: make('H3'),
    fieldLabelId: make('H4'),
    inputLabelId: make('H5'),
    readOnlyDescriptionId: make('H6'),
    requiredDescriptionId: make('H7'),
    searchId: make('H8'),
    valueTextId: make('H9'),
  };
  return {...ids, ...overrides};
}

// =============================================================================
// typeaheadMatch —— 逐条移植官方 utils/typeaheadMatch.ts
// =============================================================================

const COMBINING_MARKS = /[\u0300-\u036f]/g;

/** The six stroked or barred Latin letters the fold removes, both cases. */
const STROKED: Readonly<Record<string, string>> = {
  đ: 'd',
  Đ: 'd',
  ł: 'l',
  Ł: 'l',
  ø: 'o',
  Ø: 'o',
  ħ: 'h',
  Ħ: 'h',
  ŧ: 't',
  Ŧ: 't',
  ƀ: 'b',
  Ƀ: 'b',
  ı: 'i',
};
const STROKED_CHARS = /[đĐłŁøØħĦŧŦƀɃı]/g;
const MARKED_CHARS = /[đĐłŁøØħĦŧŦƀɃıİ]/;

/** Fold text for type-to-select: no case, no combining marks, stroked letters base. */
export function foldForTypeahead(text: string): string {
  return text
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .replace(STROKED_CHARS, c => STROKED[c] ?? c)
    .normalize('NFC')
    .toLowerCase();
}

/** The type-to-select buffer after one more key. */
export function nextTypeaheadBuffer(
  buffer: string,
  key: string,
): string | null {
  if (buffer.length === 0 && key !== ' ' && foldForTypeahead(key).length === 0) {
    return null;
  }
  const isRepeatSameChar =
    buffer.length > 0 &&
    buffer.split('').every(c => foldForTypeahead(c) === foldForTypeahead(key));
  return isRepeatSameChar ? key : buffer + key;
}

function exactFold(text: string): string {
  return text.normalize('NFC').replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
}

function hasMark(typed: string): boolean {
  return MARKED_CHARS.test(typed) || /[\u0300-\u036f]/.test(typed.normalize('NFD'));
}

/** Whether `label` starts with `typed` under the fold. */
export function typeaheadPrefixMatch(
  label: string,
  typed: string,
  exact = false,
): boolean {
  const trimmed = label.trim();
  if (exact) {
    return exactFold(trimmed).startsWith(exactFold(typed));
  }
  const foldedTyped = foldForTypeahead(typed);
  if (foldedTyped.length === 0) {
    return false;
  }
  return foldForTypeahead(trimmed).startsWith(foldedTyped);
}

/** Find the next item whose label matches the typed letters. */
export function findTypeaheadMatch(
  order: readonly number[],
  getLabel: (index: number) => string | null | undefined,
  typed: string,
): number {
  const passes = hasMark(typed) ? [true, false] : [false];
  for (const exact of passes) {
    for (const index of order) {
      const label = getLabel(index);
      if (label != null && typeaheadPrefixMatch(label, typed, exact)) {
        return index;
      }
    }
  }
  return -1;
}

/** Modifier state a key event reports. */
interface ModifierKeyEvent {
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  getModifierState?(key: string): boolean;
}

/** Whether a key is a Control or Command shortcut, not a typed character. */
export function isShortcutChord(e: ModifierKeyEvent): boolean {
  if (e.metaKey) {
    return true;
  }
  return e.ctrlKey && e.getModifierState?.('AltGraph') !== true;
}

// =============================================================================
// useTypeahead —— 官方 hooks/useTypeahead.ts
// =============================================================================

export interface UseTypeaheadOptions {
  /** Returns the current, in-DOM-order list of item labels to match against. */
  getItemLabels: () => ReadonlyArray<string | null | undefined>;
  /** Called with the index of the matched item. */
  onMatch: (index: number) => void;
  /** The index to start searching from. */
  getCurrentIndex?: () => number;
  /** Milliseconds of inactivity after which the typed buffer resets. @default 750 */
  resetMs?: number;
  /** Whether an index should be skipped (e.g. disabled items). */
  isDisabled?: (index: number) => boolean;
}

export interface UseTypeaheadReturn {
  onKeyDown: (e: KeyboardEvent) => boolean;
  reset: () => void;
}

function isComposingKey(e: KeyboardEvent): boolean {
  if ((e as {isComposing?: boolean}).isComposing === true) return true;
  const native = (e as {nativeEvent?: {isComposing?: boolean}}).nativeEvent;
  return native?.isComposing === true;
}

function isPrintableCharacter(e: KeyboardEvent): boolean {
  return (
    e.key.length === 1 &&
    !isShortcutChord(e) &&
    !isComposingKey(e) &&
    e.key !== ' '
  );
}

export function useTypeahead(options: MaybeRefOrGetter<UseTypeaheadOptions>): UseTypeaheadReturn {
  let buffer = '';
  let timeout: ReturnType<typeof setTimeout> | undefined;

  const reset = (): void => {
    buffer = '';
    if (timeout != null) {
      clearTimeout(timeout);
      timeout = undefined;
    }
  };

  onScopeDispose(reset);

  const scheduleReset = (resetMs: number): void => {
    if (timeout != null) clearTimeout(timeout);
    timeout = setTimeout(() => {
      buffer = '';
      timeout = undefined;
    }, resetMs);
  };

  const onKeyDown = (e: KeyboardEvent): boolean => {
    const {getItemLabels, onMatch, getCurrentIndex, resetMs = 750, isDisabled} = toValue(options);
    const isSpaceMidType =
      e.key === ' ' && !isShortcutChord(e) && !isComposingKey(e) && buffer.length > 0;
    if (!isPrintableCharacter(e) && !isSpaceMidType) {
      return false;
    }
    const nextBuffer = nextTypeaheadBuffer(buffer, e.key);
    if (nextBuffer == null) {
      return false;
    }
    const labels = getItemLabels();
    if (labels.length === 0) {
      return false;
    }
    buffer = nextBuffer;
    scheduleReset(resetMs);
    const current = getCurrentIndex?.() ?? -1;
    const count = labels.length;
    const hasCurrent = current >= 0;
    const start = hasCurrent ? current : 0;
    const offset = hasCurrent && nextBuffer.length === 1 ? 1 : 0;
    const order: number[] = [];
    for (let i = 0; i < count; i++) {
      const index = (start + offset + i + count) % count;
      if (!isDisabled?.(index)) {
        order.push(index);
      }
    }
    const match = findTypeaheadMatch(order, i => labels[i], nextBuffer);
    if (match >= 0) {
      onMatch(match);
    }
    return true;
  };

  return {onKeyDown, reset};
}

// =============================================================================
// useCombobox —— trigger and editable-field keyboard / selection
// =============================================================================

interface ComboboxOption {
  value: string;
  disabled?: boolean;
}

interface ComboboxCallbacks {
  isDisabled?: MaybeRefOrGetter<boolean>;
  hasSearch?: MaybeRefOrGetter<boolean>;
  onOpen: () => unknown;
  onClose: () => void;
  onSelect?: (value: string) => void;
  onClear?: () => void;
  canClear?: () => boolean;
  onSearchSeed?: (char: string) => void;
  listboxId: MaybeRefOrGetter<string>;
}

/** Getter-based options used by the existing Vue Selector and CommandPalette. */
export interface UseComboboxOptions<T extends ComboboxOption> extends ComboboxCallbacks {
  getSelectableItems: () => readonly T[];
  getValue: () => string | null | undefined;
  getIsOpen: () => boolean;
}

/** The Astryx option shape, with Vue refs or getters for reactive values. */
export interface UseComboboxFieldOptions<T extends ComboboxOption> extends ComboboxCallbacks {
  selectableItems: MaybeRefOrGetter<readonly T[]>;
  value?: MaybeRefOrGetter<string | null | undefined>;
  isOpen: MaybeRefOrGetter<boolean>;
}

export interface ComboboxFieldHandlers {
  /** Runs after the hook when the field kept this key. */
  onKeyDown?(event: KeyboardEvent): void;
}

export interface ComboboxFieldProps {
  role: 'combobox';
  'aria-autocomplete': 'list';
  'aria-expanded': boolean;
  'aria-controls'?: string;
  'aria-activedescendant'?: string;
  onKeydown: (event: KeyboardEvent) => void;
}

export interface ComboboxListboxProps {
  id: string;
  role: 'listbox';
  ref: (element: unknown) => void;
  onMousedown: (event: MouseEvent) => void;
}

export interface ComboboxOptionProps {
  id: string;
  role: 'option';
  'aria-selected': boolean;
  'aria-disabled'?: true;
  onMousemove: () => void;
  onClick: () => void;
}

export interface UseComboboxResult<T extends ComboboxOption> {
  highlightedIndex: Ref<number>;
  setHighlightedIndex: (index: number) => void;
  getItemId: (index: number) => string;
  onTriggerClick: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onItemSelect(item: T): void;
  onItemMouseEnter(item: T, index: number, onHighlight?: () => void): void;
  getFieldProps: (props?: ComboboxFieldHandlers) => ComboboxFieldProps;
  getListboxProps: () => ComboboxListboxProps;
  getOptionProps: (index: number) => ComboboxOptionProps;
}

/** Index of the first/last enabled item (official utils/enabledEdgeIndex). */
function enabledEdgeIndex(
  items: ReadonlyArray<{disabled?: boolean}>,
  fromEnd: boolean,
): number {
  if (fromEnd) {
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i]?.disabled !== true) return i;
    }
    return -1;
  }
  return items.findIndex(item => item.disabled !== true);
}

export function useCombobox<T extends ComboboxOption = SelectorOptionData>(
  input: UseComboboxOptions<T> | UseComboboxFieldOptions<T>,
): UseComboboxResult<T> {
  const isDisabled = () => toValue(input.isDisabled) === true;
  const hasSearch = () => toValue(input.hasSearch) === true;
  const onOpen = () => input.onOpen();
  const {onClose, onSelect, onClear, canClear, onSearchSeed} = input;
  const getSelectableItems = () => 'getSelectableItems' in input
    ? input.getSelectableItems()
    : toValue(input.selectableItems);
  const getValue = () => 'getValue' in input ? input.getValue() : toValue(input.value);
  const getIsOpen = () => 'getIsOpen' in input ? input.getIsOpen() : toValue(input.isOpen);
  const getListboxId = () => toValue(input.listboxId);
  const highlightedIndex = ref(-1);
  const setHighlightedIndex = (index: number): void => {
    highlightedIndex.value = index;
  };

  const getItemId = (index: number): string => `${getListboxId()}-item-${index}`;

  const getEnabledIndices = (): number[] =>
    getSelectableItems()
      .map((item, i) => (!item.disabled ? i : -1))
      .filter(i => i >= 0);

  const findSelectedIndex = (): number =>
    getSelectableItems().findIndex(item => item.value === getValue());

  /** Opening never lands on a disabled option. */
  const findOpeningIndex = (fromEnd: boolean): number => {
    const items = getSelectableItems();
    const selectedIndex = findSelectedIndex();
    if (selectedIndex >= 0 && !items[selectedIndex]?.disabled) {
      return selectedIndex;
    }
    return enabledEdgeIndex(items, fromEnd);
  };

  const closeAndReset = (): void => {
    highlightedIndex.value = -1;
    onClose();
  };

  const selectItem = (item: T): void => {
    if (isDisabled() || item.disabled) {
      return;
    }
    onSelect?.(item.value);
    closeAndReset();
  };

  const onTriggerClick = (): void => {
    if (isDisabled()) {
      return;
    }
    if (getIsOpen()) {
      closeAndReset();
    } else {
      const didOpen = onOpen() !== false;
      if (didOpen && !hasSearch()) {
        highlightedIndex.value = findOpeningIndex(false);
      }
    }
  };

  const onItemMouseEnter = (item: T, index: number, onHighlight?: () => void): void => {
    if (!item.disabled) {
      highlightFromHover(index, onHighlight, () => {
        const current = getSelectableItems()[index];
        return current != null && current.value === item.value && !current.disabled;
      });
    }
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (isDisabled()) {
      return;
    }
    const items = getSelectableItems();
    const isOpen = getIsOpen();
    const enabledIndices = getEnabledIndices();
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!isOpen) {
          if (onOpen() !== false) {
            highlightedIndex.value = findOpeningIndex(false);
          }
        } else {
          const currentEnabledPos = enabledIndices.indexOf(highlightedIndex.value);
          const nextPos = Math.min(currentEnabledPos + 1, enabledIndices.length - 1);
          highlightedIndex.value =
            enabledIndices[nextPos] ?? highlightedIndex.value;
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (!isOpen) {
          if (onOpen() !== false) {
            highlightedIndex.value = findOpeningIndex(true);
          }
        } else {
          const currentEnabledPos = enabledIndices.indexOf(highlightedIndex.value);
          const prevPos = Math.max(currentEnabledPos - 1, 0);
          highlightedIndex.value =
            enabledIndices[prevPos] ?? highlightedIndex.value;
        }
        break;
      case ' ':
        if (hasSearch()) {
          break;
        }
      // falls through
      case 'Enter':
        e.preventDefault();
        if (isOpen && highlightedIndex.value >= 0) {
          const item = items[highlightedIndex.value];
          if (item && !item.disabled) {
            selectItem(item);
          }
        } else if (!isOpen) {
          const didOpen = onOpen() !== false;
          if (didOpen && !hasSearch()) {
            highlightedIndex.value = findOpeningIndex(false);
          }
        }
        break;
      case 'Escape':
        if (isOpen) {
          e.preventDefault();
          closeAndReset();
        }
        break;
      case 'Tab':
        if (isOpen) {
          closeAndReset();
        }
        break;
      case 'Home':
        e.preventDefault();
        if (isOpen && enabledIndices.length > 0) {
          highlightedIndex.value = enabledIndices[0] as number;
        }
        break;
      case 'End':
        e.preventDefault();
        if (isOpen && enabledIndices.length > 0) {
          highlightedIndex.value = enabledIndices[enabledIndices.length - 1] as number;
        }
        break;
      case 'PageUp':
        e.preventDefault();
        if (isOpen && enabledIndices.length > 0) {
          highlightedIndex.value = enabledIndices[0] as number;
        }
        break;
      case 'PageDown':
        e.preventDefault();
        if (isOpen && enabledIndices.length > 0) {
          highlightedIndex.value = enabledIndices[enabledIndices.length - 1] as number;
        }
        break;
      case 'Delete':
      case 'Backspace':
        if (!hasSearch() && !isOpen && onClear != null && (canClear?.() ?? true) && getValue() != null) {
          e.preventDefault();
          onClear();
        }
        break;
      default:
        if (
          hasSearch() &&
          onSearchSeed &&
          e.key.length === 1 &&
          !isShortcutChord(e)
        ) {
          if (isOpen || onOpen() !== false) {
            onSearchSeed(e.key);
          }
        }
        break;
    }
  };

  const {setListbox, highlightFromHover} = useHighlightedOptionScroll({
    getIsOpen,
    getOptionId: getItemId,
    getListKey: () => getSelectableItems().length,
    highlightedIndex,
    setHighlightedIndex,
  });

  function onFieldKeyDown(event: KeyboardEvent) {
    const {key, altKey, ctrlKey, metaKey, shiftKey} = event;
    if (
      isDisabled() || isImeKeyEvent(event)
      || (key !== 'Escape' && (altKey || ctrlKey || metaKey || shiftKey))
    ) return;

    const items = getSelectableItems();
    if (!getIsOpen()) {
      if (key === 'ArrowDown' && items.length > 0 && onOpen() !== false) {
        event.preventDefault();
        setHighlightedIndex(getEnabledIndices()[0] ?? -1);
      }
      return;
    }

    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const enabled = getEnabledIndices();
        if (enabled.length === 0) return;
        const position = enabled.indexOf(highlightedIndex.value);
        const next = key === 'ArrowDown'
          ? (position + 1) % enabled.length
          : position < 0 ? enabled.length - 1 : (position - 1 + enabled.length) % enabled.length;
        setHighlightedIndex(enabled[next]!);
        break;
      }
      case 'Enter': {
        const item = items[highlightedIndex.value];
        if (item && !item.disabled) {
          event.preventDefault();
          selectItem(item);
        }
        break;
      }
      case 'Escape':
        event.preventDefault();
        closeAndReset();
        break;
    }
  }

  function getFieldProps(handlers: ComboboxFieldHandlers = {}): ComboboxFieldProps {
    const count = getSelectableItems().length;
    const isListboxShown = getIsOpen() && count > 0;
    const active = highlightedIndex.value;
    return {
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': isListboxShown,
      'aria-controls': isListboxShown ? getListboxId() : undefined,
      'aria-activedescendant': isListboxShown && active >= 0 && active < count ? getItemId(active) : undefined,
      onKeydown(event) {
        onFieldKeyDown(event);
        if (!event.defaultPrevented) handlers.onKeyDown?.(event);
      },
    };
  }

  function getListboxProps(): ComboboxListboxProps {
    return {
      id: getListboxId(),
      role: 'listbox',
      ref: setListbox,
      onMousedown: event => event.preventDefault(),
    };
  }

  function getOptionProps(index: number): ComboboxOptionProps {
    const item = getSelectableItems()[index];
    return {
      id: getItemId(index),
      role: 'option',
      'aria-selected': highlightedIndex.value === index,
      ...(item?.disabled && {'aria-disabled': true as const}),
      onMousemove() {
        if (item && !item.disabled && highlightedIndex.value !== index) {
          onItemMouseEnter(item, index);
        }
      },
      onClick() {
        if (item) selectItem(item);
      },
    };
  }

  return {
    highlightedIndex,
    setHighlightedIndex,
    getItemId,
    onTriggerClick,
    onKeyDown,
    onItemSelect: selectItem,
    onItemMouseEnter,
    getFieldProps,
    getListboxProps,
    getOptionProps,
  };
}

/** 新查询/新列表时的 highlight 跟随（官方 followHighlight 的等价物）。 */
export function followHighlight(
  previous: ReadonlyArray<{value: string; disabled?: boolean}>,
  next: ReadonlyArray<{value: string; disabled?: boolean}>,
  index: number,
): number {
  const enabledIndexOf = (value: string | undefined) =>
    value == null
      ? -1
      : next.findIndex(item => item.value === value && item.disabled !== true);
  const stayed = enabledIndexOf(previous[index]?.value);
  if (stayed >= 0) {
    return stayed;
  }
  for (let after = index + 1; after < previous.length; after++) {
    const found = enabledIndexOf(previous[after]?.value);
    if (found >= 0) {
      return found;
    }
  }
  for (let before = Math.min(index, previous.length) - 1; before >= 0; before--) {
    const found = enabledIndexOf(previous[before]?.value);
    if (found >= 0) {
      return found;
    }
  }
  return -1;
}

/** 选项集合签名（官方 optionSignature）。 */
export function optionSignature(
  items: ReadonlyArray<{value: string; disabled?: boolean}>,
): string {
  return items
    .map(item => `${item.disabled === true ? '-' : '+'}${item.value}`)
    .join('\u0000');
}

/** 单选项大小写不敏子串匹配（官方 optionMatchesQuery）。 */
export function optionMatchesQuery(
  option: SelectorOptionData,
  query: string,
): boolean {
  if (!query) return true;
  return (option.label ?? option.value).toLowerCase().includes(query.toLowerCase());
}

/** 选项列表子串过滤（官方 filterOptionsByQuery）。 */
export function filterOptionsByQuery(
  items: readonly SelectorOptionData[],
  query: string,
): SelectorOptionData[] {
  if (!query) return items as SelectorOptionData[];
  return items.filter(item => optionMatchesQuery(item, query));
}

