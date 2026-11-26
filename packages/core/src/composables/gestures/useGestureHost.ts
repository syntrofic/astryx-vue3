// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file useGestureHost.ts
 * @input Pointer Events, Touch Events, wheel events and attached recognizers
 * @output GestureHost (the per-document host), getGestureHost, attach options
 * @position DOM face of composables/gestures: feeds GestureArena real events
 *   and carries out what it decides (touch-action, click suppression,
 *   selection lock)
 */

import {
  browserClock,
  GestureArena,
  type ArenaBeganInput,
  type ClickDisposition,
  type GestureArenaOptions,
} from './GestureArena';
import type {GestureClock} from './GestureArena';
import type {GestureRecognizer, SelectionLock} from './GestureRecognizer';
import type {
  GestureEnvironment,
  GestureTouch,
  PointerKind,
  TouchBeganInput,
  TouchConsumer,
  TouchInput,
} from './types';
import {internals} from './recognizerInternals';
import {DEFAULT_ENVIRONMENT} from './types';
import {presentedElements, presentedOffsetOf, resolvePresented, watchPresentedElements} from '../../motion/presentation';
import {armClickGuard, withoutClickGuard} from '../../utils/clickGuard';
import {subscribeInput} from '../../utils/inputStream';
import {markTouchEndCancelled} from '../../utils/touchEndMark';
import {holdsTouch, isInputShield} from '../../components/Layer/inputHold';
import {isApplePlatform} from '../platform';
import {isCoarsePointer, watchCoarsePointer} from '../mediaQuery';
import {deriveTouchAction, intersectTouchAction} from './touchAction';
import {markTouchAction, TOUCH_ACTION_ATTRIBUTE, unmarkTouchAction} from './touchActionRule';
import {createNativeScrollProbe} from './nativeScroll';
import {
  UIKIT_LONG_PRESS,
  UIKIT_PRESS,
  UIKIT_TAP,
} from './constants';
import {canTakeWheel, GestureWheelInput} from './wheelGestureInput';
import {containsAlongFlatTree, isElementNode, isHTMLElementNode, isNode, parentAcrossShadow} from './domUtils';
import {gestureHosts} from './hostRegistry';
import {claimsWhileMoving, GestureTouchInput, isSamePlace, isTouchStylus, keepsTouchMove, placeOf, type ContactPlace} from './touchInput';
import type {PanGestureRecognizer} from './PanGestureRecognizer';
import type {ScreenEdgePanGestureRecognizer} from './ScreenEdgePanGestureRecognizer';
import {
  lockDragSelection,
  selectionRangesOf,
  startsOnSelectableText,
  type DragSelectionHold,
} from './selectionLock';

export interface GestureHostOptions {
  /** The arena's clock; tests pass a manual one. */
  clock?: GestureClock;
  /** Facts about the page the recognizers read. */
  environment?: GestureEnvironment;
  /** Every recognizer transition, for debugging and tests. */
  onTransition?: GestureArenaOptions['onTransition'];
  /** Auto uses native finger lifetimes when the window provides Touch Events. */
  inputMode?: 'auto' | 'pointer-events';
  /** Auto corrects iOS WebKit's layout hit test during compositor motion. */
  presentedHitTesting?: 'auto' | 'always' | 'never';
  /**
   * Whether the primary pointer is coarse (a phone, a tablet). Gestures
   * attach for every pointer (`spec:AST-094` FR43); where it is fine, an
   * element that uses a gesture keeps one passive `pointerdown` listener and
   * the page's listeners last only a press (FR24).
   * @default `(pointer: coarse)` on the document's window
   */
  isPrimaryPointerCoarse?: () => boolean;
}

export interface AttachOptions {
  /**
   * Let the host set the element's styles: its `touch-action`, and the
   * selection lock a hold that does something keeps while it is held.
   * @default true
   */
  manageStyle?: boolean;
  /**
   * Accepted and ignored: every attachment reads each event's pointer
   * (`spec:AST-094` FR43). Kept so callers written before FR43 compile.
   * @deprecated
   */
  perEventPointer?: boolean;
  /**
   * An action group (`family:action-groups` FR5): the host serves it where
   * the primary pointer is fine too. Accepted for parity; the 0.7.17 host
   * records the flag without a reader, so it changes no behavior.
   * @default false
   */
  actionGroup?: boolean;
}

interface Registration {
  readonly recognizers: GestureRecognizer[];
  readonly consumers: TouchConsumer[];
  readonly unstyled: Set<GestureRecognizer>;
  blocksTouchMove: boolean;
  listensForWheel: boolean;
  authorTouchAction?: {derived: string; value: string | null};
  inlineTouchAction?: {value: string; priority: string; written: string};
}

interface RetargetedContact {
  readonly target: Element;
  readonly x: number;
  readonly y: number;
}

const CLAIMED_LIFT_MS = 500;
const CLAIMED_LIFT_LIMIT = 8;
const TOUCH_ACTION = 'touch-action';
const CSS_WIDE_KEYWORDS = new Set(['initial', 'inherit', 'unset', 'revert', 'revert-layer']);

function isPan(recognizer: GestureRecognizer): recognizer is PanGestureRecognizer {
  return internals(recognizer).family === 'pan';
}

/**
 * Whether the window has a complete native Touch Events implementation.
 * jsdom exposes `ontouchstart` as an event-handler property although it has
 * no `Touch` objects and therefore cannot produce the native finger stream
 * the property advertises. Treat that incomplete implementation as
 * pointer-events input; engines that send Touch Events expose the `Touch`
 * interface their events carry.
 */
function sendsTouchEvents(view: Window | null): boolean {
  if (view == null || !('ontouchstart' in view)) {
    return false;
  }
  return typeof (view as Window & {Touch?: unknown}).Touch === 'function';
}

function asScreenEdgePan(recognizer: GestureRecognizer): ScreenEdgePanGestureRecognizer | null {
  return recognizer.kind === 'screenEdgePan' ? recognizer as ScreenEdgePanGestureRecognizer : null;
}

function onBranch(root: Element, target: unknown): boolean {
  for (let node = isNode(target) ? target : null; node; node = parentAcrossShadow(node)) {
    if (node === root) return true;
  }
  return false;
}

/**
 * The gesture host for `doc`, created on first use. A component that only
 * attaches recognizers shares the page's host.
 */
export function getGestureHost(doc: Document): GestureHost {
  let host = gestureHosts.get(doc);
  if (host == null) {
    host = new GestureHost(doc);
    gestureHosts.set(doc, host);
  }
  return host;
}

const presentedDocuments = new Map<Document, () => void>();
watchPresentedElements(() => {
  const current = new Set(presentedElements().map(element => element.ownerDocument));
  for (const document of current) {
    if (!presentedDocuments.has(document)) {
      presentedDocuments.set(document, getGestureHost(document).retain());
    }
  }
  for (const [document, release] of presentedDocuments) {
    if (!current.has(document)) {
      release();
      presentedDocuments.delete(document);
    }
  }
});

/** Whether `event.target`'s path holds any registration. */
function registrationPath(
  registry: Map<Element, Registration>,
  target: unknown,
): Element[] {
  const path: Element[] = [];
  for (
    let node: Node | null = isNode(target) ? target : null;
    node != null;
    node = parentAcrossShadow(node)
  ) {
    if (isElementNode(node) && registry.has(node)) {
      path.push(node);
    }
  }
  return path;
}

/**
 * The per-document gesture host. Registered elements arm presses during capture
 * and share the document listeners for the rest of each contact.
 */
