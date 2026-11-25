// Copyright (c) Meta Platforms, Inc. and affiliates.

'use client';

/**
 * @file interactionModality.ts
 * @input Global pointerdown/keydown events
 * @output useInteractionModalityTracking, useInteractionModalityTrackingFor,
 *   and getInteractionModality, which reads how the user last interacted in a
 *   document, and isTextEntrySincePointer, which reads whether every key
 *   since the last pointer press typed into a text-entry field
 * @position Internal document-wide singleton; used where `:focus-visible`
 *   alone is too broad
 */

// `:focus-visible` stays the condition that draws a focus ring. But it also
// matches a text field that a pointer focused, so a clicked field shows where
// typing goes. A ring for keyboard focus only needs to know which device
// moved focus. Use this as a gate beside `:focus-visible`, never in its
// place.
//
// The store lives on `document`, so duplicate Astryx bundles share one state
// and one listener pair. The page's listeners stay for the document lifetime,
// so input between consumers is not lost. A second document (a same-origin
// iframe, a Document Picture-in-Picture window) gets its own store while a
// consumer there is mounted. Importing this module has no DOM side effects,
// and server rendering keeps the keyboard-safe default.

import {onBeforeUnmount, onMounted, shallowRef, toValue, watchPostEffect, type MaybeRefOrGetter} from 'vue';
import {isTextEntryControl} from '../composables/keyboardHeight';
import {isElement} from '../composables/nodeType';

export type InteractionModality = 'keyboard' | 'pointer';

type InteractionModalityStore = {
  modality: InteractionModality;
  /**
   * Whether every key since the last pointer press typed into a text-entry
   * field. Undefined in a store that an older bundle made.
   */
  isTextEntrySincePointer?: boolean;
  isListening: boolean;
  /** Mounted consumers holding a second document's listeners. */
  consumers?: number;
  onPointerDown: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

const interactionModalityStoreKey = Symbol.for(
  '@astryxdesign/core/interaction-modality/v1',
);

function getStore(targetDocument: Document): InteractionModalityStore {
  const singletonDocument = targetDocument as Document & {
    [interactionModalityStoreKey]?: InteractionModalityStore;
  };
  const existingStore = singletonDocument[interactionModalityStoreKey];
  if (existingStore != null) {
    return existingStore;
  }

  // Default to keyboard: with no interaction yet, focus arrived
  // programmatically or from the browser restoring it, and showing a ring is
  // the safe error.
  const store: InteractionModalityStore = {
    modality: 'keyboard',
    isTextEntrySincePointer: false,
    isListening: false,
    onPointerDown: () => {
      store.modality = 'pointer';
      store.isTextEntrySincePointer = true;
    },
    onKeyDown: event => {
      // Modifier-only presses are not navigation — holding Shift before a
      // click must not turn that click into "keyboard".
      if (event.metaKey || event.altKey || event.ctrlKey) {
        return;
      }
      store.modality = 'keyboard';
      if (!isTextEntryKey(event)) {
        store.isTextEntrySincePointer = false;
      }
    },
  };
  Object.defineProperty(singletonDocument, interactionModalityStoreKey, {
    value: store,
  });
  return store;
}

/**
 * An on-screen keyboard sends `Unidentified` or `Process` for many keys, and
 * `Enter` is its Go key. `Shift`, `CapsLock` and `Dead` only shape the next
 * character. Other named keys move focus or the caret, so they are keyboard
 * navigation.
 */
const TEXT_ENTRY_NAMED_KEYS = new Set([
  'Backspace',
  'CapsLock',
  'Dead',
  'Delete',
  'Enter',
  'Process',
  'Shift',
  'Unidentified',
]);

function isTextEntryKey(event: KeyboardEvent): boolean {
  const target =
    typeof event.composedPath === 'function'
      ? event.composedPath()[0]
      : event.target;
  if (!isTextEntryControl(isElement(target) ? target : null)) {
    return false;
  }
  const key = typeof event.key === 'string' ? event.key : '';
  return (
    event.isComposing === true ||
    [...key].length === 1 ||
    TEXT_ENTRY_NAMED_KEYS.has(key)
  );
}

/**
 * Start or stop hearing a document's input. The one place that listens, so a
 * change in how input is heard touches nothing else.
 */
function setListening(
  targetDocument: Document,
  store: InteractionModalityStore,
  isListening: boolean,
): void {
  if (store.isListening === isListening) {
    return;
  }
  store.isListening = isListening;
  if (isListening) {
    targetDocument.addEventListener('pointerdown', store.onPointerDown, {
      capture: true,
      passive: true,
    });
    targetDocument.addEventListener('keydown', store.onKeyDown, {
      capture: true,
      passive: true,
    });
  } else {
    targetDocument.removeEventListener('pointerdown', store.onPointerDown, {
      capture: true,
    });
    targetDocument.removeEventListener('keydown', store.onKeyDown, {
      capture: true,
    });
  }
}

function trackInteractionModality(): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  setListening(document, getStore(document), true);

  // The document owns these listeners once activated. Removing them when the
  // last consumer unmounts would miss input before the next consumer mounts.
  return () => {};
}

