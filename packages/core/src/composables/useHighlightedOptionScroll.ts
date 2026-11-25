// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onScopeDispose, shallowRef, watch, type Ref} from 'vue';
import {isDocument, isHTMLElement, isShadowRoot} from './nodeType';

interface HighlightedOptionScrollOptions {
  getIsOpen: () => boolean;
  getOptionId: (index: number) => string | undefined;
  getListKey?: () => number;
  highlightedIndex: Readonly<Ref<number>>;
  setHighlightedIndex: (index: number) => void;
  listboxRef?: Readonly<Ref<HTMLElement | null>>;
  allowDocumentFallback?: boolean;
}

interface HoverRequest {
  index: number;
  onHighlight?: () => void;
  isCurrent?: () => boolean;
}

/** Keep keyboard navigation visible without scrolling a hovered row. */
export function useHighlightedOptionScroll({
  getIsOpen,
  getOptionId,
  getListKey = () => 0,
  highlightedIndex,
  setHighlightedIndex,
  listboxRef,
  allowDocumentFallback = false,
}: HighlightedOptionScrollOptions) {
  const localListbox = shallowRef<HTMLElement | null>(null);
  let shownIndex = highlightedIndex.value;
  let hoveredIndex: number | null = null;
  let waitingHover: HoverRequest | null = null;
  let removeHoldListeners: (() => void) | undefined;
  let heldDocument: Document | undefined;
  let lastPointer: {x: number; y: number} | undefined;

  function endHold() {
    removeHoldListeners?.();
    removeHoldListeners = undefined;
    heldDocument = undefined;
  }

  function applyHover({index, onHighlight, isCurrent}: HoverRequest) {
    if (isCurrent?.() === false) return;
    hoveredIndex = index;
    setHighlightedIndex(index);
    onHighlight?.();
  }

  function releaseHold() {
    endHold();
    const waiting = waitingHover;
    waitingHover = null;
    if (waiting !== null) applyHover(waiting);
  }

  function startHold(document: Document) {
    waitingHover = null;
    if (heldDocument === document) return;
    endHold();
    heldDocument = document;
    function handleMove(event: PointerEvent) {
      const last = lastPointer;
      lastPointer = {x: event.screenX, y: event.screenY};
      if (!last || last.x !== event.screenX || last.y !== event.screenY)
        releaseHold();
    }
    const options = {capture: true, passive: true} as const;
    document.addEventListener('pointermove', handleMove, options);
    document.addEventListener('pointerdown', releaseHold, options);
    removeHoldListeners = () => {
      document.removeEventListener('pointermove', handleMove, options);
      document.removeEventListener('pointerdown', releaseHold, options);
    };
  }

  watch(
    [listboxRef ?? localListbox, getIsOpen, highlightedIndex, getListKey, () => getOptionId(highlightedIndex.value)] as const,
    ([container, isOpen, index, _listKey, id]) => {
      const moved = shownIndex !== index;
      shownIndex = index;
      const fromHover = moved && hoveredIndex === index;
      hoveredIndex = null;
      if (fromHover) return;
      const root = container?.getRootNode() ?? (allowDocumentFallback && typeof document !== 'undefined' ? document : null);
      const option = isOpen && index >= 0 && id && (isDocument(root) || isShadowRoot(root))
        ? root.getElementById(id)
        : null;
      if (!option || (container && !container.contains(option))) {
        waitingHover = null;
        endHold();
        return;
      }
      startHold(option.ownerDocument);
      option.scrollIntoView?.({block: 'nearest'});
    },
    {flush: 'post'},
  );

  onScopeDispose(endHold, true);

  return {
    setListbox(element: unknown) {
      localListbox.value = isHTMLElement(element) ? element : null;
    },
    highlightFromHover(index: number, onHighlight?: () => void, isCurrent?: () => boolean) {
      const hover = {index, onHighlight, isCurrent};
      if (removeHoldListeners) waitingHover = hover;
      else applyHover(hover);
    },
  };
}
