// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Astryx Layer anchor readiness and geometry observers.

import {nextTick} from 'vue';
import {containsAlongFlatTree, parentAcrossShadow} from '../../composables/flatTree';
import {isDialogShown, isNode, isShadowRoot} from '../../composables/nodeType';
import {observeMutations} from '../../composables/sharedMutationObserver';
import {subscribeInput} from '../../utils/inputStream';
import {observeResize} from '../../utils/sharedResizeObserver';
import {LAYER_ANCHORED_ATTRIBUTE} from './useLayerKeyboardClearance';
import {preserveAnimations} from './preserveAnimations';
import {settledBox} from './settledBox';

/**
 * Make the engine choose a shown layer's position option afresh: a browser
 * keeps a laid-out layer on the option it last used until the layer stops
 * being rendered, so the layer is taken out of rendering for one forced
 * layout and restored, in the same task. No frame paints in between and the
 * popover stays open, so no toggle event fires and focus and hover are
 * untouched. Every CSS animation and transition of the layer and its content
 * is put back in the state it was in (`preserveAnimations`).
 */
function placeAfresh(layer: HTMLElement): void {
  preserveAnimations(layer, () => {
    const display = layer.style.display;
    layer.style.display = 'none';
    layer.getBoundingClientRect();
    layer.style.display = display;
  });
}

/** The settled boxes of a layer and its anchor, from one measurement pass. */
export interface AnchorBoxes {
  readonly layer: DOMRect;
  readonly anchor: DOMRect;
}

/**
 * Whether the standard list has failed a layer that must keep its anchor
 * clear: its box covers the anchor or, while the anchor is in view, leaves the
 * viewport on the block axis. Only a box that overlaps the anchor counts; a
 * layer flush against it does not.
 */
function failsAnchor(
  {layer: l, anchor: a}: AnchorBoxes,
  viewportBlock: number,
): boolean {
  if (l.width <= 0 || l.height <= 0) {
    return false;
  }
  const covers =
    l.left < a.right &&
    a.left < l.right &&
    l.top < a.bottom &&
    a.top < l.bottom;
  const anchorInView = a.bottom > 0 && a.top < viewportBlock;
  return covers || (anchorInView && (l.top < 0 || l.bottom > viewportBlock));
}

/**
 * For a layer that must never settle over its anchor (spec:AST-059 FR4). Every
 * option of its one combined fallback list keeps it clear of its anchor, and
 * the engine picks one. Where the box still covers the anchor or, while the
 * anchor is in view, leaves the viewport on the block axis, the layer is
 * placed afresh (`placeAfresh`) from that list. The runtime calls this in the
 * same task as every show and remount, and while the layer is open whenever
 * its size, its content's size, its anchor's size or the viewport changes;
 * each of those reads lands before the next frame paints. It also runs once
 * in the first frame painted after a scroll of the anchor stops
 * (`observeScrollStop`), because during a scroll the browser does not choose
 * an option again. Nothing watches an anchor that moves without resizing, so
 * the layer never jumps to another side mid-scroll. It returns the boxes it
 * read when it leaves the layer in place, so a show reads them once. After a
 * fresh placement, or without an anchor, it returns `null`.
 */
export function keepAnchorClear(
  layer: HTMLElement,
  anchor: Element | null,
): AnchorBoxes | null {
  if (anchor == null) {
    return null;
  }
  // One measurement pass. `settledBox` can write the layer's transforms and
  // restore them, so it reads last.
  const anchorBox = anchor.getBoundingClientRect();
  // The viewport's block extent, as the layer's anchor positioning sees it.
  const viewportBlock = layer.ownerDocument.documentElement.clientHeight;
  const boxes = {anchor: anchorBox, layer: settledBox(layer)};
  if (failsAnchor(boxes, viewportBlock)) {
    placeAfresh(layer);
    return null;
  }
  return boxes;
}

/**
 * How long a scroll must stay still, in ms, to count as stopped where the
 * browser does not fire `scrollend`.
 */
const SCROLL_STILL_MS = 150;

/**
 * The shadow roots along `node`'s flat-tree path. `scroll` and `scrollend`
 * are not composed, so a scroll inside a shadow tree reaches its shadow root
 * but not the window.
 */