export class GestureHost {
  readonly arena: GestureArena;
  readonly document: Document;
  private readonly registry = new Map<Element, Registration>();
  /** Pointer Events id → the arena contact id. */
  private readonly pointerIds = new Map<number, number>();
  private readonly cancelledPointers = new Map<number, PointerKind>();
  /** Each live contact's selection-lock release. */
  private readonly selectionLocks = new Map<number, () => void>();
  private readonly pressSelections = new Map<number, ReadonlyArray<AbstractRange>>();
  private readonly selectingContacts = new Set<number>();
  private readonly claimHolds = new Map<number, DragSelectionHold>();
  private readonly dragHolds = new Set<DragSelectionHold>();
  private readonly processed = new WeakSet<Event>();
  private readonly retargeted = new Map<number, RetargetedContact>();
  private readonly presentedHitTesting: NonNullable<GestureHostOptions['presentedHitTesting']>;
  private readonly nativeTouchInput: GestureTouchInput | null;
  private usesTouchEvents = false;
  private readonly touchGates = new Set<(target: Node) => boolean>();
  private readonly fingerListeners = new Set<() => void>();
  private readonly pointerFingerTargets = new Map<number, Node>();
  private fingerTargets: Node[] = [];
  private readonly ownScrollFrames = new WeakMap<Node, () => void>();
  private readonly pointerLifts: (ContactPlace & {time: number})[] = [];
  private stopWatchingPointerLifts: (() => void) | undefined;
  private pointerLiftsTimer: number | undefined;
  private readonly driftedPens = new Set<number>();
  private readonly layoutWatched = new Set<Element>();
  private layoutObserver: ResizeObserver | null = null;
  private readonly pendingTouchActionReads = new Set<HTMLElement>();
  private touchActionFrame: number | undefined;
  private lastPenLift: {target: Node; time: number} | undefined;
  private lastTouch: {target: Node; time: number} | undefined;
  private lastScroll: {scroller: Node; time: number} | undefined;
  private inputUnsubscribers: (() => void)[] = [];
  private nextId = 1;
  private readonly wheelInput: GestureWheelInput;
  private installed = false;
  private retainCount = 0;
  /**
   * Whether the primary pointer is coarse (`spec:AST-094` FR19), read when
   * something first attaches and kept current while anything is attached.
   */
  private isCoarse = false;
  private readonly followsPointer: boolean;
  private readonly readPrimaryPointerCoarse: () => boolean;
  private stopWatchingPointer: (() => void) | null = null;
  /**
   * Where the primary pointer is fine, the page's listeners last one press:
   * they come at the `pointerdown` an armed element hears and go once the
   * press's contacts end and the arena drops their last record (FR24).
   */
  private isArmedPress = false;

  constructor(doc: Document, options: GestureHostOptions = {}) {
    this.document = doc;
    this.presentedHitTesting = options.presentedHitTesting ?? 'auto';
    this.arena = new GestureArena({
      ...options,
      environment: options.environment ?? {
        ...DEFAULT_ENVIRONMENT,
        viewportSize: () => ({width: doc.defaultView?.innerWidth ?? 0, height: doc.defaultView?.innerHeight ?? 0}),
        // A screen-edge pan tells a view within its edge band from any other
        // by its box (spec:AST-094 FR18): the layout box, as upstream reads
        // it — width and height, not the presented hit box's edges.
        viewRect: view => {
          if (!isElementNode(view)) return null;
          const {left, top, width, height} = view.getBoundingClientRect();
          return {left, top, width, height};
        },
      },
      onDeferredClick: (touch, allowed) => {
        if (allowed) this.dispatchClick(touch.target, touch.x, touch.y);
        this.optionsOnDeferredClick(touch, allowed);
      },
      onClaim: (ids, claimer) => this.lockClaimedDrags(ids, claimer),
      onRelease: ids => this.releaseClaimedDrags(ids),
      refusesClaim: touch => this.selectingContacts.has(touch.id) &&
        (touch.x !== touch.startX || touch.y !== touch.startY),
      // A press whose decision waited on a timer (a tap waiting on a double
      // tap) ends here: an armed press stops listening (FR24).
      onIdle: () => this.releaseArmedPress(),
    });
    this.wheelInput = new GestureWheelInput({
      arena: this.arena,
      clock: options.clock ?? browserClock,
      document: doc,
      time: event => this.eventTime(event),
      nextContactId: () => this.nextId++,
      recognizersFor: element => this.registry.get(element)?.recognizers ?? [],
      touchActionFor: element => this.managedTouchAction(this.registry.get(element)),
      hasFingers: () => this.fingerTargets.length > 0,
    });
    this.nativeTouchInput = (options.inputMode ?? 'auto') === 'auto'
      ? new GestureTouchInput({
        arena: this.arena,
        document: doc,
        time: event => this.eventTime(event),
        onTouchEvent: this.noteFingersDown,
        onTouchRecent: (target, time) => this.noteRecentTouch(target, time),
        onStart: time => {
          this.wheelInput.end(time);
          this.protectPinch();
        },
        prepareContact: (place, time, eventTime) => this.prepareTouchContact(place, time, eventTime),
        onBegin: input => this.lockSelectionFor(
          input.id,
          this.arena.participantsOf(input.id),
          input.target as EventTarget | null,
          input.pointerType,
          this.arena.consumerOf(input.id),
        ),
        onForget: (id, lift) => {
          this.unlockSelection(id, !lift);
          if (!lift) this.retargeted.delete(id);
        },
        onFinish: (input, disposition) => this.finishRetargeted(input, disposition),
        onBrowserTake: id => this.retargeted.delete(id),
        onActiveChange: () => {
          this.protectPinch();
          this.syncListeners();
        },
      })
      : null;
    // A test may pass its own read; otherwise the one coarse-pointer gate,
    // followed as it changes.
    this.followsPointer = options.isPrimaryPointerCoarse == null;
    this.readPrimaryPointerCoarse =
      options.isPrimaryPointerCoarse ?? (() => isCoarsePointer(doc.defaultView));
  }

  private get touchInput(): GestureTouchInput | null {
    const view = this.document.defaultView;
    const available = this.installed ? this.usesTouchEvents : sendsTouchEvents(view);
    return available ? this.nativeTouchInput : null;
  }

  /** Native identifier, available when Touch Events drive the arena. */
  isTouchClaimed(identifier: number): boolean {
    return this.touchInput?.isClaimed(identifier) ?? false;
  }

  /** Keep the gesture arena off a temporarily held input surface. */
  addTouchGate(gate: (target: Node) => boolean): () => void {
    this.touchGates.add(gate);
    return () => { this.touchGates.delete(gate); };
  }

  fingersDown(): number {
    return this.fingerTargets.length;
  }

  onFingersChange(listener: () => void): () => void {
    this.fingerListeners.add(listener);
    return () => { this.fingerListeners.delete(listener); };
  }

  isFingerDownIn(node: Node): boolean {
    return this.fingerTargets.some(target => containsAlongFlatTree(node, target));
  }

  isPenDownIn(node: Node): boolean {
    return this.arena.touches.some(touch => touch.pointerType === 'pen' &&
      touch.phase !== 'ended' && touch.phase !== 'cancelled' &&
      isNode(touch.target) && containsAlongFlatTree(node, touch.target));
  }

  lastPenLiftIn(node: Node): number {
    const lift = this.lastPenLift;
    return lift && containsAlongFlatTree(node, lift.target) ? lift.time : Number.NEGATIVE_INFINITY;
  }

  pointerIdOf(touch: GestureTouch | number): number | null {
    const id = typeof touch === 'number' ? touch : touch.id;
    const fingerPointer = this.touchInput?.pointerIdOf(id);
    if (fingerPointer != null) return fingerPointer;
    for (const [pointer, contact] of this.pointerIds) {
      if (contact === id) return pointer;
    }
    return null;
  }

  keepsPressBetween(target: unknown, boundary: Element): boolean {
    for (let node = isNode(target) ? target : null; node; node = parentAcrossShadow(node)) {
      if (isElementNode(node) && this.registry.get(node)?.consumers.some(consumer =>
        consumer.keepsTouch && consumer.isEnabled?.() !== false)) return true;
      if (node === boundary) break;
    }
    return false;
  }

