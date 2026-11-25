import {onScopeDispose, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {INTERACTIVE_SELECTOR, resolveHitTarget} from './hitArea';
import {LongPressGestureRecognizer} from './gestures/LongPressGestureRecognizer';
import {isActive} from './gestures/GestureRecognizer';
import {lockSelection} from './gestures/selectionLock';
import type {GestureTouch, PointerKind} from './gestures/types';
import {useGestureRecognizer} from './gestures/useGestureRecognizer';
import {UIKIT_PRESS} from '../motion/uikit/gestures';
import {createActionGroupTracker, DISABLED_SELECTOR, type ActionGroupTarget} from './actionGroupTracker';

export interface ActionGroupTrackingOptions {
  /** Selects the actions inside the tracked element. */
  itemSelector: string;
  /** Keeps only the actions this accepts among those `itemSelector` selects. */
  isItem?: (element: HTMLElement) => boolean;
  /** How long after touch-down the touched action highlights, ms. */
  highlightOnsetMs: number;
  /**
   * How far outside an action a finger keeps it highlighted, px. A mouse or a
   * pen hit-tests the actions' exact rects.
   */
  highlightExpansion: number;
  /**
   * Picks the action under a finger, in place of the flat expansion. It gets
   * the actions measured when the press begins, and their neighbours: the
   * disabled actions and the members the group does not track. A mouse or a
   * pen hit-tests the exact rects.
   */
  resolveTarget?: (
    x: number,
    y: number,
    targets: ReadonlyArray<ActionGroupTarget>,
    neighbours: ReadonlyArray<ActionGroupTarget>,
  ) => HTMLElement | null;
  /** Pointers that are tracked; others keep the browser's click. @default every pointer */
  pointerTypes?: ReadonlyArray<PointerKind>;
  /** A press this rejects is not tracked, and its click stays the browser's. */
  shouldTrack?: (touch: GestureTouch) => boolean;
  /** Off, nothing is attached and nothing is tracked. @default true */
  isEnabled?: boolean;
  /**
   * Let the gesture host write the group's `touch-action` and refuse a text
   * selection while a finger or a pen holds it.
   * @default true
   */
  manageStyle?: boolean;
  /** Runs the action under the finger at the lift. @default its own click */
  onActivate?: (item: HTMLElement) => void;
  /**
   * Paint the tracked action with the press attribute. Off, the group draws
   * its own highlight. @default true
   */
  paintsHighlight?: boolean;
  /** A press began at viewport (x, y) on `action` (null: none). */
  onPressBegin?: (x: number, y: number, action: HTMLElement | null) => void;
  /** The press moved to viewport (x, y), now on `action` (null: none). */
  onPressMove?: (x: number, y: number, action: HTMLElement | null) => void;
  /** The lift, before its action runs, with the tracked action (null: none). */
  onPressEnd?: (action: HTMLElement | null) => void;
  /**
   * The press ended with nothing acting: a cancel, a second finger, or
   * tracking turned off.
   */
  onPressCancel?: () => void;
}

const PRESS = UIKIT_PRESS;

const NO_TARGETS: ReadonlyArray<ActionGroupTarget> = [];

/**
 * The action under a finger: the nearest enabled action whose target, grown
 * toward 44 px, holds the point. A neighbour counts for nearness but
 * resolves to none. So nothing highlights over a disabled action, and no
 * grown target reaches into another member.
 */
export function resolveNearestAction(
  x: number,
  y: number,
  targets: ReadonlyArray<ActionGroupTarget>,
  neighbours: ReadonlyArray<ActionGroupTarget>,
): HTMLElement | null {
  const index = resolveHitTarget(
    x,
    y,
    neighbours.length === 0 ? targets : [...targets, ...neighbours],
  );
  const hit = index >= 0 && index < targets.length ? targets[index] : undefined;
  return hit?.element ?? null;
}

/**
 * The members inside `root` that a finger must not reach through, with their
 * boxes: the disabled actions and every member the group does not track.
 */
export function measureNeighbours(
  root: HTMLElement | null,
  {
    itemSelector,
    isItem,
  }: Pick<ActionGroupTrackingOptions, 'itemSelector' | 'isItem'>,
): ReadonlyArray<ActionGroupTarget> {
  if (root == null) {
    return NO_TARGETS;
  }
  const isTracked = (element: HTMLElement) =>
    element.matches(itemSelector) && isItem?.(element) !== false;
  const neighbours: ActionGroupTarget[] = [];
  for (const element of root.querySelectorAll<HTMLElement>(
    `${itemSelector}, ${INTERACTIVE_SELECTOR}`,
  )) {
    // A tracked action is a neighbour only when it is disabled. An untracked
    // member inside a tracked action is part of that action.
    const host = element.parentElement?.closest<HTMLElement>(itemSelector);
    const isNeighbour = isTracked(element)
      ? element.matches(DISABLED_SELECTOR)
      : host == null || !root.contains(host) || !isTracked(host);
    if (isNeighbour) {
      const {left, top, right, bottom} = element.getBoundingClientRect();
      neighbours.push({element, left, top, right, bottom});
    }
  }
  return neighbours;
}

const EVERY_POINTER: readonly PointerKind[] = ['touch', 'pen', 'mouse'];

class ActionGroupPress extends LongPressGestureRecognizer {
  protected override acceptsTouch(touch: GestureTouch): boolean {
    if (isActive(this.state)) {
      this.setState('cancelled');
      return false;
    }
    return super.acceptsTouch(touch);
  }
}

export function useActionGroupTracking(
  root: MaybeRefOrGetter<HTMLElement | null>,
  source: MaybeRefOrGetter<ActionGroupTrackingOptions>,
): ActionGroupPress {
  const enabled = () => toValue(source).isEnabled !== false;
  let pointer: PointerKind = 'touch';
  let landed: Node | null = null;
  let neighbours: readonly ActionGroupTarget[] = NO_TARGETS;
  const tracker = createActionGroupTracker(() => {
    const options = toValue(source);
    const resolver = pointer === 'touch' ? options.resolveTarget : undefined;
    return {
      roots: () => [toValue(root)],
      itemSelector: options.itemSelector,
      isItem: options.isItem,
      highlightExpansion: pointer === 'touch' ? options.highlightExpansion : 0,
      resolveTarget: resolver ? (x, y, targets) => resolver(x, y, targets, neighbours) : undefined,
      paintsHighlight: options.paintsHighlight,
      onActivate: options.onActivate,
      swallowsNativeClick: true,
    };
  });

  function reset() {
    const wasTracking = tracker.isTracking;
    neighbours = NO_TARGETS;
    tracker.cancel();
    tracker.dispose();
    if (wasTracking) toValue(source).onPressCancel?.();
  }

  watch([enabled, () => toValue(root)], reset, {flush: 'post'});
  onScopeDispose(reset);

  return useGestureRecognizer(
    root,
    () => new ActionGroupPress({
      name: 'ActionGroupTracking',
      minimumPressDuration: toValue(source).highlightOnsetMs,
      allowableMovement: Number.POSITIVE_INFINITY,
      allowedPointerTypes: toValue(source).pointerTypes ?? EVERY_POINTER,
      delaysTouchesBegan: true,
      selectionLock: lockSelection,
      shouldReceiveTouch: (recognizer, touch) => {
        const options = toValue(source);
        if (options.shouldTrack?.(touch) === false) return false;
        if (recognizer.numberOfTouches === 0) {
          pointer = touch.pointerType;
          const target = touch.target as Node | null;
          landed = typeof target?.nodeType === 'number' ? target : null;
          const isInsideScroller = pointer !== 'mouse' && touch.scroll?.isInsideScroller === true;
          const press = recognizer as LongPressGestureRecognizer;
          press.minimumPressDuration = isInsideScroller ? PRESS.contentTouchDelay.value : options.highlightOnsetMs;
          press.allowableMovement = isInsideScroller ? PRESS.slop.value : Number.POSITIVE_INFINITY;
        }
        return true;
      },
    }),
    recognizer => {
      const options = toValue(source);
      switch (recognizer.state) {
        case 'began': {
          const {x, y} = recognizer.location();
          neighbours = pointer === 'touch' && options.resolveTarget ? measureNeighbours(toValue(root), options) : NO_TARGETS;
          tracker.begin(x, y, {landed});
          options.onPressBegin?.(x, y, tracker.highlighted);
          break;
        }
        case 'changed': {
          const {x, y} = recognizer.location();
          tracker.move(x, y);
          options.onPressMove?.(x, y, tracker.highlighted);
          break;
        }
        case 'ended': {
          options.onPressEnd?.(tracker.highlighted);
          const document = toValue(root)?.ownerDocument;
          const active = document?.activeElement;
          const view = document?.defaultView as (Window & {CSS?: Partial<Pick<typeof CSS, 'supports'>>}) | null | undefined;
          const webkit = view?.CSS?.supports?.('(-webkit-touch-callout: none)') === true;
          // 官方：鼠标/笔需要 `beganOn != null && focusedBefore === beganOn`——
          // 按压开始处的控件在 pointerdown 时已获得浏览器的焦点答案。
          const clickFocuses =
            pointer === 'touch'
              ? !webkit
              : tracker.beganOn != null && tracker.beganOn === active;
          const lift = tracker.highlighted;
          if (clickFocuses && lift?.isConnected && !lift.matches(DISABLED_SELECTOR) && lift !== active) {
            lift.focus({preventScroll: true, focusVisible: false} as FocusOptions);
          }
          tracker.end();
          neighbours = NO_TARGETS;
          break;
        }
        case 'cancelled':
          neighbours = NO_TARGETS;
          tracker.cancel();
          options.onPressCancel?.();
          break;
      }
    },
    {
      isEnabled: enabled,
      manageStyle: toValue(source).manageStyle ?? true,
      actionGroup: true,
    },
  );
}