/**
 * Track a second document while a consumer there is mounted: a component an
 * app renders into a same-origin iframe or a Document Picture-in-Picture
 * window gets input there that never reaches the page's listeners. The first
 * consumer installs the document's listener pair and the last one's cleanup
 * removes it. The page's own document keeps its document-lifetime listeners.
 */
export function trackInteractionModalityIn(targetDocument: Document): () => void {
  if (typeof document !== 'undefined' && targetDocument === document) {
    return trackInteractionModality();
  }
  const store = getStore(targetDocument);
  store.consumers = (store.consumers ?? 0) + 1;
  setListening(targetDocument, store, true);
  let isReleased = false;
  return () => {
    if (isReleased) {
      return;
    }
    isReleased = true;
    store.consumers = (store.consumers ?? 1) - 1;
    if (store.consumers === 0) {
      setListening(targetDocument, store, false);
    }
  };
}

/**
 * How the user last interacted with the page, or in `target`'s own document
 * (a document, or any node in one: an element in a same-origin iframe or a
 * Document Picture-in-Picture window answers for that document).
 */
export function getInteractionModality(
  target?: Document | Node | null,
): InteractionModality {
  const targetDocument =
    target == null
      ? null
      : target.nodeType === 9
        ? (target as Document)
        : target.ownerDocument;
  if (targetDocument != null) {
    return getStore(targetDocument).modality;
  }
  return typeof document === 'undefined'
    ? 'keyboard'
    : getStore(document).modality;
}

/**
 * Whether a pointer pressed last in `target`'s document, or the page's, and
 * every key since then typed into a text-entry field. Typing is text entry,
 * not keyboard navigation: an on-screen keyboard sends a key press for each
 * character. The modality still turns to `keyboard` for those keys.
 */
export function isTextEntrySincePointer(
  target?: Document | Node | null,
): boolean {
  const targetDocument =
    target == null
      ? typeof document === 'undefined'
        ? null
        : document
      : target.nodeType === 9
        ? (target as Document)
        : target.ownerDocument;
  if (targetDocument == null) {
    return false;
  }
  const store = getStore(targetDocument);
  return store.isTextEntrySincePointer ?? store.modality === 'pointer';
}

/** Test-only: restore the initial state between cases. */
export function __resetInteractionModalityForTest(): void {
  if (typeof document !== 'undefined') {
    const store = getStore(document);
    store.modality = 'keyboard';
    store.isTextEntrySincePointer = false;
  }
}

/** Test-only: activate the tracker without rendering a hook. */
export const __startInteractionModalityTrackingForTest =
  trackInteractionModality;

/** Test-only: track a second document without rendering a hook. */
export const __trackInteractionModalityInForTest = trackInteractionModalityIn;

/** Track input in the document of a node that the consumer already owns. */
export function useInteractionModalityTrackingFor(
  element: MaybeRefOrGetter<Element | null>,
  enabled: MaybeRefOrGetter<boolean> = true,
): () => InteractionModality {
  const mounted = shallowRef(false);
  onMounted(() => { mounted.value = true; });
  watchPostEffect(onCleanup => {
    if (!mounted.value || !toValue(enabled)) return;
    const owner = toValue(element)?.ownerDocument;
    const page = typeof document === 'undefined' ? undefined : document;
    if (page) trackInteractionModalityIn(page);
    if (owner && owner !== page) onCleanup(trackInteractionModalityIn(owner));
  });
  return () => getInteractionModality(toValue(element));
}


export function useInteractionModalityTracking(): {
  ref: (node: Element | null) => () => void;
  readModality: () => InteractionModality;
} {
  let element: Element | null = null;
  let releaseLocal: (() => void) | undefined;
  let releaseGlobal: (() => void) | undefined;

  function ref(node: Element | null): () => void {
    releaseLocal?.();
    releaseLocal = undefined;
    element = node;
    if (node && (typeof document === 'undefined' || node.ownerDocument !== document)) {
      releaseLocal = trackInteractionModalityIn(node.ownerDocument);
    }
    const release = releaseLocal;
    return () => {
      release?.();
      if (element === node) element = null;
      if (releaseLocal === release) releaseLocal = undefined;
    };
  }

  onMounted(() => { releaseGlobal = trackInteractionModality(); });
  onBeforeUnmount(() => {
    releaseLocal?.();
    releaseGlobal?.();
    element = null;
  });
  return {ref, readModality: () => getInteractionModality(element)};
}
