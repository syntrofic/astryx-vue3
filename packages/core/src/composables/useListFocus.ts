// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from @astryxdesign/core@0.7.17 hooks/useListFocus.ts.

import {getCurrentInstance, onUpdated, shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref} from 'vue';
import {focusForLastInput} from '../utils/focusReturn';
import {useInteractionModalityTrackingFor} from '../utils/interactionModality';
import {isRtlElement} from './isRtlElement';
import {activeElementFor, isElement, isHTMLElement} from './nodeType';

export type ListFocusOrientation = 'horizontal' | 'vertical' | 'both';

export interface UseListFocusOptions {
  itemSelector?: string;
  boundarySelector?: string;
  wrap?: boolean;
  onEscape?: () => void;
  orientation?: ListFocusOrientation;
  hasHomeEnd?: boolean;
  hasPaging?: boolean;
  hasRovingTabIndex?: boolean;
  hasCaretGuard?: boolean;
}

export interface InternalListFocusOptions extends UseListFocusOptions {
  tabStopOrder?: (list: HTMLElement) => ReadonlyArray<HTMLElement>;
  focusFollowsLastInput?: boolean;
  reachesDisabledItems?: boolean;
}

export interface UseListFocusReturn<T extends HTMLElement = HTMLElement> {
  listRef: Ref<T | null>;
  handleKeyDown: (event: KeyboardEvent) => void;
  handleFocus: (event: FocusEvent) => void;
  focusItem: (index: number) => void;
  focusFirst: () => boolean;
  focusLast: () => boolean;
  ownsEvent: (event: KeyboardEvent) => boolean;
  getItems: () => HTMLElement[];
}

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'url', 'tel', 'email', 'password', 'number']);

function isDisabled(item: HTMLElement): boolean {
  return item.matches(':disabled, [disabled], [aria-disabled="true"]');
}

function findItems(list: HTMLElement, selector: string, boundary?: string): HTMLElement[] {
  return Array.from(list.querySelectorAll<HTMLElement>(selector)).filter(item => {
    const hidden = item.closest('[hidden], [inert]');
    return (hidden == null || hidden === list || !list.contains(hidden)) &&
      (boundary == null || item.closest(boundary) === list);
  });
}

function shouldDeferToCaret(target: EventTarget | null, key: string): boolean {
  if (!isHTMLElement(target)) return false;
  const editor = target.isContentEditable ? target : target.closest('[contenteditable]');
  if (editor && editor.getAttribute('contenteditable') !== 'false') {
    const selection = target.ownerDocument.getSelection();
    return Boolean(selection && !selection.isCollapsed) || (editor.textContent ?? '').length > 0;
  }
  const input = target as HTMLInputElement | HTMLTextAreaElement;
  if (input.tagName !== 'TEXTAREA' && (input.tagName !== 'INPUT' || !TEXT_INPUT_TYPES.has(input.type))) {
    return false;
  }
  const {selectionStart, selectionEnd, value} = input;
  if (selectionStart == null || selectionStart !== selectionEnd) return true;
  if (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'Home') return selectionStart > 0;
  if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'End') return selectionStart < value.length;
  return false;
}

function stampTabStop(items: readonly HTMLElement[], stop: HTMLElement | undefined): void {
  for (const item of items) {
    const index = item === stop ? '0' : '-1';
    if (item.getAttribute('tabindex') !== index) item.setAttribute('tabindex', index);
  }
}

function preferredStop(items: readonly HTMLElement[]): HTMLElement | undefined {
  return items.find(item => item.getAttribute('tabindex') === '0') ?? items[0];
}

export function oneTabStopAmong(
  itemSelector: string,
  boundarySelector: string,
): (list: HTMLElement) => HTMLElement[] {
  return list => {
    const items = findItems(list, itemSelector, boundarySelector);
    const enabled = items.filter(item => !isDisabled(item));
    const stop = preferredStop(enabled.length > 0 ? enabled : items);
    return stop ? [stop, ...items.filter(item => item !== stop)] : items;
  };
}

