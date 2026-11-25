// Copyright (c) Meta Platforms, Inc. and affiliates.

import {getCurrentInstance, onBeforeUnmount, onMounted, onUpdated, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {observeMutations} from './sharedMutationObserver';
import {useAnnounceAt, type AnnounceFn, type AnnouncePoliteness} from './useAnnounce';

const LIVE_CONTAINER = '[role="log"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]';
const HIDDEN = '[aria-hidden="true"], [hidden]';
const BLOCKS = 'p, div, li, br, h1, h2, h3, h4, h5, h6';

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function isExcluded(element: Element, exclude?: string): boolean {
  return element.matches(HIDDEN) || (exclude != null && element.matches(exclude));
}

export function readRenderedText(element: Element, exclude?: string): string {
  const view = element.ownerDocument.defaultView;
  const displayOf = (part: Element) => view?.getComputedStyle(part).display ?? '';
  const parts: string[] = [];

  function walk(node: Node, parentDisplay: string): void {
    if (node.nodeType === 3) {
      parts.push(node.textContent ?? '');
      return;
    }
    if (node.nodeType !== 1) return;
    const part = node as Element;
    if (isExcluded(part, exclude)) return;
    const display = displayOf(part);
    if (display === 'none') return;
    const isBlock = part.matches(BLOCKS) ||
      (display !== '' && display !== 'contents' && !display.startsWith('inline')) ||
      /\b(flex|grid)\b/.test(parentDisplay);
    if (isBlock) parts.push(' ');
    part.childNodes.forEach(child => walk(child, display));
    if (isBlock) parts.push(' ');
  }

  const display = displayOf(element);
  element.childNodes.forEach(child => walk(child, display));
  return normalize(parts.join(''));
}

function readBlocks(element: HTMLElement, exclude?: string): string {
  return Array.from(element.childNodes, child => {
    if (child.nodeType === 3) return normalize(child.textContent ?? '');
    if (child.nodeType === 1 && !isExcluded(child as Element, exclude)) {
      const part = child as Element;
      if (part.ownerDocument.defaultView?.getComputedStyle(part).display !== 'none') return readRenderedText(part, exclude);
    }
    return '';
  }).filter(Boolean).join(' ');
}

interface AnnounceRenderedTextOptions {
  skipFirstRender?: boolean;
  politeness?: AnnouncePoliteness;
  fallbackText?: string;
  announce?: AnnounceFn;
  exclude?: string;
  /** Preserve updates made by a nested result renderer independently of its owner. */
  observeChanges?: boolean;
}

/** Announce visible DOM text once per occasion, through the owner's live region if supplied. */
export function useAnnounceRenderedText(
  target: MaybeRefOrGetter<HTMLElement | null>,
  isShown: MaybeRefOrGetter<boolean>,
  occasion: MaybeRefOrGetter<string>,
  options: MaybeRefOrGetter<AnnounceRenderedTextOptions> = {},
): void {
  const ownAnnounce = useAnnounceAt(() => toValue(target));
  // Vue assigns the existing vnode element before setup during hydration.
  const isHydrating = getCurrentInstance()?.vnode.el != null;
  const loadingDocument = typeof document !== 'undefined' && document.readyState !== 'complete' ? document : null;
  let firstRun = true;
  let spoken: string | null = null;
  let mounted = false;

  function sync(): void {
    const initial = firstRun;
    firstRun = false;
    const element = toValue(target);
    if (!toValue(isShown) || element?.closest(HIDDEN) || element?.checkVisibility?.() === false) {
      spoken = null;
      return;
    }
    if (!element?.isConnected) return;

    const {skipFirstRender, politeness = 'polite', fallbackText, announce = ownAnnounce, exclude} = toValue(options);
    if (skipFirstRender && element.parentElement?.closest(LIVE_CONTAINER)) return;

    let text = skipFirstRender ? readBlocks(element, exclude) : readRenderedText(element, exclude);
    const doc = element.ownerDocument;
    if (!text && fallbackText !== undefined) {
      const labels = (element.getAttribute('aria-labelledby') ?? '').split(/\s+/);
      text = normalize(labels.map(id => {
        const label = doc.getElementById(id);
        return label ? readRenderedText(label) : '';
      }).join(' ')) || fallbackText;
    }
    if (!text) return;
    const next = `${toValue(occasion)}\u0000${text}`;
    if (spoken === next) return;
    spoken = next;
    if (skipFirstRender && ((initial && (isHydrating || doc === loadingDocument)) || doc.readyState !== 'complete')) return;
    announce(text, politeness);
  }

  watch(
    [() => toValue(target), () => toValue(isShown), () => toValue(occasion), () => toValue(options).observeChanges],
    ([element, shown, , observe], _previous, cleanup) => {
      if (mounted) sync();
      if (!element || !shown || !observe) return;
      cleanup(observeMutations(element, {characterData: true, childList: true, subtree: true, attributes: true}, () => {
        if (mounted) sync();
      }));
    },
    {flush: 'post', immediate: true},
  );
  onMounted(() => { mounted = true; sync(); });
  onBeforeUnmount(() => { mounted = false; });
  onUpdated(sync);
}
