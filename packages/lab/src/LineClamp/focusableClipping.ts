// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab LineClamp v0.7.17 (MIT).
import {isElement, isHTMLElement, observeResize} from '@syntrofic/core';
import {FOCUSABLE_SELECTOR, flushMutations, observeMutations} from '@syntrofic/core/internal/line-clamp';

const HIDDEN_ATTRIBUTE = 'data-line-clamp-hidden';
export const ROOT_ATTRIBUTE = 'data-line-clamp-root';

/**
 * Whether `container` is the nearest clamp around `el`. A clamp nested inside
 * another manages its own descendants, so the outer one must not hide, restore
 * or disown them: it would undo the inner clamp's decisions with the outer
 * clamp's box in mind, not the inner one's.
 */
function isOwnedBy(container: HTMLElement, el: Element): boolean {
  // A popover or dialog renders in the top layer, which the clamp does not
  // clip, so ownership stops at that layer boundary.
  return (
    el.parentElement?.closest(`[${ROOT_ATTRIBUTE}], [popover], dialog`) ===
    container
  );
}

/**
 * Take a clipped descendant out of the tab order and the accessibility tree by
 * marking it `inert`. The element's own `tabindex` and `aria-hidden` are never
 * rewritten, so a caller's `tabIndex={-1}` or `aria-hidden="true"` survives
 * whatever the clamp does, and there is nothing to restore but the one
 * attribute this adds.
 */
function hideFromTabOrder(el: HTMLElement) {
  if (el.hasAttribute(HIDDEN_ATTRIBUTE)) {
    return;
  }
  // Already inert because the caller made it so: not ours to manage.
  if (el.hasAttribute('inert')) {
    return;
  }
  el.setAttribute('inert', '');
  el.setAttribute(HIDDEN_ATTRIBUTE, '');
}

/** Make a descendant this clamp hid reachable again. */
function restoreFromClip(el: HTMLElement) {
  el.removeAttribute('inert');
  el.removeAttribute(HIDDEN_ATTRIBUTE);
}

/**
 * Scan a clamp container for focusable descendants that fall on a visually
 * clipped line, and hide exactly those from the tab order (see the fuller
 * comment where this runs, in the component). Also includes elements this
 * already hid (`[data-line-clamp-hidden]`) so a previously-clipped descendant
 * that becomes visible again (a resize, more space) is found and restored.
 *
 * `focusTarget` is where focus is going when this runs from a `focusout`,
 * which fires before `container.ownerDocument.activeElement` has moved.
 */
export function syncFocusableClipping(
  container: HTMLElement,
  focusTarget?: Element | null,
) {
  const containerBottom = container.getBoundingClientRect().bottom;
  const candidates = container.querySelectorAll<HTMLElement>(
    `${FOCUSABLE_SELECTOR}, [data-line-clamp-hidden]`,
  );
  for (const el of candidates) {
    if (!isOwnedBy(container, el)) {
      continue;
    }
    const box = flowBox(container, el);
    if (box == null) {
      if (el.hasAttribute(HIDDEN_ATTRIBUTE)) {
        restoreFromClip(el);
      }
      continue;
    }
    // Never take the element that holds focus out of the tab order: focus
    // would be lost from under the reader.
    const isFocused =
      el.contains(container.ownerDocument.activeElement) ||
      (focusTarget != null && el.contains(focusTarget));
    // A candidate with no box has an all-zero rect, so the rect rule cannot
    // judge it. `display: none` cannot show, so it stays inert until the edge
    // observer sees it on a visible line. `display: contents` has no box of
    // its own; its children are the candidates.
    if (el.getClientRects().length === 0) {
      if (getComputedStyle(el).display === 'contents') {
        if (el.hasAttribute(HIDDEN_ATTRIBUTE)) {
          restoreFromClip(el);
        }
      } else if (!isFocused) {
        hideFromTabOrder(el);
      }
      continue;
    }
    const isClipped =
      !isFocused && box.getBoundingClientRect().top >= containerBottom;
    if (isClipped) {
      hideFromTabOrder(el);
    } else if (el.hasAttribute('data-line-clamp-hidden')) {
      restoreFromClip(el);
    }
  }
}

/**
 * The box whose position decides whether `el` is cut off, or null when `el`
 * starts or sits in a subtree that is never made inert. A `fixed` box, or an
 * `absolute` box whose containing block is the clamp or lies outside it,
 * starts such a subtree. An `absolute` box placed against a containing block
 * in the clamp's flow (a control's own positioned wrapper) stays in the flow,
 * and that containing block's box decides. A popover or dialog stops
 * ownership in `isOwnedBy`, and a portal renders outside the clamp.
 */
function containingBlock(node: Element): Element | null {
  if (isHTMLElement(node) && node.offsetParent != null) {
    return node.offsetParent;
  }
  // A node with no box (for example under `display: none`) has no
  // `offsetParent`, so find its containing block from computed style.
  if (node.getClientRects().length > 0) {
    return null;
  }
  for (
    let ancestor = node.parentElement;
    ancestor != null;
    ancestor = ancestor.parentElement
  ) {
    if (getComputedStyle(ancestor).position !== 'static') {
      return ancestor;
    }
  }
  return null;
}

function flowBox(container: HTMLElement, el: Element): Element | null {
  let box: Element = el;
  for (
    let node: Element | null = el;
    node != null && node !== container;
    node = node.parentElement
  ) {
    const {position} = getComputedStyle(node);
    if (position === 'fixed') {
      return null;
    }
    if (position === 'absolute') {
      const block = containingBlock(node);
      if (block == null || block === container || !container.contains(block)) {
        return null;
      }
      box = block;
    }
  }
  return box;
}