  /** The scroll event after an autoscroll write is not a browser gesture. */
  ownScroll(node: Node): void {
    const view = this.document.defaultView;
    if (!view) return;
    this.ownScrollFrames.get(node)?.();
    let inner: number | undefined;
    const outer = view.requestAnimationFrame(() => {
      inner = view.requestAnimationFrame(() => this.ownScrollFrames.delete(node));
    });
    this.ownScrollFrames.set(node, () => {
      view.cancelAnimationFrame(outer);
      if (inner != null) view.cancelAnimationFrame(inner);
    });
  }

  isOwnScroll(node: Node): boolean {
    return this.ownScrollFrames.has(node);
  }

  /** Whether a press in this scroller just stopped a finger-driven scroll. */
  isScrollBraking(node: Node, window: number = UIKIT_PRESS.scrollBrake.value): boolean {
    const last = this.lastScroll;
    return last != null && this.arena.now() - last.time < window &&
      containsAlongFlatTree(last.scroller, node);
  }

  /** Coordinate fallback on touchscreens where only Pointer Events drive the arena. */
  isTouchClaimedFrom(x: number, y: number): boolean {
    for (const id of this.pointerIds.values()) {
      const contact = this.arena.getTouch(id);
      if (contact && contact.pointerType !== 'mouse' &&
          Math.abs(contact.startX - x) <= 2 && Math.abs(contact.startY - y) <= 2 &&
          this.arena.isClaimed(id)) return true;
    }
    return false;
  }

  /** @internal Hook for tests/consumers; the arena calls it through a setter. */
  onDeferredClick: ((touch: unknown, allowed: boolean) => void) | null = null;
  private readonly optionsOnDeferredClick = (
    touch: unknown,
    allowed: boolean,
  ): void => {
    this.onDeferredClick?.(touch, allowed);
  };

  // --- Attachments -----------------------------------------------------------

  /**
   * Attach `recognizer` to `element`. The returned function detaches it,
   * cancelling a gesture in flight, as UIKit does when a view leaves the
   * window.
   */
  attach(
    element: Element,
    recognizer: GestureRecognizer,
    options: AttachOptions = {},
  ): () => void {
    const registration = this.registrationFor(element);
    if (options.manageStyle === false) registration.unstyled.add(recognizer);
    recognizer.view = element;
    registration.recognizers.push(recognizer);
    const edgePan = asScreenEdgePan(recognizer);
    recognizer.onEnabledChange = () => {
      if (edgePan?.isEnabled) edgePan.layoutChanged();
      this.refresh(element, registration);
      this.wheelInput.takerChanged(recognizer);
      if (edgePan) this.syncLayoutWatch();
      this.syncListeners();
    };
    if (edgePan) {
      edgePan.onTouchBehaviorChange = () => {
        this.refresh(element, registration);
        this.syncLayoutWatch();
      };
      edgePan.layoutChanged();
      this.syncLayoutWatch();
    }
    this.refresh(element, registration);
    this.syncListeners();
    return () => {
      recognizer.onEnabledChange = null;
      if (edgePan) edgePan.onTouchBehaviorChange = null;
      const index = registration.recognizers.indexOf(recognizer);
      if (index >= 0) {
        registration.recognizers.splice(index, 1);
      }
      registration.unstyled.delete(recognizer);
      // A recognizer whose view goes away mid-gesture is cancelled, as in
      // UIKit when a view leaves the window.
      if (recognizer.state !== 'possible' || recognizer.isInvolved()) {
        recognizer.cancel();
      }
      this.wheelInput.takerChanged(recognizer);
      this.refresh(element, registration);
      this.cleanup(element, registration);
      if (edgePan) this.syncLayoutWatch();
      this.uninstallIfIdle();
    };
  }

  /** Attach a view-level press consumer (a press tracker's element). */
  attachConsumer(element: Element, consumer: TouchConsumer): () => void {
    const registration = this.registrationFor(element);
    registration.consumers.push(consumer);
    this.refresh(element, registration);
    this.syncListeners();
    return () => {
      const index = registration.consumers.indexOf(consumer);
      if (index >= 0) {
        registration.consumers.splice(index, 1);
      }
      this.refresh(element, registration);
      this.cleanup(element, registration);
      this.uninstallIfIdle();
    };
  }

  /** Re-read an element's recognizers (after `isEnabled` changed). */
  update(element: Element): void {
    const registration = this.registry.get(element);
    if (registration != null) {
      for (const recognizer of registration.recognizers) asScreenEdgePan(recognizer)?.layoutChanged();
      this.refresh(element, registration);
      this.syncListeners();
    }
  }

  /** A screen-edge pan's touch-action changes when its edge band moves. */
  private syncLayoutWatch(): void {
    const wanted = new Set<Element>();
    for (const [element, registration] of this.registry) {
      for (const recognizer of registration.recognizers) {
        const pan = asScreenEdgePan(recognizer);
        if (!pan?.isEnabled) continue;
        wanted.add(element);
        if (pan.watchesViewport) wanted.add(this.document.documentElement);
      }
    }
    if (wanted.size === 0) {
      this.layoutObserver?.disconnect();
      this.layoutObserver = null;
      this.layoutWatched.clear();
      return;
    }
    const view = this.document.defaultView;
    if (!view || typeof view.ResizeObserver !== 'function') return;
    this.layoutObserver ??= new view.ResizeObserver(this.onLayoutChange);
    for (const element of this.layoutWatched) {
      if (wanted.has(element)) continue;
      this.layoutObserver.unobserve(element);
      this.layoutWatched.delete(element);
    }
    for (const element of wanted) {
      if (this.layoutWatched.has(element)) continue;
      this.layoutWatched.add(element);
      this.layoutObserver.observe(element);
    }
  }

  private readonly onLayoutChange = (): void => {
    for (const registration of this.registry.values()) {
      for (const recognizer of registration.recognizers) {
        if (recognizer.isEnabled) asScreenEdgePan(recognizer)?.layoutChanged();
      }
    }
  };

  /**
   * Keep the host's listeners installed while a caller holds it even with no
   * attachment (a layer's consumer that comes and goes). Returns the release.
   */
  retain(): () => void {
    this.retainCount += 1;
    // A watch is not an attach: no warning where the pointer is fine.
    this.watchPointer();
    this.syncListeners();
    let released = false;
    return () => {
      if (released) {
        return;
      }
      released = true;
      this.retainCount -= 1;
      this.uninstallIfIdle();
    };
  }

  /** How many elements are attached (tests). */
  get attachmentCount(): number {
    return this.registry.size;
  }

  // --- Registry plumbing -----------------------------------------------------

  private registrationFor(element: Element): Registration {
    this.watchPointer();
    let registration = this.registry.get(element);
    if (registration == null) {
      registration = {
        recognizers: [],
        consumers: [],
        unstyled: new Set(),
        blocksTouchMove: false,
        listensForWheel: false,
      };
      this.registry.set(element, registration);
      // A control can keep a press from reaching an ancestor, as picker
      // wheels do inside sheets. Arm that press before its bubble handlers.
      // Where the primary pointer is fine this one passive listener is also
      // the element's arming wire (FR24): the page's listeners come at the
      // press it hears.
      element.addEventListener('pointerdown', this.onElementPointerDown, {
        capture: true,
        passive: true,
      });
    }
    return registration;
  }

