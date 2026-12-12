// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab 0.7.23 Tour/Tour.tsx.
import {isRef} from 'vue';
import {
  containsAlongFlatTree, deepActiveElement, focusRegionAround, getFocusableElements,
  isHTMLElement, isModalDialog, isShownAsPopover, precedes, readsPopoverSource, takesFocusAsIs,
} from '@syntrofic/core/internal/tour';
import type {TourStep} from './Tour.types';

const RING_GAP = 'var(--spacing-1)';

export function readAnchor(step?: TourStep | null): Element | null {
  const ref = step?.anchorRef;
  return isRef(ref) ? ref.value : ref?.current ?? null;
}

export function uniqueSteps(steps: ReadonlyArray<TourStep>): TourStep[] {
  const seen = new Set<string>();
  return steps.filter(step => {
    if (seen.has(step.id)) {
      return false;
    }
    seen.add(step.id);
    return true;
  });
}

/**
 * The first step after `id` in `former` that `ids` still has: `null` when
 * none follows, `undefined` when `id` was not a step.
 */
export function nextSurvivor(
  former: ReadonlyArray<string>,
  id: string,
  ids: ReadonlyArray<string>,
): string | null | undefined {
  const index = former.indexOf(id);
  if (index < 0) {
    return undefined;
  }
  return former.slice(index + 1).find(item => ids.includes(item)) ?? null;
}

/**
 * The element that a step with an anchor renders in. It is the open modal
 * dialog or the shown popover around the anchor, or the focus region around
 * the anchor in that layer. A callout there paints above the layer and
 * anchors to an element in it. It is not inert under a modal, and the layer's
 * Tab containment reaches it. `null` when no such layer holds the anchor.
 */
export function hostAround(anchor: Element): Element | null {
  for (
    let element = anchor.parentElement;
    element != null;
    element = element.parentElement
  ) {
    if (isModalDialog(element) || isShownAsPopover(element)) {
      const region = focusRegionAround(anchor);
      return region != null && element.contains(region) ? region : element;
    }
  }
  return null;
}

/** The dialog or popover element that a host is, or is inside. */
export function layerOf(host: Element): Element | null {
  return host.closest('dialog, [popover]');
}

/** Whether the layer of a host that a step keeps is still open. */
export function isOpenHost(host: Element): boolean {
  const layer = layerOf(host);
  return (
    layer != null &&
    layer.isConnected &&
    (layer.hasAttribute('open') || isShownAsPopover(layer))
  );
}

/**
 * The ring's corner radius: the anchor's own, grown by the ring's gap, so
 * the two curves stay concentric.
 */
export function ringRadiusFor(anchor: Element): string | null {
  const radius = anchor.ownerDocument.defaultView?.getComputedStyle(anchor).borderRadius ?? '';
  if (radius === '' || radius.includes('/')) {
    return null;
  }
  return radius
    .split(' ')
    .map(corner => `calc(${corner} + ${RING_GAP})`)
    .join(' ');
}

export function isInDocument(element: Element | null | undefined): element is Element {
  return element != null && element.isConnected;
}

/** Parents that take only their own kinds of children, so not a `<span>`. */
const NO_SPAN_PARENTS: ReadonlySet<string> = new Set([
  'TABLE',
  'THEAD',
  'TBODY',
  'TFOOT',
  'TR',
  'COLGROUP',
  'UL',
  'OL',
  'MENU',
  'DL',
  'SELECT',
  'OPTGROUP',
  'DATALIST',
]);

/** Children of those parents that can hold a `<span>` themselves. */
const SPAN_HOLDERS: ReadonlySet<string> = new Set([
  'TD',
  'TH',
  'LI',
  'DT',
  'DD',
]);

/** The control that is the anchor or holds it, for an anchor that takes no focus. */
const CONTROL_AROUND =
  'button, a[href], summary, [role="button"], [role="link"]';

/** Widgets that keep one tab stop for all of their members. */
const ONE_TAB_STOP_ROLES =
  '[role="toolbar"], [role="tablist"], [role="listbox"], [role="menu"], [role="menubar"], [role="radiogroup"], [role="grid"], [role="treegrid"], [role="tree"]';

/** Whether an element inside a layer cannot have the entry before it. */
function isLayerRoot(element: Element): boolean {
  return element.tagName === 'DIALOG' || element.hasAttribute('popover');
}

/**
 * The element that keeps one tab stop for `control` and its neighbors, if
 * one does. The person reaches `control` through that stop, and a focus
 * entry among the members would take the stop from them.
 */
