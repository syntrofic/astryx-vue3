// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, ref, toValue, watch, type ComputedRef, type MaybeRefOrGetter, type Ref} from 'vue';
import {isRtlElement} from '../../composables/isRtlElement';
import {isImeKeyEvent} from '../../composables/platform';
import {useHighlightedOptionScroll} from '../../composables/useHighlightedOptionScroll';
import {useTypeahead} from '../Selector/hooks';
import type {MultiSelectorOptionData} from './MultiSelector.types';

export type MultiComboboxCell = 'option' | 'action';

export interface UseMultiComboboxOptions {
  selectableItems: MaybeRefOrGetter<readonly MultiSelectorOptionData[]>;
  isDisabled?: MaybeRefOrGetter<boolean>;
  isOpen: MaybeRefOrGetter<boolean>;
  hasSearch?: MaybeRefOrGetter<boolean>;
  onOpen: () => unknown;
  onClose: () => void;
  onToggle: (itemValue: string) => void;
  onClear?: () => void;
  hasValue?: MaybeRefOrGetter<boolean>;
  listboxId: string;
  isGrid?: MaybeRefOrGetter<boolean>;
  rowHasAction?: (index: number) => boolean;
  onActivateAction?: (index: number) => void;
}

/**
 * 官方 UseMultiComboboxResult 的 Vue 形态：静态值以 Ref/ComputedRef 承载，
 * 成员与官方一致。
 */
export interface UseMultiComboboxResult {
  highlightedIndex: Ref<number>;
  setHighlightedIndex: (index: number) => void;
  /** `'action'` only in a grid, while the highlight is on the action cell. */
  highlightedCell: Ref<MultiComboboxCell>;
  getItemId: (index: number) => string;
  /** Id of the action cell of the row at `index` (the active descendant there). */
  getActionCellId: (index: number) => string;
  /** The element `aria-activedescendant` names, or undefined. */
  activeDescendantId: ComputedRef<string | undefined>;
  onTriggerClick: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onItemMouseEnter: (
    item: MultiSelectorOptionData,
    index: number,
    cell?: MultiComboboxCell,
  ) => void;
}

export function useMultiCombobox(options: UseMultiComboboxOptions): UseMultiComboboxResult {
  const highlightedIndex = ref(-1);
  const highlightedCell = ref<MultiComboboxCell>('option');
  const isOpen = () => toValue(options.isOpen);
  const items = () => toValue(options.selectableItems);
  const getItemId = (index: number) => `${options.listboxId}-item-${index}`;
  const getActionCellId = (index: number) => `${getItemId(index)}-action`;
  const activeDescendantId = computed(() =>
    isOpen() && highlightedIndex.value >= 0
      ? toValue(options.isGrid) && highlightedCell.value === 'action'
        ? getActionCellId(highlightedIndex.value)
        : getItemId(highlightedIndex.value)
      : undefined,
  );

  function setHighlightedIndex(index: number): void {
    highlightedIndex.value = index;
    highlightedCell.value = 'option';
  }

  const {highlightFromHover} = useHighlightedOptionScroll({
    getIsOpen: isOpen,
    getOptionId: getItemId,
    highlightedIndex,
    setHighlightedIndex,
    allowDocumentFallback: true,
  });

  const typeahead = useTypeahead({
    getItemLabels: () => items().map(item => item.label),
    isDisabled: index => items()[index]?.disabled === true,
    getCurrentIndex: () => isOpen() ? highlightedIndex.value : -1,
    onMatch: index => {
      if (isOpen() || options.onOpen() !== false) setHighlightedIndex(index);
    },
  });

  function closeAndReset(): void {
    typeahead.reset();
    setHighlightedIndex(-1);
    options.onClose();
  }

  watch(() => isOpen(), open => {
    if (!open) {
      typeahead.reset();
      setHighlightedIndex(-1);
    }
  });

  const enabled = (): number[] => items().flatMap((item, index) => item.disabled ? [] : [index]);

  function openAtEdge(fromEnd: boolean): void {
    if (options.onOpen() !== false) {
      const indexes = enabled();
      setHighlightedIndex((fromEnd ? indexes.at(-1) : indexes[0]) ?? -1);
    }
  }

  function onTriggerClick(): void {
    if (toValue(options.isDisabled)) return;
    if (isOpen()) closeAndReset();
    else if (toValue(options.hasSearch)) options.onOpen();
    else openAtEdge(false);
  }

  function onItemMouseEnter(item: MultiSelectorOptionData, index: number, cell: MultiComboboxCell = 'option'): void {
    if (cell === 'option' && item.disabled) return;
    highlightFromHover(index, () => {
      highlightedCell.value = cell;
    }, () => {
      const current = items()[index];
      return current?.value === item.value && (cell === 'action' ? current.action != null : !current.disabled);
    });
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (toValue(options.isDisabled) || isImeKeyEvent(event)) return;
    const hasSearch = toValue(options.hasSearch);
    const current = highlightedIndex.value;
    if (!hasSearch && event.key !== ' ' && typeahead.onKeyDown(event)) {
      event.preventDefault();
      return;
    }
    if (toValue(options.isGrid) && isOpen() && current >= 0) {
      const rtl = isRtlElement(event.currentTarget as HTMLElement | null);
      const inlineEnd = rtl ? 'ArrowLeft' : 'ArrowRight';
      const inlineStart = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (event.key === inlineEnd || event.key === inlineStart) {
        const target = event.key === inlineEnd ? 'action' : 'option';
        if (target !== highlightedCell.value &&
            (target === 'option' || options.rowHasAction?.(current))) {
          event.preventDefault();
          highlightedCell.value = target;
        }
        return;
      }
    }

    const indexes = enabled();
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const back = event.key === 'ArrowUp';
        if (!isOpen()) {
          openAtEdge(back);
        } else {
          const position = indexes.indexOf(current);
          const next = back ? Math.max(position - 1, 0) : Math.min(position + 1, indexes.length - 1);
          setHighlightedIndex(indexes[next] ?? current);
        }
        break;
      }
      case 'Enter':
      case ' ': {
        if (event.key === ' ' && hasSearch) break;
        event.preventDefault();
        if (!isOpen()) {
          if (hasSearch) options.onOpen();
          else openAtEdge(false);
        } else if (current >= 0) {
          if (highlightedCell.value === 'action' && toValue(options.isGrid)) options.onActivateAction?.(current);
          else {
            const item = items()[current];
            if (item && !item.disabled) options.onToggle(item.value);
          }
        }
        break;
      }
      case 'Tab':
        if (isOpen()) closeAndReset();
        break;
      case 'Escape':
        if (isOpen()) {
          event.preventDefault();
          closeAndReset();
        }
        break;
      case 'Home':
      case 'PageUp':
      case 'End':
      case 'PageDown': {
        event.preventDefault();
        const edge = event.key === 'Home' || event.key === 'PageUp' ? indexes[0] : indexes.at(-1);
        if (isOpen() && edge !== undefined) setHighlightedIndex(edge);
        break;
      }
      case 'Delete':
      case 'Backspace':
        if (!hasSearch && !isOpen() && toValue(options.hasValue) && options.onClear) {
          event.preventDefault();
          options.onClear();
        }
        break;
    }
  }

  return {
    highlightedIndex,
    highlightedCell,
    setHighlightedIndex,
    getItemId,
    getActionCellId,
    activeDescendantId,
    onTriggerClick,
    onKeyDown,
    onItemMouseEnter,
  };
}