  /**
   * A press on a registered element, heard in its capture phase. Where the
   * host's page listeners are installed this only hands the press on (the
   * window's capture phase already took it; takeEvent dedupes). Where they
   * are not and the primary pointer is fine, a press on an element with an
   * enabled recognizer or press consumer arms the host: the page's
   * listeners install for this press and go once it ends (`spec:AST-094`
   * FR24, FR43). Coarse-and-not-installed means nothing enabled is attached,
   * so the press is not the host's.
   */
  private readonly onElementPointerDown = (event: Event): void => {
    const press = event as PointerEvent;
    if (!this.installed) {
      if (this.isCoarse) {
        return;
      }
      const element = event.currentTarget;
      const registration = isElementNode(element) ? this.registry.get(element) : undefined;
      const usable = registration != null && (
        registration.consumers.some(consumer => consumer.isEnabled?.() !== false) ||
        registration.recognizers.some(recognizer =>
          recognizer.isEnabled &&
          // One that takes only scroll input has no press to arm.
          (recognizer.allowedPointerTypes == null || recognizer.allowedPointerTypes.size > 0))
      );
      if (!usable) {
        return;
      }
      const type = press.pointerType;
      if (type !== 'touch' && type !== 'pen' && type !== 'mouse') {
        return;
      }
      // A finger, a pen or a mouse's primary button: a right click, a pen's
      // barrel button and a macOS ctrl-click start no press.
      if (type !== 'touch' && (press.button !== 0 ||
          (type === 'mouse' && press.ctrlKey && isApplePlatform()))) {
        return;
      }
      this.isArmedPress = true;
      this.syncKeptPresses();
      this.syncListeners();
    }
    this.onPointerDown(press);
  };

  private refresh(element: Element, registration: Registration): void {
    const active = registration.recognizers.filter(
      recognizer => recognizer.isEnabled,
    );
    this.applyTouchAction(element, registration);
    // A kept press needs the blocking `touchmove` only while a press is
    // held: a phone's before every touch (Safari honours a blocking listener
    // only when registered before the touch began), a fine pointer's only
    // during an armed press, whose `pointerdown` comes before the touch it
    // brings (`spec:AST-094` FR24).
    const needsBlocking = active.some(recognizer =>
      (!this.touchInput && claimsWhileMoving(recognizer)) ||
      (recognizer.claimsTouches && recognizer.allowedPointerTypes?.has('pen') === true),
    ) || (!this.touchInput && registration.consumers.some(consumer =>
      consumer.keepsTouch && consumer.isEnabled?.() !== false,
    ) && (this.isCoarse || this.isArmedPress));
    if (needsBlocking !== registration.blocksTouchMove) {
      registration.blocksTouchMove = needsBlocking;
      if (needsBlocking) {
        element.addEventListener('touchmove', this.onBlockingTouchMove, {passive: false});
      } else {
        element.removeEventListener('touchmove', this.onBlockingTouchMove);
      }
    }
    const takesWheel = active.some(canTakeWheel);
    if (takesWheel !== registration.listensForWheel) {
      registration.listensForWheel = takesWheel;
      if (takesWheel) {
        element.addEventListener('wheel', this.wheelInput.onWheel, {passive: false});
      } else {
        element.removeEventListener('wheel', this.wheelInput.onWheel);
      }
    }
  }

  private managedTouchAction(registration: Registration | undefined): string | null {
    if (!registration) return null;
    const styled = registration.recognizers.filter(recognizer =>
      recognizer.isEnabled && !registration.unstyled.has(recognizer));
    const derived = styled.length > 0 ? deriveTouchAction(styled) : null;
    const keepsTouch = registration.consumers.some(consumer => consumer.keepsTouch && consumer.isEnabled?.() !== false);
    return derived ?? (keepsTouch ? 'manipulation' : null);
  }

  private applyTouchAction(element: Element, registration: Registration, fromRead = false): void {
    const derived = this.managedTouchAction(registration);
    if (!isHTMLElementNode(element)) {
      if (derived == null) unmarkTouchAction(element);
      else markTouchAction(element, derived);
      return;
    }
    const {style} = element;
    const current = style.getPropertyValue(TOUCH_ACTION);
    const currentPriority = style.getPropertyPriority(TOUCH_ACTION);
    if (registration.inlineTouchAction && (current !== registration.inlineTouchAction.written ||
      currentPriority !== registration.inlineTouchAction.priority)) registration.inlineTouchAction = undefined;
    const inline = registration.inlineTouchAction?.value ?? current;
    if (derived == null) {
      unmarkTouchAction(element);
      this.pendingTouchActionReads.delete(element);
      registration.authorTouchAction = undefined;
      this.restoreInlineTouchAction(element, registration);
      return;
    }
    if (inline !== '' && !CSS_WIDE_KEYWORDS.has(inline.trim().toLowerCase())) {
      unmarkTouchAction(element);
      this.pendingTouchActionReads.delete(element);
      registration.authorTouchAction = undefined;
      this.writeInlineTouchAction(element, registration, intersectTouchAction(derived, inline));
      return;
    }
    if (!markTouchAction(element, derived)) {
      this.restoreInlineTouchAction(element, registration);
      if (!fromRead) this.queueTouchActionRead(element);
      return;
    }
    const read = registration.authorTouchAction;
    if (read?.derived !== derived) {
      this.restoreInlineTouchAction(element, registration);
      if (!fromRead) this.queueTouchActionRead(element);
      return;
    }
    const compatible = read.value == null ? null : intersectTouchAction(derived, read.value);
    if (compatible == null || compatible === read.value) {
      this.restoreInlineTouchAction(element, registration);
    } else {
      this.writeInlineTouchAction(element, registration, compatible);
    }
  }

  private writeInlineTouchAction(element: HTMLElement, registration: Registration, value: string): void {
    const {style} = element;
    const original = registration.inlineTouchAction ?? {
      value: style.getPropertyValue(TOUCH_ACTION),
      priority: style.getPropertyPriority(TOUCH_ACTION),
      written: value,
    };
    if (original.value === value) {
      this.restoreInlineTouchAction(element, registration);
      return;
    }
    style.setProperty(TOUCH_ACTION, value, original.priority);
    registration.inlineTouchAction = {...original, written: style.getPropertyValue(TOUCH_ACTION)};
  }

  private restoreInlineTouchAction(element: HTMLElement, registration: Registration): void {
    const inline = registration.inlineTouchAction;
    if (!inline) return;
    registration.inlineTouchAction = undefined;
    if (inline.value) element.style.setProperty(TOUCH_ACTION, inline.value, inline.priority);
    else element.style.removeProperty(TOUCH_ACTION);
  }

  /** Read author rules once before painting, then write the intersection. */
  private queueTouchActionRead(element: HTMLElement): void {
    const view = this.document.defaultView;
    if (!view || typeof view.requestAnimationFrame !== 'function') return;
    this.pendingTouchActionReads.add(element);
    if (this.touchActionFrame != null) return;
    this.touchActionFrame = view.requestAnimationFrame(() => {
      this.touchActionFrame = undefined;
      const pending = [...this.pendingTouchActionReads];
      this.pendingTouchActionReads.clear();
      for (const candidate of pending) {
        const registration = this.registry.get(candidate);
        const derived = candidate.getAttribute(TOUCH_ACTION_ATTRIBUTE);
        if (registration && candidate.isConnected && derived != null) {
          const inForce = view.getComputedStyle(candidate).getPropertyValue(TOUCH_ACTION) || 'auto';
          registration.authorTouchAction = {derived, value: inForce === derived ? null : inForce};
        }
      }
      for (const candidate of pending) {
        const registration = this.registry.get(candidate);
        if (registration) this.applyTouchAction(candidate, registration, true);
      }
    });
  }

  private cleanup(element: Element, registration: Registration): void {
    if (
      registration.recognizers.length === 0 &&
      registration.consumers.length === 0
    ) {
      unmarkTouchAction(element);
      this.registry.delete(element);
      element.removeEventListener('pointerdown', this.onElementPointerDown, true);
    }
  }

  /** Whether anything attached could take input. */
  private needsInput(): boolean {
    return this.registry.size > 0 || this.retainCount > 0;
  }

  /**
   * Whether the page's listeners should be on (`spec:AST-094` FR19, FR24,
   * FR43): where the primary pointer is coarse, while an enabled recognizer
   * or press consumer is attached (or a retainer holds the host); where it
   * is fine, only while a press an element armed is held.
   */
  private shouldListen(): boolean {
    if (!this.needsInput()) {
      return false;
    }
    // A retainer (a finger-scroll watch) listens only where the pointer is
    // coarse: it follows a finger's scroll, which a fine pointer's page
    // leaves to the browser (FR24).
    if (this.isCoarse && this.retainCount > 0) {
      return true;
    }
    let isUsed = false;
    for (const registration of this.registry.values()) {
      if (
        registration.consumers.some(consumer => consumer.isEnabled?.() !== false) ||
        registration.recognizers.some(recognizer => recognizer.isEnabled)
      ) {
        isUsed = true;
        break;
      }
    }
    return isUsed && (this.isCoarse || this.isArmedPress);
  }