function tabStopOwner(control: Element, entry: Element | null): Element | null {
  const parent = control.parentElement;
  if (parent == null) {
    return null;
  }
  const composite = parent.closest(ONE_TAB_STOP_ROLES);
  let roving: Element | null = null;
  if (control.hasAttribute('tabindex')) {
    // A roving tabindex writes the attribute on every member of its group.
    const group = parent.closest('[role="group"]');
    if (group?.querySelector('[tabindex="-1"]') != null) {
      roving = group;
    } else if (control.getAttribute('tabindex') === '-1') {
      // A member out of the Tab order, in a group with no role: the group is
      // the nearest element around it that holds a tab stop.
      roving =
        [parent, parent.parentElement].find(
          near =>
            isHTMLElement(near) &&
            getFocusableElements(near).some(stop => stop !== entry),
        ) ?? null;
    }
  }
  if (composite == null || roving == null) {
    return composite ?? roving;
  }
  return composite.contains(roving) ? roving : composite;
}

/** Elements whose text starts on a new line. */
const LINE_BREAKS = 'p, div, li, br, h1, h2, h3, h4, h5, h6';

/** The text of `element` that assistive technology reads. */
export function readableText(element: HTMLElement | null): string {
  if (element == null) {
    return '';
  }
  const copy = element.cloneNode(true) as HTMLElement;
  for (const hidden of copy.querySelectorAll(
    '[aria-hidden="true"], [hidden]',
  )) {
    hidden.remove();
  }
  // Text on two lines reads as separate words.
  for (const block of copy.querySelectorAll(LINE_BREAKS)) {
    block.before(' ');
    block.after(' ');
  }
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
}

type FocusEntryPlace = {before: Element} | {inside: Element};

/**
 * Where a step's focus entry goes: right before the tab stop through which
 * the person reaches the anchor. That is the anchor's control, or the widget
 * that keeps one tab stop for it. Components and apps style a first child.
 * So the entry moves up to the parent while its place is the parent's first
 * element. It stays inside a layer, inside the focus region around the
 * anchor, and inside a parent that takes focus. `entry` is the step's entry
 * when it is in the document. Null: no place takes a `<span>`.
 */
function focusEntryPlace(
  anchor: Element,
  entry: Element | null,
): FocusEntryPlace | null {
  const doc = anchor.ownerDocument;
  // The page's styles do not reach a shadow tree, so an entry there shows.
  if (anchor.getRootNode() !== doc) {
    return null;
  }
  const region = focusRegionAround(anchor);
  let place =
    isHTMLElement(anchor) && takesFocusAsIs(anchor)
      ? anchor
      : (anchor.closest(CONTROL_AROUND) ?? anchor);
  for (
    let owner = tabStopOwner(place, entry);
    owner != null;
    owner = tabStopOwner(place, entry)
  ) {
    if (isLayerRoot(owner)) {
      return null;
    }
    place = owner;
  }
  if (region != null && (place === region || !region.contains(place))) {
    return null;
  }
  // A shape in an `<svg>`: the outermost `<svg>`.
  while (place.parentElement != null && !isHTMLElement(place.parentElement)) {
    place = place.parentElement;
  }
  for (;;) {
    const parent = place.parentElement;
    if (place === doc.body || place === doc.documentElement) {
      return null;
    }
    if (parent == null) {
      return null;
    }
    const first =
      entry != null && parent.firstElementChild === entry
        ? entry.nextElementSibling
        : parent.firstElementChild;
    const isBoundary =
      parent === doc.body ||
      parent === region ||
      isLayerRoot(parent) ||
      takesFocusAsIs(parent);
    if (first === place && !isBoundary) {
      place = parent;
      continue;
    }
    if (!NO_SPAN_PARENTS.has(parent.tagName)) {
      // A sibling of an element with a named slot shows only in that slot.
      return place.hasAttribute('slot') ? null : {before: place};
    }
    return SPAN_HOLDERS.has(place.tagName) &&
      isHTMLElement(place) &&
      !takesFocusAsIs(place)
      ? {inside: place}
      : null;
  }
}