export function useInternalListFocus<T extends HTMLElement = HTMLElement>(
  input: MaybeRefOrGetter<InternalListFocusOptions> = {},
): UseListFocusReturn<T> {
  const listRef = shallowRef<T | null>(null) as Ref<T | null>;
  const options = () => toValue(input);
  const hasRovingTabIndex = () => options().hasRovingTabIndex ?? false;
  const focusFollowsLastInput = () => options().focusFollowsLastInput ?? false;

  function getItems(): HTMLElement[] {
    const {itemSelector = '[role="menuitem"]', boundarySelector} = options();
    return listRef.value ? findItems(listRef.value, itemSelector, boundarySelector) : [];
  }

  function ownsEvent(event: KeyboardEvent | FocusEvent): boolean {
    const list = listRef.value;
    const {boundarySelector} = options();
    return !boundarySelector || !list || !isElement(event.target) || event.target.closest(boundarySelector) === list;
  }

  function repairTabStop(): void {
    const list = listRef.value;
    if (!list || !hasRovingTabIndex()) return;
    const {tabStopOrder} = options();
    if (tabStopOrder) {
      const order = tabStopOrder(list);
      stampTabStop(order, order[0]);
      return;
    }
    const items = getItems();
    const stop = preferredStop(items.filter(item => !isDisabled(item)));
    if (stop) stampTabStop(items, stop);
  }

  function focusIndex(items: HTMLElement[], index: number): void {
    const item = items[index];
    if (!item) return;
    if (hasRovingTabIndex()) {
      const list = listRef.value;
      const {tabStopOrder} = options();
      stampTabStop(list && tabStopOrder ? [...items, ...tabStopOrder(list)] : items, item);
    }
    if (focusFollowsLastInput()) focusForLastInput(item);
    else item.focus();
  }

  function focusItem(index: number): void {
    const items = getItems();
    focusIndex(items, Math.max(0, Math.min(index, items.length - 1)));
  }

  function findNext(items: readonly HTMLElement[], start: number, step: 1 | -1, canWrap: boolean, allowDisabled: boolean): number {
    let index = start;
    for (let count = 0; count < items.length; count += 1, index += step) {
      if (index < 0 || index >= items.length) {
        if (!canWrap) return -1;
        index = (index + items.length) % items.length;
      }
      const item = items[index];
      if (item && (allowDisabled || !isDisabled(item))) return index;
    }
    return -1;
  }

  function focusEdge(step: 1 | -1): boolean {
    const items = getItems();
    const target = findNext(items, step === 1 ? 0 : items.length - 1, step, false, false);
    focusIndex(items, target);
    return target !== -1;
  }

  function focusPage(list: HTMLElement, items: HTMLElement[], from: number, direction: 1 | -1): void {
    const {reachesDisabledItems} = options();
    const available = items.flatMap((item, index) => reachesDisabledItems || !isDisabled(item) ? [index] : []);
    if (available.length === 0) return;
    if (from === -1 && direction === -1) {
      focusEdge(1);
      return;
    }
    const visible = (hasHeight = false): number[] => {
      const bounds = list.getBoundingClientRect();
      return available.filter(index => {
        const box = items[index]?.getBoundingClientRect();
        return box != null && (!hasHeight || box.height > 0) && box.top >= bounds.top - 1 && box.bottom <= bounds.bottom + 1;
      });
    };
    const edge = () => (direction === 1 ? visible().at(-1) : visible()[0]) ?? -1;
    const isAhead = (index: number) => index !== -1 && (from === -1 || direction * (index - from) > 0);
    let target = edge();
    if (!isAhead(target)) {
      list.scrollTop += direction * list.clientHeight;
      target = edge();
      if (!isAhead(target)) {
        const position = available.indexOf(from);
        const origin = position === -1 && direction === -1 ? available.length : position;
        const destination = origin + direction * Math.max(1, visible(true).length);
        target = available[Math.max(0, Math.min(available.length - 1, destination))] ?? -1;
      }
    }
    if (target !== from) focusIndex(items, target);
  }

  function handleKeyDown(event: KeyboardEvent): void {
    const list = listRef.value;
    if (!list || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || !ownsEvent(event)) return;
    const {key} = event;
    const {onEscape, orientation = 'vertical', hasHomeEnd = true, hasPaging = false,
      hasCaretGuard = false, tabStopOrder, wrap = true, reachesDisabledItems = false} = options();
    if (key === 'Escape') {
      if (onEscape) {
        event.preventDefault();
        onEscape();
      }
      return;
    }
    const isHorizontalArrow = orientation !== 'vertical' && (key === 'ArrowLeft' || key === 'ArrowRight');
    const isVerticalArrow = orientation !== 'horizontal' && (key === 'ArrowUp' || key === 'ArrowDown');
    const isEdge = hasHomeEnd && (key === 'Home' || key === 'End');
    const isPage = hasPaging && (key === 'PageUp' || key === 'PageDown');
    if (!isHorizontalArrow && !isVerticalArrow && !isEdge && !isPage) return;

    const active = activeElementFor(list);
    if (hasCaretGuard && (shouldDeferToCaret(event.target, key) || shouldDeferToCaret(active, key))) return;
    const items = getItems();
    const from = items.findIndex(item => item === active || item.contains(active));
    const forward = isHorizontalArrow ? (key === 'ArrowRight') !== isRtlElement(list)
      : key === 'ArrowDown' || key === 'Home' || key === 'PageDown';
    const step = forward ? 1 : -1;
    if (isPage) {
      focusPage(list, items, from, step);
    } else {
      let start = isEdge || from === -1 ? (forward ? 0 : items.length - 1) : from + step;
      if (!isEdge && from === -1 && tabStopOrder && active && list.contains(active)) {
        const after = items.findIndex(item => (active.compareDocumentPosition(item) & active.DOCUMENT_POSITION_FOLLOWING) !== 0);
        const next = after === -1 ? items.length : after;
        start = forward ? next : next - 1;
      }
      focusIndex(items, findNext(items, start, step, !isEdge && wrap, reachesDisabledItems));
    }
    event.preventDefault();
  }

  function handleFocus(event: FocusEvent): void {
    if (!hasRovingTabIndex() || !ownsEvent(event)) return;
    repairTabStop();
  }

  // Owner policies can change on commit without changing any observed DOM attribute.
  if (getCurrentInstance()) onUpdated(repairTabStop);
  watch([
    listRef, hasRovingTabIndex, () => options().itemSelector,
    () => options().boundarySelector, () => options().tabStopOrder,
  ], (values, _previous, onCleanup) => {
    const list = values[0] as T | null;
    const roving = values[1] as boolean;
    if (!list || !roving) return;
    repairTabStop();
    const Observer = list.ownerDocument.defaultView?.MutationObserver;
    if (!Observer) return;
    const observer = new Observer(repairTabStop);
    observer.observe(list, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-disabled', 'disabled', 'hidden', 'inert', 'tabindex'],
    });
    onCleanup(() => observer.disconnect());
  }, {flush: 'post'});
  if (getCurrentInstance()) useInteractionModalityTrackingFor(listRef, focusFollowsLastInput);

  return {listRef, handleKeyDown, handleFocus, focusItem, focusFirst: () => focusEdge(1),
    focusLast: () => focusEdge(-1), ownsEvent, getItems};
}

export function useListFocus<T extends HTMLElement = HTMLElement>(
  options: MaybeRefOrGetter<UseListFocusOptions> = {},
): UseListFocusReturn<T> {
  return useInternalListFocus<T>(options);
}