  /** Read the primary pointer, and follow it while anything is attached. */
  private watchPointer(): void {
    if (this.stopWatchingPointer != null) {
      return;
    }
    this.isCoarse = this.readPrimaryPointerCoarse();
    this.stopWatchingPointer = this.followsPointer
      ? watchCoarsePointer(this.document.defaultView, isCoarse => this.pointerChanged(isCoarse))
      : () => {};
  }

  /**
   * The primary pointer turned coarse or fine (a tablet docking a mouse):
   * install or remove everything, as if each attach happened now.
   */
  private pointerChanged(isCoarse: boolean): void {
    if (isCoarse === this.isCoarse) {
      return;
    }
    this.isCoarse = isCoarse;
    if (!isCoarse) {
      this.cancelAll();
    }
    for (const [element, registration] of this.registry) {
      this.refresh(element, registration);
    }
    this.syncListeners();
  }

  /** A kept press's blocking `touchmove` follows the armed press. */
  private syncKeptPresses(): void {
    for (const [element, registration] of this.registry) {
      if (registration.consumers.some(consumer => consumer.keepsTouch != null)) {
        this.refresh(element, registration);
      }
    }
  }

  /**
   * After a contact ends: an armed press that is over stops listening. A
   * contact the lost focus cancelled still owes its lift, so the press is
   * not over until that lift comes. A lift the page never hears ends it at
   * the next press, or at a cancel.
   */
  private releaseArmedPress(): void {
    if (!this.isArmedPress) {
      return;
    }
    queueMicrotask(() => {
      if (
        this.isArmedPress &&
        this.arena.touches.length === 0 &&
        this.cancelledPointers.size === 0
      ) {
        this.isArmedPress = false;
        this.syncKeptPresses();
        this.syncListeners();
      }
    });
  }

  /** With nothing attached, stop following the pointer and let the host's notes go. */
  private uninstallIfIdle(): void {
    this.syncListeners();
    if (this.registry.size === 0 && this.retainCount === 0) {
      this.stopWatchingPointer?.();
      this.stopWatchingPointer = null;
      this.releaseWhenIdle();
    }
  }

  /**
   * In the microtask after the last detach, unless something attached again
   * in the same task (a component that remounts mid-press keeps its notes):
   * no selection note outlives the host's last attachment (`spec:AST-094`
   * FR24).
   */
  private releaseWhenIdle(): void {
    queueMicrotask(() => {
      if (this.registry.size > 0 || this.retainCount > 0) {
        return;
      }
      this.pressSelections.clear();
      this.selectingContacts.clear();
    });
  }

  private syncListeners(): void {
    const wanted = this.shouldListen();
    if (wanted === this.installed) {
      return;
    }
    this.installed = wanted;
    const doc = this.document;
    const add = (type: string, listener: EventListener, options?: AddEventListenerOptions) =>
      doc.addEventListener(type, listener, options);
    const remove = (type: string, listener: EventListener) =>
      doc.removeEventListener(type, listener);
    const view = doc.defaultView;
    if (wanted) {
      this.usesTouchEvents = this.nativeTouchInput != null && sendsTouchEvents(view);
      add('pointerdown', this.preflightPointer as EventListener, {capture: true, passive: false});
      add('pointerdown', this.onPointerDown as EventListener, {passive: true});
      add('visibilitychange', this.onVisibilityChange as EventListener);
      view?.addEventListener('blur', this.onBlur);
      if (view) {
        this.inputUnsubscribers = [
          subscribeInput(view, 'pointerdown', this.onWindowPointerDown),
          subscribeInput(view, 'pointermove', this.onPointerMove),
          subscribeInput(view, 'pointerup', this.onWindowPointerUp),
          subscribeInput(view, 'pointercancel', this.onWindowPointerCancel),
          subscribeInput(view, 'scroll', this.onScroll),
          subscribeInput(view, 'contextmenu', this.onContextMenu, {cancels: true}),
        ];
        this.touchInput?.listen();
      } else {
        add('pointermove', this.onPointerMove as EventListener, {passive: true});
        add('pointerup', this.onPointerUp as EventListener, {passive: true});
        add('pointercancel', this.onPointerCancel as EventListener, {passive: true});
      }
    } else {
      // Unheard from here on: a contact in flight is cancelled, as upstream's
      // uninstall cancels everything — its recognizers are gone or the press
      // is over, so nothing may keep deciding on it.
      if (this.pointerIds.size > 0 || this.touchInput?.isActive === true) {
        this.cancelAll();
      }
      doc.removeEventListener('pointerdown', this.preflightPointer as EventListener, true);
      remove('pointerdown', this.onPointerDown as EventListener);
      if (!view) {
        remove('pointermove', this.onPointerMove as EventListener);
        remove('pointerup', this.onPointerUp as EventListener);
        remove('pointercancel', this.onPointerCancel as EventListener);
      }
      remove('visibilitychange', this.onVisibilityChange as EventListener);
      view?.removeEventListener('blur', this.onBlur);
      this.nativeTouchInput?.stop();
      this.usesTouchEvents = false;
      for (const unsubscribe of this.inputUnsubscribers.splice(0)) unsubscribe();
      if (this.touchActionFrame != null) view?.cancelAnimationFrame(this.touchActionFrame);
      this.touchActionFrame = undefined;
      this.pendingTouchActionReads.clear();
      for (const release of [...this.dragHolds]) release({isCancel: true});
      this.lastTouch = undefined;
      this.lastScroll = undefined;
      this.cancelledPointers.clear();
      this.pointerFingerTargets.clear();
      if (this.fingerTargets.length > 0) this.reportFingers([]);
    }
  }

  // --- Hit path --------------------------------------------------------------

  private participantsAt(target: unknown): {
    recognizers: GestureRecognizer[];
    consumer: TouchConsumer | null;
    consumerElement: Element | null;
  } {
    const recognizers: GestureRecognizer[] = [];
    let consumer: TouchConsumer | null = null;
    let consumerElement: Element | null = null;
    for (
      let node: Node | null = isNode(target) ? target : null;
      node != null;
      node = parentAcrossShadow(node)
    ) {
      if (!isElementNode(node)) {
        continue;
      }
      const registration = this.registry.get(node);
      if (registration == null) {
        continue;
      }
      recognizers.push(...registration.recognizers);
      if (consumer == null && registration.consumers.length > 0) {
        const found = registration.consumers.find(
          candidate => candidate.isEnabled?.() !== false,
        );
        if (found != null) {
          consumer = found;
          consumerElement = node;
        }
      }
    }
    return {recognizers, consumer, consumerElement};
  }

  private hitTestsLayout(): boolean {
    if (this.presentedHitTesting === 'always') return true;
    if (this.presentedHitTesting === 'never') return false;
    const navigator = this.document.defaultView?.navigator;
    if (!navigator) return false;
    const {userAgent, platform, maxTouchPoints} = navigator;
    return /AppleWebKit/.test(userAgent) && !/CriOS|FxiOS|EdgiOS/.test(userAgent) &&
      (/iPad|iPhone|iPod/.test(userAgent) || platform === 'MacIntel' && maxTouchPoints > 1);
  }