function shadowRootsAbove(node: Node): ShadowRoot[] {
  const roots: ShadowRoot[] = [];
  for (
    let current: Node | null = node;
    current;
    current = parentAcrossShadow(current)
  ) {
    const root = current.getRootNode();
    if (isShadowRoot(root) && !roots.includes(root)) {
      roots.push(root);
    }
  }
  return roots;
}

/**
 * Calls `onStop` once each time a scroll of the page or of an ancestor of
 * `anchor` stops, in the first frame painted after it stops. During a scroll,
 * Chromium does not choose a layer's position option again, so the layer is
 * checked once the scroll stops. A scroll stops at `scrollend`; where the
 * browser does not fire it, a scroll stops after `SCROLL_STILL_MS` with no
 * `scroll` event. A scroll that starts again before the check cancels it. No
 * handler reads layout.
 */
function observeScrollStop(
  view: Window,
  anchor: Element,
  onStop: () => void,
): () => void {
  let frame: number | null = null;
  let timer: number | null = null;
  const cancel = () => {
    if (frame !== null) {
      view.cancelAnimationFrame(frame);
      frame = null;
    }
    if (timer !== null) {
      view.clearTimeout(timer);
      timer = null;
    }
  };
  // At `scrollend`, and in the frame after it, Chromium still reads the
  // anchored layer at its position before the scroll. After one painted
  // frame it reads the position the scroll gave it.
  const callAfterNextPaint = () => {
    cancel();
    frame = view.requestAnimationFrame(() => {
      frame = null;
      timer = view.setTimeout(() => {
        timer = null;
        frame = view.requestAnimationFrame(() => {
          frame = null;
          onStop();
        });
      });
    });
  };
  const firesScrollEnd =
    (view as {onscrollend?: unknown}).onscrollend !== undefined;
  const isAnchorScroll = (event: Event) =>
    containsAlongFlatTree(event.target as Node, anchor);
  const onScroll = (event: Event) => {
    if (!isAnchorScroll(event)) {
      return;
    }
    cancel();
    if (!firesScrollEnd) {
      timer = view.setTimeout(() => {
        timer = null;
        callAfterNextPaint();
      }, SCROLL_STILL_MS);
    }
  };
  const onScrollEnd = (event: Event) => {
    if (isAnchorScroll(event)) {
      callAfterNextPaint();
    }
  };
  const unsubscribes = [subscribeInput(view, 'scroll', onScroll)];
  if (firesScrollEnd) {
    unsubscribes.push(subscribeInput(view, 'scrollend', onScrollEnd));
  }
  const listening = {capture: true, passive: true};
  const shadowRoots = shadowRootsAbove(anchor);
  for (const shadowRoot of shadowRoots) {
    shadowRoot.addEventListener('scroll', onScroll, listening);
    if (firesScrollEnd) {
      shadowRoot.addEventListener('scrollend', onScrollEnd, listening);
    }
  }
  return () => {
    for (const unsubscribe of unsubscribes) {
      unsubscribe();
    }
    for (const shadowRoot of shadowRoots) {
      shadowRoot.removeEventListener('scroll', onScroll, listening);
      shadowRoot.removeEventListener('scrollend', onScrollEnd, listening);
    }
    cancel();
  };
}

/**
 * Whether an animation is running and ends on its own. A paused or idle
 * animation does not end by itself. An animation with an infinite end time
 * never ends. Waiting on either holds the layer for good.
 */
function endsOnItsOwn(animation: Animation): boolean {
  return (
    animation.playState === 'running' &&
    animation.effect?.getComputedTiming().endTime !== Infinity
  );
}

/**
 * Whether `anchor` is a valid CSS anchor right now: it has a layout box, and
 * any `<dialog>` it sits in is showing, as a modal (`open`) or as a popover
 * (a non-modal `Drawer` is shown with `showPopover()` and never `open`).
 * `Dialog` displays its element during render but only calls `showModal()` in
 * a later Effect, so in that window the trigger already has a box while the
 * dialog is not yet in the top layer; opening a layer then paints it before
 * the dialog is modal. A `<dialog>` the page displays while it stays closed
 * is never in the top layer; show() opens on it after one commit (see
 * `isInClosedDialog`).
 */