/**
 * Lines can re-wrap at the same box size with no render, mutation or resize.
 * An IntersectionObserver rooted at the clamp reports each managed focusable
 * that crosses the clip edge. A link whose top touches the edge intersects at
 * ratio 0 but is clipped, so a threshold just above 0 reports that move too.
 */
function observeEdgeCrossings(container: HTMLElement, onCross: () => void) {
  const Observer = container.ownerDocument.defaultView?.IntersectionObserver;
  if (typeof Observer === 'undefined') {
    return {refresh: () => {}, disconnect: () => {}};
  }
  const observer = new Observer(onCross, {
    root: container,
    threshold: EDGE_THRESHOLDS,
  });
  const refresh = () => {
    observer.disconnect();
    const candidates = container.querySelectorAll(CANDIDATE_SELECTOR);
    for (const el of candidates) {
      if (isOwnedBy(container, el)) {
        observer.observe(el);
      }
    }
  };
  refresh();
  return {refresh, disconnect: () => observer.disconnect()};
}

const EDGE_THRESHOLDS = [0, 1e-6];

const CANDIDATE_SELECTOR = `${FOCUSABLE_SELECTOR}, [${HIDDEN_ATTRIBUTE}]`;
const BOX_ATTRIBUTES = new Set(['hidden', 'class', 'style']);

function isBoxRecord(record: MutationRecord): boolean {
  return BOX_ATTRIBUTES.has(record.attributeName ?? '');
}

/** A record that can change which descendants are focusable. */
function changesFocusables(record: MutationRecord): boolean {
  return (
    record.type === 'childList' ||
    (record.attributeName !== 'inert' && !isBoxRecord(record))
  );
}

/**
 * A `hidden`, `class` or `style` change matters only on a candidate or an
 * ancestor of one. Decorative animation inside the clamp runs no pass.
 */
function needsPass(record: MutationRecord): boolean {
  if (!isBoxRecord(record)) {
    return true;
  }
  const target = record.target;
  return (
    isElement(target) &&
    (target.matches(CANDIDATE_SELECTOR) ||
      target.querySelector(CANDIDATE_SELECTOR) != null)
  );
}

const MUTATION_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  attributes: true,
  attributeOldValue: true,
  // `hidden`, `class` and `style` can show a focusable past the edge with no
  // other change, so they run the pass too.
  attributeFilter: [
    'tabindex',
    'disabled',
    'href',
    'inert',
    'contenteditable',
    'hidden',
    'class',
    'style',
  ],
};

/**
 * A caller writing `inert` on a link this clamp had hidden makes the attribute
 * theirs: drop the clamp's marker, so un-clipping the link leaves it as they
 * set it. The clamp's own writes are told apart by what they do rather than
 * counted, so this does not depend on when the observer attached. It only ever
 * adds or removes the attribute, so a record that goes from present to present
 * is the caller writing it again, and a hidden link left without it had it
 * taken away.
 */
function handBackCallerInert(
  container: HTMLElement,
  records: ReadonlyArray<MutationRecord>,
) {
  const inertRecords = records.filter(
    (record): record is MutationRecord & {target: HTMLElement} =>
      record.type === 'attributes' &&
      record.attributeName === 'inert' &&
      isHTMLElement(record.target) &&
      isOwnedBy(container, record.target),
  );
  for (const [index, record] of inertRecords.entries()) {
    const target = record.target;
    // What the attribute was set to by this record: the next record for the
    // same element reports it as its old value, and the last one is the
    // element's current state.
    const next = inertRecords
      .slice(index + 1)
      .find(candidate => candidate.target === target);
    const value = next ? next.oldValue : target.getAttribute('inert');
    if (record.oldValue != null && value != null) {
      target.removeAttribute(HIDDEN_ATTRIBUTE);
    }
  }
  for (const record of inertRecords) {
    if (!record.target.hasAttribute('inert')) {
      record.target.removeAttribute(HIDDEN_ATTRIBUTE);
    }
  }
}

/**
 * A release can run before the new line count is written, so
 * a clipping pass there would lay the page out a second time. While a release
 * flushes the queued records, every clamp hands back its caller's `inert` at
 * once and defers its pass until the commit is done. The releasing clamp
 * skips its own pass: the updated hook syncs it.
 */
let isReleaseFlushing = false;
const deferredSyncs = new Set<() => void>();

function deferSync(sync: () => void) {
  if (deferredSyncs.size === 0) {
    queueMicrotask(() => {
      const syncs = [...deferredSyncs];
      deferredSyncs.clear();
      syncs.forEach(run => run());
    });
  }
  deferredSyncs.add(sync);
}

function releaseFlush() {
  isReleaseFlushing = true;
  try {
    flushMutations(MUTATION_OPTIONS);
  } finally {
    isReleaseFlushing = false;
  }
}

export function flushFocusableClipping() {
  flushMutations(MUTATION_OPTIONS);
}

export function observeClampRoot(container: HTMLElement) {
  let released = false;
  const sync = () => {
    if (!released) syncFocusableClipping(container);
  };
  const edge = observeEdgeCrossings(container, sync);
  const unobserveMutations = observeMutations(container, MUTATION_OPTIONS, records => {
    handBackCallerInert(container, records);
    if (released) return;
    if (records.some(changesFocusables)) edge.refresh();
    if (!records.some(needsPass)) return;
    if (isReleaseFlushing) deferSync(sync);
    else sync();
  });
  const unobserveResize = observeResize(container, sync);
  sync();
  return () => {
    released = true;
    releaseFlush();
    edge.disconnect();
    unobserveResize();
    unobserveMutations();
    for (const candidate of container.querySelectorAll<HTMLElement>(`[${HIDDEN_ATTRIBUTE}]`)) {
      if (isOwnedBy(container, candidate)) restoreFromClip(candidate);
    }
  };
}