  /** The live hit box on engines that retain an animation's initial transform. */
  /**
   * The live hit box on engines that retain an animation's initial transform.
   * Edges match upstream exactly (`usePressTracker`'s `getBounds` reads it as
   * `PressBounds`); width and height ride along as derived properties so
   * hit-testing consumers can read the same adjusted box either way.
   */
  presentedRect(element: Element): {
    left: number; top: number; right: number; bottom: number; width: number; height: number;
  } {
    const box = element.getBoundingClientRect();
    const {x, y} = this.hitTestsLayout() ? presentedOffsetOf(element) : {x: 0, y: 0};
    const left = box.left + x;
    const top = box.top + y;
    const right = box.right + x;
    const bottom = box.bottom + y;
    return {left, top, right, bottom, width: right - left, height: bottom - top};
  }

  private drawnAt(x: number, y: number): Element | null {
    let element = this.document.elementFromPoint?.(x, y) ?? null;
    while (element?.shadowRoot) {
      const inner = element.shadowRoot.elementFromPoint?.(x, y);
      if (!inner || inner === element) break;
      element = inner;
    }
    return element;
  }

  private presentedTarget(native: EventTarget | null, x: number, y: number, time: number): EventTarget | null {
    if (!this.hitTestsLayout()) return native;
    const movers = presentedElements().filter(element => {
      if (!element.isConnected || element.ownerDocument !== this.document) return false;
      const offset = presentedOffsetOf(element);
      return Math.abs(offset.x) >= 0.5 || Math.abs(offset.y) >= 0.5;
    });
    if (movers.length === 0) return native;
    resolvePresented(movers);
    let hit = this.drawnAt(x, y);
    const age = (this.document.defaultView?.performance.now() ?? time) - time;
    if (age > 0 && age < 1000) {
      const under = hit ? movers.find(element => onBranch(element, hit)) : undefined;
      let previous: Element | null = null;
      for (const mover of movers) {
        const {x: dx, y: dy} = presentedOffsetOf(mover, time);
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
        const there = this.drawnAt(x - dx, y - dy);
        if (there && onBranch(mover, there)) {
          previous = there;
          break;
        }
      }
      if (previous) hit = previous;
      else if (under) {
        const {x: dx, y: dy} = presentedOffsetOf(under, time);
        if (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5) {
          hit = this.document.elementsFromPoint?.(x, y).find(element =>
            !movers.some(mover => onBranch(mover, element)),
          ) ?? null;
        }
      }
    }
    return hit && movers.some(mover => onBranch(mover, hit) || onBranch(mover, native)) ? hit : native;
  }