function isAnchorReady(anchor: Element): boolean {
  // No layout box at all: `display: none`, or inside a closed `<dialog>`. An
  // element that renders but is empty (an inline `<span>` with no content, such
  // as a ContextMenu's cursor anchor in a shadow root without Astryx's styles)
  // still has one 0x0 client rect and is a valid anchor.
  if (anchor.getClientRects().length === 0) {
    return false;
  }
  const dialog = anchor.closest('dialog');
  return dialog == null || isDialogShown(dialog);
}

/**
 * Whether `anchor` has a layout box inside a `<dialog>` that is neither open
 * nor shown as a popover. Such a dialog is about to open, in the Effects of
 * the commit that displayed it. Or the page shows it in flow while it stays
 * closed.
 */
function isInClosedDialog(anchor: Element): boolean {
  if (anchor.getClientRects().length === 0) {
    return false;
  }
  const dialog = anchor.closest('dialog');
  return dialog != null && !isDialogShown(dialog);
}

/**
 * Calls `onReady` one frame later, once every running animation that ends on
 * its own, on the document timeline, on `anchor` or an ancestor, has finished.
 * Calls it synchronously if `document.getAnimations` does not exist (jsdom).
 * Returns a cancel function.
 *
 * `getBoundingClientRect()` reflects an ancestor's CSS transform, so an
 * anchor sitting inside a running entry animation — Dialog's own
 * scale/translate enter transition, e.g. — keeps reporting a different box
 * every frame for as long as that animation runs, even though a
 * `ResizeObserver` sees no size change at all (a transform never changes the
 * anchor's own layout box). Anchoring a layer to the trigger's box mid
 * transition, rather than the one it settles into, has produced a CSS
 * anchor-positioning resolution that never gets revisited once the trigger
 * stops moving: the layer is stranded at its unanchored fallback position
 * for the rest of that open.
 *
 * The check itself waits one frame before reading `document.getAnimations()`:
 * a CSS animation just triggered by a `display`/class change (exactly what
 * unhides a Dialog's content) is not yet in that list in the same task —
 * measured directly, not assumed — so checking synchronously would always see
 * zero animations and defeat the whole guard. One frame is enough for the UA
 * to have started it.
 *
 * The wait skips an animation that never ends by itself: a paused one, an
 * infinite one such as `StatusDot`'s pulse, and a scroll- or view-driven one.
 * `Animation.finished` never resolves for these, so waiting on them would
 * block a layer that anchors to them from ever opening.
 */

function waitForAncestorAnimations(
  anchor: Element,
  onReady: () => void,
): () => void {
  // The anchor's own document and window: a trigger can sit in a frame or a
  // pop-out window, whose animations and frames are its own.
  const doc = anchor.ownerDocument;
  const view = doc.defaultView;
  if (typeof doc.getAnimations !== 'function' || view == null) {
    onReady();
    return () => {};
  }
  let cancelled = false;
  const handle = view.requestAnimationFrame(() => {
    if (cancelled) {
      return;
    }
    const running = doc.getAnimations().filter(animation => {
      const effect = animation.effect;
      const target =
        effect != null && 'target' in effect
          ? (effect as KeyframeEffect).target
          : null;
      if (!isNode(target) || !containsAlongFlatTree(target, anchor)) {
        return false;
      }
      // A scroll- or view-driven animation finishes only when the person
      // scrolls to the end of its range, so it is not a settle to wait on.
      if (animation.timeline !== doc.timeline) {
        return false;
      }
      return endsOnItsOwn(animation);
    });
    if (running.length === 0) {
      onReady();
      return;
    }
    void Promise.all(
      running.map(async animation => animation.finished.catch(() => {})),
    ).then(() => {
      if (!cancelled) {
        onReady();
      }
    });
  });
  return () => {
    cancelled = true;
    view.cancelAnimationFrame(handle);
  };
}