/** The native popover source binds a non-modal callout to a real tab stop. */
export function createTourFocusEntry(
  current: () => {step: TourStep | null; hasBackdrop: boolean},
  getSurface: () => HTMLDivElement | null,
  getHeading: () => HTMLElement | null,
) {
  let focusEntry: {
    id: string;
    element: HTMLSpanElement;
    removeListeners: () => void;
  } | null = null;

  function removeFocusEntry() {
    const entry = focusEntry;
    focusEntry = null;
    if (entry != null) {
      entry.removeListeners();
      entry.element.remove();
    }
  }

  function syncFocusEntry(isShowing: boolean): HTMLElement | null {
    const {step, hasBackdrop: isModal} = current();
    if (step == null || isModal) {
      removeFocusEntry();
      return null;
    }
    let entry = focusEntry;
    if (entry != null && entry.id !== step.id) {
      removeFocusEntry();
      entry = null;
    }
    if (entry == null && !isShowing) {
      return null;
    }
    const anchor = readAnchor(step);
    const region = isInDocument(anchor) ? focusRegionAround(anchor) : null;
    const surface = getSurface();
    const place =
      isInDocument(anchor) &&
      // A focus region holds Tab among its own controls. A callout that
      // is not inside the region around its anchor is out of its reach.
      (region == null || (surface != null && region.contains(surface))) &&
      // The entry takes its styles from the callout's document. A callout
      // in a shadow tree has its styles there, out of the entry's reach.
      surface?.getRootNode() === anchor.ownerDocument &&
      (entry != null || readsPopoverSource(anchor.ownerDocument))
        ? focusEntryPlace(anchor, entry?.element ?? null)
        : null;
    if (place == null) {
      entry?.element.remove();
      return null;
    }
    if (entry == null) {
      const doc = ('before' in place ? place.before : place.inside)
        .ownerDocument;
      const element = doc.createElement('span');
      // Firefox and WebKit give the callout a place in the focus order
      // only after an element that is a tab stop.
      element.tabIndex = 0;
      element.className = 'astryx-tour__focus-entry';
      // The Tab press that is under way: 1 forward, -1 backward, else 0.
      // A press that moves focus out of the page sends no `keyup` here.
      // So a focus on the entry and a window that loses focus also end it.
      let tabPress = 0;
      const onKeyDown = (event: KeyboardEvent) => {
        tabPress = event.key !== 'Tab' ? 0 : event.shiftKey ? -1 : 1;
      };
      const endTabPress = () => {
        tabPress = 0;
      };
      const onKeyUp = () => {
        endTabPress();
        // A browser that makes no move for the key leaves focus here.
        if (deepActiveElement(doc) === element) {
          const surface = getSurface();
          const stops = surface == null ? [] : getFocusableElements(surface);
          (stops[0] ?? getHeading())?.focus();
        }
      };
      const onFocus = (event: FocusEvent) => {
        const direction = tabPress;
        tabPress = 0;
        const surface = getSurface();
        if (surface == null) {
          return;
        }
        const from =
          event.relatedTarget instanceof Node ? event.relatedTarget : null;
        if (
          direction < 0 &&
          from != null &&
          containsAlongFlatTree(surface, from)
        ) {
          // Focus leaves the callout backward. The key's own move goes on
          // from here.
          return;
        }
        const stops = getFocusableElements(surface);
        // A Tab press that moves backward comes into the callout at its
        // last control. Some browsers do that move themselves. The key
        // tells the direction. A focus region that wraps forward moves
        // focus here from its last control, which can be in the callout.
        const stop = direction < 0 ? stops.at(-1) : stops[0];
        (stop ?? getHeading())?.focus();
      };
      const view = doc.defaultView;
      element.addEventListener('focus', onFocus);
      doc.addEventListener('keydown', onKeyDown, true);
      doc.addEventListener('keyup', onKeyUp, true);
      view?.addEventListener('blur', endTabPress);
      entry = {
        id: step.id,
        element,
        removeListeners: () => {
          element.removeEventListener('focus', onFocus);
          doc.removeEventListener('keydown', onKeyDown, true);
          doc.removeEventListener('keyup', onKeyUp, true);
          view?.removeEventListener('blur', endTabPress);
        },
      };
      focusEntry = entry;
    }
    const {element} = entry;
    if ('before' in place) {
      if (element.nextElementSibling !== place.before) {
        place.before.before(element);
      }
    } else if (place.inside.firstElementChild !== element) {
      place.inside.prepend(element);
    }
    return element;
  }

  function chooseInvoker(own: HTMLElement | null): HTMLElement | null {
    return syncFocusEntry(true) ?? own;
  }

  // Shift+Tab at the callout's first control moves focus to the entry and
  // does not stop the key. The browser's own move then goes on from the
  // entry to the control before it.
  function handleCalloutKeyDown(event: KeyboardEvent) {
    const entry = focusEntry?.element;
    const surface = getSurface();
    if (
      event.key !== 'Tab' ||
      !event.shiftKey ||
      // Alt stays: Safari moves focus to every control on Option+Tab.
      event.ctrlKey ||
      event.metaKey ||
      entry == null ||
      surface == null
    ) {
      return;
    }
    const first = getFocusableElements(surface)[0];
    const active = deepActiveElement(surface.ownerDocument);
    // Focus on the heading, which is no tab stop, is before the first stop.
    if (
      first == null ||
      active == null ||
      active === first ||
      active === surface ||
      precedes(active, first)
    ) {
      entry.focus({preventScroll: true});
    }
  }

  return {syncFocusEntry, removeFocusEntry, chooseInvoker, handleCalloutKeyDown};
}