  private readonly preflightPointer = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen' || this.pointerIds.has(event.pointerId)) return;
    if (event.pointerType === 'touch' && this.touchInput) return;
    const original = event.composedPath()[0] ?? event.target;
    if (this.isTouchGated(original)) return;
    const target = this.presentedTarget(original, event.clientX, event.clientY, this.eventTime(event));
    if (target !== original && isElementNode(target) && !this.isTouchGated(target)) {
      this.beginPointer(event, target, true);
      // The original DOM target is the same stale box that needed correction.
      event.stopImmediatePropagation();
    }
  };

  private prepareTouchContact(place: ContactPlace, time: number, eventTime: number): ArenaBeganInput | TouchBeganInput | null {
    const {target: native, x, y} = place;
    if (this.isTouchGated(native)) return null;
    const target = this.presentedTarget(native, x, y, eventTime);
    if (this.isTouchGated(target)) return null;
    const {recognizers, consumer} = this.participantsAt(target);
    const input: TouchBeganInput = {id: this.nextId++, x, y, time, pointerType: 'touch', target};
    if (recognizers.length === 0 && consumer == null) return input;
    if (target !== native && isElementNode(target)) this.retargeted.set(input.id, {target, x, y});
    return {...input, scroll: createNativeScrollProbe(target), recognizers, consumer};
  }

  private finishRetargeted(input: TouchInput, disposition: ClickDisposition | undefined): boolean {
    const contact = this.retargeted.get(input.id);
    this.retargeted.delete(input.id);
    if (!contact || disposition !== 'allow' ||
        Math.hypot(input.x - contact.x, input.y - contact.y) > UIKIT_TAP.allowableMovement.value) return false;
    return this.dispatchClick(contact.target, input.x, input.y, true);
  }

  private dispatchClick(target: unknown, x: number, y: number, focuses = false): boolean {
    const view = this.document.defaultView;
    if (!view || !isElementNode(target) || !target.isConnected || this.isTouchGated(target)) return false;
    if (focuses && target.matches('input, textarea, select, [contenteditable]')) (target as HTMLElement).focus();
    const click = new view.MouseEvent('click', {
      bubbles: true, cancelable: true, composed: true, detail: 1,
      clientX: x, clientY: y,
    });
    withoutClickGuard(() => target.dispatchEvent(click));
    return true;
  }

  private isTouchGated(target: unknown): boolean {
    return isNode(target) && (holdsTouch(target) || isInputShield(target) ||
      [...this.touchGates].some(gate => gate(target)));
  }

  private reportFingers(targets: Node[]): void {
    this.fingerTargets = targets;
    for (const listener of [...this.fingerListeners]) listener();
  }

  private readonly noteFingersDown = (event: TouchEvent): void => {
    const targets = Array.from(event.touches)
      .filter(touch => !isTouchStylus(touch))
      .map(touch => touch.target === event.target ? event.composedPath()[0] ?? touch.target : touch.target)
      .filter(isNode);
    this.reportFingers(targets);
  };

  private readonly notePointerFinger = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') return;
    const target = event.composedPath()[0] ?? event.target;
    if (event.type === 'pointerdown') {
      if (isNode(target)) this.pointerFingerTargets.set(event.pointerId, target);
    } else {
      this.pointerFingerTargets.delete(event.pointerId);
    }
    if (event.type !== 'pointercancel') this.noteRecentTouch(target, this.eventTime(event));
    this.reportFingers([...this.pointerFingerTargets.values()]);
    if (event.type === 'pointerdown') this.protectPinch();
  };

  private readonly onWindowPointerDown = (event: PointerEvent): void => {
    const {pointerType, pointerId} = event;
    if (pointerType !== 'touch' && pointerType !== 'pen' && pointerType !== 'mouse') return;
    const secondFinger = pointerType === 'touch' && event.isPrimary === false;
    for (const [cancelled, kind] of this.cancelledPointers) {
      if (cancelled === pointerId || !secondFinger || kind !== 'touch') this.cancelledPointers.delete(cancelled);
    }
    if (this.touchInput) {
      if (pointerType === 'touch') this.onPointerDown(event);
    } else {
      this.notePointerFinger(event);
    }
  };

  private readonly onWindowPointerUp = (event: PointerEvent): void => {
    this.releaseArmedPress();
    if (!this.touchInput) this.notePointerFinger(event);
    this.onPointerUp(event);
  };

  private readonly onWindowPointerCancel = (event: PointerEvent): void => {
    this.releaseArmedPress();
    if (!this.touchInput) this.notePointerFinger(event);
    this.onPointerCancel(event);
  };

  private noteRecentTouch(target: EventTarget | null, time: number): void {
    if (isNode(target)) this.lastTouch = {target, time};
  }

  /** A one-finger pan cannot take two fingers away from browser zoom. */
  private protectPinch(): void {
    if (this.fingerTargets.length < 2) return;
    if (this.arena.touches.some(touch => touch.pointerType === 'touch' && this.arena.isClaimed(touch.id))) return;
    for (const recognizer of [...this.arena.involvedRecognizers]) {
      if (isPan(recognizer) && recognizer.state === 'possible' &&
        recognizer.maximumNumberOfTouches === 1 && recognizer.trackedTouches.length > 0 &&
        recognizer.trackedTouches.every(touch => touch.pointerType === 'touch')) recognizer.cancel();
    }
  }

  private readonly onBlockingTouchMove: EventListener = event => {
    if (!event.cancelable || event.defaultPrevented) return;
    const move = event as TouchEvent;
    for (const touch of Array.from(move.changedTouches)) {
      if (isTouchStylus(touch)) {
        if (this.arena.touches.some(contact => contact.pointerType === 'pen' &&
          contact.phase !== 'ended' && contact.phase !== 'cancelled' && this.arena.isClaimed(contact.id))) {
          event.preventDefault();
          return;
        }
      } else if (!this.touchInput) {
        const place = placeOf(event, touch);
        if (!isNode(place.target)) continue;
        let nearest: GestureTouch | undefined;
        let distance = Number.POSITIVE_INFINITY;
        for (const contact of this.arena.touches) {
          const {target} = contact;
          if (contact.pointerType !== 'touch' || contact.phase === 'ended' || contact.phase === 'cancelled' ||
              !isNode(target) || (!containsAlongFlatTree(target, place.target) &&
                !containsAlongFlatTree(place.target, target))) continue;
          const movement = Math.hypot(contact.x - place.x, contact.y - place.y);
          if (movement < distance) {
            nearest = contact;
            distance = movement;
          }
        }
        if (nearest && keepsTouchMove(this.arena, nearest.id, move.touches.length)) {
          event.preventDefault();
          return;
        }
      }
    }
  };

  private readonly onContextMenu = (event: MouseEvent): void => {
    if (this.arena.touches.some(touch => this.arena.isClaimed(touch.id) ||
        this.arena.consumerOf(touch.id)?.holdsContextMenu?.(touch.id))) event.preventDefault();
  };

  private readonly onScroll = (event: Event): void => {
    const scroller = event.composedPath()[0] ?? event.target;
    if (!isNode(scroller) || this.isOwnScroll(scroller)) return;
    const time = this.eventTime(event);
    const last = this.lastTouch;
    if (last && time - last.time < UIKIT_PRESS.momentumMemory.value &&
      containsAlongFlatTree(scroller, last.target)) this.lastScroll = {scroller, time};
    const taken = this.arena.touches.filter(touch =>
      touch.pointerType === 'touch' && !touch.takenByBrowser &&
      touch.phase !== 'ended' && touch.phase !== 'cancelled' && !this.arena.isClaimed(touch.id) &&
      isNode(touch.target) && containsAlongFlatTree(scroller, touch.target) &&
      Math.hypot(touch.x - touch.startX, touch.y - touch.startY) >= UIKIT_PRESS.slop.value,
    ).map(touch => touch.id);
    if (taken.length === 0) return;
    for (const id of taken) this.retargeted.delete(id);
    this.arena.browserTookOver(taken, time);
  };

  // --- Pointer input ---------------------------------------------------------

  private eventTime(event: {timeStamp: number}): number {
    let time = event.timeStamp;
    // Some engines and DOM emulators stamp events in epoch milliseconds.
    if (time > 1e12) {
      time -= this.document.defaultView?.performance.timeOrigin ?? Date.now();
    }
    return time;
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' && this.touchInput) {
      if (this.takeEvent(event)) this.touchInput.pointerDown(event);
      return;
    }
    this.beginPointer(event, event.composedPath()[0] ?? event.target);
  };

  private beginPointer(event: PointerEvent, target: EventTarget | null, wasRetargeted = false): void {
    if (!this.takeEvent(event)) {
      return;
    }
    // The same press can arrive from the window, an attached element and the
    // document. A duplicate delivery is not evidence of a missed mouse lift.
    this.endMissedMouseLift(event);
    const time = this.eventTime(event);
    this.wheelInput.end(time);
    const pointerType = event.pointerType as PointerKind;
    if (
      pointerType !== 'touch' &&
      pointerType !== 'pen' &&
      pointerType !== 'mouse'
    ) {
      return;
    }
    if (pointerType !== 'touch' && (event.button !== 0 ||
        (pointerType === 'mouse' && event.ctrlKey && isApplePlatform()))) {
      return;
    }
    if (this.pointerIds.has(event.pointerId)) {
      return;
    }
    if (pointerType === 'mouse' ? isNode(target) && holdsTouch(target) : this.isTouchGated(target)) return;
    const {recognizers, consumer} = this.participantsAt(target);
    if (recognizers.length === 0 && consumer == null && !wasRetargeted) {
      if (pointerType === 'touch') {
        this.arena.untrackedBegan({
          id: this.nextId++, x: event.clientX, y: event.clientY, time, pointerType, target,
        });
      }
      return;
    }
    const id = this.nextId++;
    this.pointerIds.set(event.pointerId, id);
    if (pointerType !== 'touch') this.pressSelections.set(id, selectionRangesOf(this.document.defaultView));
    if (wasRetargeted && isElementNode(target)) {
      this.retargeted.set(id, {target, x: event.clientX, y: event.clientY});
    }
    const input: ArenaBeganInput = {
      id,
      x: event.clientX,
      y: event.clientY,
      time,
      pointerType,
      target,
      scroll: createNativeScrollProbe(target),
      recognizers,
      consumer,
    };
    this.arena.began([input]);
    this.lockSelectionFor(id, this.arena.participantsOf(id), target, pointerType, this.arena.consumerOf(id));
    if (pointerType === 'touch') {
      this.protectPinch();
    } else if (!this.selectionLocks.has(id) && !this.claimHolds.has(id) &&
      startsOnSelectableText(this.document, event.clientX, event.clientY, event.composedPath()[0] ?? event.target)) {
      this.selectingContacts.add(id);
    }
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' && this.touchInput) {
      if (this.takeEvent(event)) this.touchInput.pointerMove(event, coalescedHistory(event, time => this.eventTime(time)));
      return;
    }
    if (this.endMissedMouseLift(event)) {
      return;
    }
    const id = this.pointerIds.get(event.pointerId);
    if (id == null) {
      return;
    }
    const time = this.eventTime(event);
    if (event.pointerType === 'pen') this.notePenDrift(id, event, time);
    this.arena.moved([
      {
        id,
        x: event.clientX,
        y: event.clientY,
        time,
        history: coalescedHistory(event, time => this.eventTime(time)),
      },
    ]);
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' && this.touchInput) {
      if (this.takeEvent(event)) this.touchInput.pointerUp(event);
      return;
    }
    const id = this.pointerIds.get(event.pointerId);
    if (id == null) {
      if (this.cancelledPointers.delete(event.pointerId)) {
        const takesLateMouse = event.pointerType === 'touch';
        armClickGuard(this.document, {takesLateMouse});
        if (takesLateMouse) this.notePointerLift(event, this.eventTime(event));
      }
      return;
    }
    this.pointerIds.delete(event.pointerId);
    const hold = this.unlockSelection(id);
    const lift = {id, x: event.clientX, y: event.clientY, time: this.eventTime(event)};
    if (event.pointerType === 'pen') this.notePenLift(id, lift.time);
    const disposition = this.arena.ended([lift]).get(id);
    hold?.keepLiftSelection();
    const replayed = this.finishRetargeted(lift, disposition);
    this.syncListeners();
    if (replayed || disposition === 'suppress' || disposition === 'defer') {
      armClickGuard(this.document, {takesLateMouse: event.pointerType === 'touch'});
      if (event.pointerType === 'touch') this.notePointerLift(event, lift.time);
    }
  };

  private readonly onPointerCancel = (event: PointerEvent): void => {
    this.cancelledPointers.delete(event.pointerId);
    if (event.pointerType === 'touch' && this.touchInput) {
      if (this.takeEvent(event)) this.touchInput.pointerCancel(event);
      return;
    }
    const id = this.pointerIds.get(event.pointerId);
    if (id == null) {
      return;
    }
    this.pointerIds.delete(event.pointerId);
    this.unlockSelection(id, true);
    this.retargeted.delete(id);
    const time = this.eventTime(event);
    if (event.pointerType === 'pen') this.notePenLift(id, time);
    this.arena.cancelled([id], time);
    this.syncListeners();
  };

  /**
   * In Chromium, a sandboxed frame can miss the `pointerup` of a button
   * released outside the window. The next mouse event shows the button up.
   */
  private endMissedMouseLift(event: PointerEvent): boolean {
    if (event.pointerType !== 'mouse') {
      return false;
    }
    const isNewPress = event.type === 'pointerdown';
    if (!isNewPress && (event.buttons & 1) !== 0) {
      return false;
    }
    const id = this.pointerIds.get(event.pointerId);
    const touch = id == null ? undefined : this.arena.getTouch(id);
    if (id == null || touch == null) {
      return false;
    }
    this.pointerIds.delete(event.pointerId);
    const hold = this.unlockSelection(id);
    this.retargeted.delete(id);
    this.arena.ended([
      {id, x: touch.x, y: touch.y, time: this.eventTime(event)},
    ]);
    hold?.keepLiftSelection();
    this.syncListeners();
    return true;
  }

  private notePenDrift(id: number, event: PointerEvent, time: number): void {
    const touch = this.arena.getTouch(id);
    if (touch && time - touch.startTime < UIKIT_LONG_PRESS.minimumPressDuration.value &&
      Math.hypot(event.clientX - touch.startX, event.clientY - touch.startY) >
        UIKIT_LONG_PRESS.allowableMovement.value) this.driftedPens.add(id);
  }

  private notePenLift(id: number, time: number): void {
    const touch = this.arena.getTouch(id);
    const drifted = this.driftedPens.delete(id);
    if (!drifted && touch && isNode(touch.target) &&
      time - touch.startTime >= UIKIT_LONG_PRESS.minimumPressDuration.value) {
      this.lastPenLift = {target: touch.target, time};
    }
  }

  private notePointerLift(event: PointerEvent, time: number): void {
    const view = this.document.defaultView;
    if (!view) return;
    this.pointerLifts.push({...placeOf(event, event), time});
    if (this.pointerLifts.length > CLAIMED_LIFT_LIMIT) this.pointerLifts.shift();
    this.stopWatchingPointerLifts ??= subscribeInput(view, 'touchend', this.onPointerTouchEnd, {cancels: true});
    if (this.pointerLiftsTimer != null) view.clearTimeout(this.pointerLiftsTimer);
    this.pointerLiftsTimer = view.setTimeout(() => this.clearPointerLifts(), CLAIMED_LIFT_MS);
  }

  private readonly onPointerTouchEnd = (event: TouchEvent): void => {
    const time = this.eventTime(event);
    let claimed = false;
    for (const touch of Array.from(event.changedTouches)) {
      const place = placeOf(event, touch);
      const index = this.pointerLifts.findIndex(lift => time - lift.time <= CLAIMED_LIFT_MS && isSamePlace(lift, place));
      if (index >= 0) {
        this.pointerLifts.splice(index, 1);
        claimed = true;
      }
    }
    if (this.pointerLifts.length === 0) this.clearPointerLifts();
    if (claimed && event.cancelable) {
      event.preventDefault();
      if (event.defaultPrevented) markTouchEndCancelled();
    }
  };

  private clearPointerLifts(): void {
    this.pointerLifts.length = 0;
    this.stopWatchingPointerLifts?.();
    this.stopWatchingPointerLifts = undefined;
    if (this.pointerLiftsTimer != null) this.document.defaultView?.clearTimeout(this.pointerLiftsTimer);
    this.pointerLiftsTimer = undefined;
  }

  // --- Selection lock --------------------------------------------------------

  private lockSelectionFor(
    id: number,
    recognizers: ReadonlyArray<GestureRecognizer>,
    target: EventTarget | null,
    pointerType: PointerKind,
    consumer: TouchConsumer | null,
  ): void {
    if (pointerType === 'mouse') {
      return;
    }
    const groups = new Map<SelectionLock, Set<Element>>();
    const add = (lock: SelectionLock, element: Element) => {
      const elements = groups.get(lock) ?? new Set<Element>();
      elements.add(element);
      groups.set(lock, elements);
    };
    for (const recognizer of recognizers) {
      if (recognizer.selectionLock && recognizer.isEnabled && isElementNode(recognizer.view)) {
        add(recognizer.selectionLock, recognizer.view);
      }
    }
    if (consumer?.selectionLock != null) {
      const {consumerElement} = this.participantsAt(target);
      if (consumerElement) add(consumer.selectionLock, consumerElement);
    }
    if (groups.size > 0) {
      const releases = [...groups].map(([lock, elements]) => lock(elements, target));
      this.selectionLocks.set(id, () => {
        for (const release of releases) release();
      });
    }
  }

  private lockClaimedDrags(ids: ReadonlyArray<number>, claimer: GestureRecognizer): void {
    for (const id of ids) {
      if (this.claimHolds.has(id)) continue;
      const touch = this.arena.getTouch(id);
      if (!touch || touch.pointerType === 'touch' || touch.scrollType != null ||
        touch.phase === 'ended' || touch.phase === 'cancelled') continue;
      const elements = new Set<Element>();
      if (isElementNode(claimer.view)) elements.add(claimer.view);
      for (const recognizer of this.arena.participantsOf(id)) {
        if ((recognizer.state === 'began' || recognizer.state === 'changed') && isElementNode(recognizer.view)) {
          elements.add(recognizer.view);
        }
      }
      if (elements.size === 0) continue;
      const release = lockDragSelection(elements, this.document.defaultView, this.pressSelections.get(id) ?? [],
        () => { this.dragHolds.delete(release); });
      this.dragHolds.add(release);
      this.claimHolds.set(id, release);
    }
  }

  private releaseClaimedDrags(ids: ReadonlyArray<number>): void {
    for (const id of ids) {
      const hold = this.claimHolds.get(id);
      this.claimHolds.delete(id);
      hold?.({isCancel: true});
    }
  }

  private unlockSelection(id: number, isCancel = false): DragSelectionHold | undefined {
    const unlock = this.selectionLocks.get(id);
    const hold = this.claimHolds.get(id);
    this.selectionLocks.delete(id);
    this.claimHolds.delete(id);
    this.pressSelections.delete(id);
    this.selectingContacts.delete(id);
    unlock?.();
    hold?.({isCancel});
    return hold;
  }

  // --- Lifecycle -------------------------------------------------------------

  private readonly onVisibilityChange = (): void => {
    if (this.document.visibilityState === 'hidden') {
      this.cancelAll();
    }
  };

  private readonly onBlur = (): void => {
    this.cancelAll();
  };

  private cancelAll(): void {
    const ids = [...this.pointerIds.values(), ...(this.touchInput?.refuseActive() ?? []),
      ...this.wheelInput.dropDrivenWheel()];
    for (const [pointer, id] of this.pointerIds) {
      const kind = this.arena.getTouch(id)?.pointerType;
      if (kind === 'touch' || kind === 'pen') this.cancelledPointers.set(pointer, kind);
    }
    this.pointerIds.clear();
    this.driftedPens.clear();
    if (this.pointerFingerTargets.size > 0) {
      this.pointerFingerTargets.clear();
      this.reportFingers([]);
    }
    this.retargeted.clear();
    for (const id of ids) {
      this.unlockSelection(id, true);
    }
    for (const release of [...this.dragHolds]) release({isCancel: true});
    if (ids.length > 0) {
      this.arena.cancelled(
        ids,
        this.arena.now(),
      );
    }
    this.syncListeners();
  }

  private takeEvent(event: Event): boolean {
    if (this.processed.has(event)) {
      return false;
    }
    this.processed.add(event);
    return true;
  }
}

/** Coalesced positions since the previous event, oldest first. */
function coalescedHistory(
  event: PointerEvent,
  eventTime: (event: {timeStamp: number}) => number,
): {x: number; y: number; time: number}[] | undefined {
  const getCoalesced = (
    event as PointerEvent & {
      getCoalescedEvents?: () => PointerEvent[];
    }
  ).getCoalescedEvents;
  if (typeof getCoalesced !== 'function') {
    return undefined;
  }
  const events = getCoalesced.call(event);
  if (events.length < 2) {
    return undefined;
  }
  return events.slice(0, -1).map(coalesced => ({
    x: coalesced.clientX,
    y: coalesced.clientY,
    time: eventTime(coalesced),
  }));
}