/** Waits once for the box the browser can use, then for any ancestor entrance. */
export function waitForLayerAnchor(anchor: Element, onReady: () => void): () => void {
  const doc = anchor.ownerDocument;
  const view = doc.defaultView;
  if (isAnchorReady(anchor) || !view || typeof view.ResizeObserver !== 'function'
    || typeof doc.getAnimations !== 'function') {
    onReady();
    return () => {};
  }

  const dialog = anchor.closest('dialog');
  const hadBoxAtShow = anchor.getClientRects().length > 0;
  let settled = false;
  let cancelled = false;
  let decisionQueued = false;
  let stopResize: (() => void) | undefined;
  let stopMutation: (() => void) | undefined;
  let stopAnimation: (() => void) | undefined;
  const Observer = view.IntersectionObserver;
  const intersection = typeof Observer === 'function' ? new Observer(check) : null;

  function release() {
    stopResize?.();
    stopMutation?.();
    intersection?.disconnect();
    dialog?.removeEventListener('toggle', check);
  }

  function finish(waitForAnimation: boolean) {
    if (cancelled || settled) return;
    settled = true;
    release();
    const open = () => { if (!cancelled) onReady(); };
    if (waitForAnimation) stopAnimation = waitForAncestorAnimations(anchor, open);
    else open();
  }

  function check() {
    if (cancelled || settled) return;
    if (isAnchorReady(anchor)) {
      finish(true);
    } else if (!decisionQueued && isInClosedDialog(anchor)) {
      // Modal hosts in Vue open in their post-flush effect. After that commit,
      // a dialog still closed with a layout box can be used as an inline anchor.
      decisionQueued = true;
      void nextTick(() => {
        decisionQueued = false;
        if (cancelled || settled) return;
        if (isAnchorReady(anchor)) finish(true);
        else if (isInClosedDialog(anchor)) finish(!hadBoxAtShow);
      });
    }
  }

  stopResize = observeResize(anchor, check);
  if (settled) {
    release();
  } else {
    intersection?.observe(anchor);
    if (dialog) {
      stopMutation = observeMutations(dialog, {attributes: true, attributeFilter: ['open']}, check);
      dialog.addEventListener('toggle', check);
    }
  }
  return () => {
    cancelled = true;
    release();
    stopAnimation?.();
  };
}

/** Re-evaluates position options only when the anchor's relevant scroll stops. */
export function observeLayerAnchor(
  layer: HTMLElement,
  anchor: Element,
  keepsAnchorClear: boolean,
  onVisibility: (inView: boolean) => void,
  onPlacedAfresh: () => void,
): () => void {
  const view = anchor.ownerDocument.defaultView;
  if (!view) return () => {};

  const rect = anchor.getBoundingClientRect();
  let inView = rect.bottom >= 0 && rect.right >= 0
    && rect.top <= view.innerHeight && rect.left <= view.innerWidth;
  onVisibility(inView);
  const Observer = view.IntersectionObserver;
  const intersection = typeof Observer === 'function' ? new Observer(entries => {
    const latest = entries.at(-1);
    if (!latest) return;
    inView = latest.isIntersecting;
    onVisibility(inView);
  }) : null;
  intersection?.observe(anchor);

  const clear = () => {
    if (keepsAnchorClear && layer.isConnected && anchor.isConnected) {
      keepAnchorClear(layer, anchor);
    }
  };
  const stopScrolling = observeScrollStop(view, anchor, () => {
    if (!layer.isConnected || !anchor.isConnected) return;
    if (inView && layer.hasAttribute(LAYER_ANCHORED_ATTRIBUTE)) {
      placeAfresh(layer);
      onPlacedAfresh();
    } else {
      clear();
    }
  });

  // The shared resize observer delivers its first notification as it attaches.
  // The presentation already measured this pair, so skip those initial reads.
  const stopResizing = keepsAnchorClear
    ? [layer, ...layer.children, anchor].map(element => {
        let connecting = true;
        const stop = observeResize(element, () => { if (!connecting) clear(); });
        connecting = false;
        return stop;
      })
    : [];
  if (keepsAnchorClear) view.addEventListener('resize', clear);

  return () => {
    intersection?.disconnect();
    stopScrolling();
    for (const stop of stopResizing) stop();
    if (keepsAnchorClear) view.removeEventListener('resize', clear);
  };
}
