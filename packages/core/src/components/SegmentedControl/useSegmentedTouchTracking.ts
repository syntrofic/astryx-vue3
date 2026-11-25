import {onScopeDispose, watch, type Ref} from 'vue';
import {createActionGroupTracker, type ActionGroupTrackerOptions} from '../../composables/actionGroupTracker';
import {PanGestureRecognizer} from '../../composables/gestures/PanGestureRecognizer';
import {lockSelection} from '../../composables/gestures/selectionLock';
import {getGestureHost} from '../../composables/gestures/useGestureHost';
import {useGestureRecognizer} from '../../composables/gestures/useGestureRecognizer';
import {usePressTracker} from '../../composables/gestures/usePressTracker';
import {HIT_INSET_PROPERTIES, type HitInsets} from '../../composables/hitArea';
import {cancelPress} from '../../composables/pressFeedback';
import {awaitBrowserClick, clickForLift} from '../../utils/browserClickWait';
import {armClickGuard} from '../../utils/clickGuard';
import {SEGMENT_SELECTOR, type SegmentedSelectionMotion} from './useSegmentedSelectionMotion';

function presentedBounds(element: HTMLElement): ControlBounds {
  const {left, top, width, height} = getGestureHost(element.ownerDocument).presentedRect(element);
  return {left, top, right: left + width, bottom: top + height};
}

/** The control's box as measured when the finger landed: viewport px. */
export interface ControlBounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** A segment as measured when the finger landed: its viewport span, px. */
export interface SegmentSpan {
  readonly element: HTMLElement;
  readonly left: number;
  readonly right: number;
  /** The box's top and bottom, when measured. */
  readonly top?: number;
  readonly bottom?: number;
  /** The box grown by the segment's touch hit band, when measured. */
  readonly band?: ControlBounds;
}

/** Every segment of `track`, disabled ones included, measured once. */
export function measureSegments(track: HTMLElement): SegmentSpan[] {
  return Array.from(
    track.querySelectorAll<HTMLElement>(SEGMENT_SELECTOR),
    element => {
      const rect = presentedBounds(element);
      return {
        element,
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        band: {
          left: rect.left - hitInset(element, 'left'),
          top: rect.top - hitInset(element, 'top'),
          right: rect.right + hitInset(element, 'right'),
          bottom: rect.bottom + hitInset(element, 'bottom'),
        },
      };
    },
  );
}

/**
 * Whether no segment has a width: the control has no layout, as in a unit
 * test's DOM. A single collapsed segment does not count.
 */
function hasNoLayout(segments: ReadonlyArray<SegmentSpan>): boolean {
  return segments.every(({left, right}) => right - left <= 0);
}

function isDisabled(element: HTMLElement): boolean {
  return (
    element.hasAttribute('disabled') ||
    element.getAttribute('aria-disabled') === 'true'
  );
}

/**
 * The segment a finger at viewport `x` counts for: the one under it, else the
 * nearest. A gap between two segments splits at its middle, as UIKit's
 * segments share an edge. Past the ends, the end segment counts. The result is
 * null when that segment is disabled.
 */
export function segmentTargetAt(
  x: number,
  segments: ReadonlyArray<SegmentSpan>,
): HTMLElement | null {
  let best: SegmentSpan | null = null;
  let distance = Infinity;
  for (const segment of segments) {
    const d = Math.max(segment.left - x, 0, x - segment.right);
    if (d < distance) {
      distance = d;
      best = segment;
    }
  }
  return best != null && !isDisabled(best.element) ? best.element : null;
}

/**
 * The segment a lift at viewport (`x`, `y`) commits: inside any box of the
 * control's lift `area`, the segment whose own box, else whose touch band,
 * holds the `finger`, else the one `segmentTargetAt` counts (`x`, `y`) for;
 * outside them, none. The
 * tracker passes (`x`, `y`) on the control's center line, so a press never
 * lands outside and a drift off the control keeps its horizontal position.
 * `finger` is where the pointer really is (it defaults to (`x`, `y`)): the
 * own-box test on it keeps a tap on its segment when a caller's style wraps
 * the segments onto more than one row.
 */
export function liftTargetAt(
  x: number,
  y: number,
  area: ReadonlyArray<ControlBounds>,
  segments: ReadonlyArray<SegmentSpan>,
  finger: {readonly x: number; readonly y: number} = {x, y},
): HTMLElement | null {
  const isInside = area.some(
    box => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom,
  );
  if (!isInside) {
    return null;
  }
  const holds = (box: ControlBounds) =>
    finger.x >= box.left &&
    finger.x <= box.right &&
    finger.y >= box.top &&
    finger.y <= box.bottom;
  // A segment's own box first, then its touch band, so a band never takes a
  // press that lands on a neighbor.
  const under =
    segments.find(
      ({left, right, top, bottom}) =>
        top != null && bottom != null && holds({left, right, top, bottom}),
    ) ?? segments.find(({band}) => band != null && holds(band));
  if (under != null) {
    return isDisabled(under.element) ? null : under.element;
  }
  return segmentTargetAt(x, segments);
}

/**
 * The tracker options that pick the segment a lift commits: `onMove` keeps
 * the pointer's own position, which the tracker reports before it moves the
 * point onto the control's center line, and `resolveTarget` runs
 * `liftTargetAt` with both.
 */
export function createSegmentLiftTarget(
  area: () => ReadonlyArray<ControlBounds>,
  segments: () => ReadonlyArray<SegmentSpan>,
): Pick<ActionGroupTrackerOptions, 'onMove' | 'resolveTarget'> {
  let finger: {x: number; y: number} | null = null;
  return {
    onMove: (x, y) => {
      finger = {x, y};
    },
    resolveTarget: (x, y) =>
      liftTargetAt(x, y, area(), segments(), finger ?? {x, y}),
  };
}

/** A measured hit inset on `element`, px (0 when none is written). */
function hitInset(element: HTMLElement, side: keyof HitInsets): number {
  const value = Number.parseFloat(
    element.style.getPropertyValue(HIT_INSET_PROPERTIES[side]),
  );
  return Number.isFinite(value) ? value : 0;
}

/**
 * The boxes a lift may commit in: the control's own box, and each segment's
 * box grown by its own touch hit band (utils/hitArea), so a tap on a band
 * selects its segment. Each band is kept apart: a band a neighbor clamped
 * stays clamped, though another segment's band reaches further. Under a fine
 * pointer no band is written, and the segments sit inside the control's box.
 */
export function measureLiftArea(
  track: HTMLElement,
  segments: ReadonlyArray<SegmentSpan>,
): ReadonlyArray<ControlBounds> {
  const bounds = presentedBounds(track);
  return [bounds, ...segments.flatMap(segment => segment.band ? [segment.band] : [])];
}

export function useSegmentedTouchTracking(
  trackRef: Ref<HTMLElement | null>,
  motion: SegmentedSelectionMotion,
  enabled: () => boolean,
) {
  let dragging = false;
  let lensPress = false;
  let cancelled = false;
  let clickToCome = false;
  let segments: SegmentSpan[] = [];
  let area: readonly ControlBounds[] = [];
  const pendingClicks = new Set<() => void>();
  const liftTarget = createSegmentLiftTarget(() => area, () => segments);
  const tracker = createActionGroupTracker(() => ({
    roots: () => [trackRef.value],
    itemSelector: SEGMENT_SELECTOR,
    highlightExpansion: 0,
    tracksAlong: 'x',
    paintsHighlight: item => dragging && !lensPress && item.getAttribute('aria-checked') !== 'true',
    onCancel: () => {
      cancelled = true;
      clickToCome = false;
      for (const {element} of segments) cancelPress(element);
      motion.cancel();
    },
    ...liftTarget,
    onActivated: (item, didCancel) => {
      const value = item.dataset.value;
      if (trackRef.value && value != null) motion.clicked(trackRef.value, value, didCancel);
    },
    swallowsNativeClick: true,
  }));

  function cleanup() {
    tracker.dispose();
    motion.cancel();
    for (const end of pendingClicks) end();
    pendingClicks.clear();
    clickToCome = false;
  }
  onScopeDispose(cleanup);
  watch([trackRef, enabled], cleanup, {flush: 'post'});

  const target = () => enabled() ? trackRef.value : null;
  usePressTracker(target, {
    isEnabled: enabled,
    onHighlightChange: highlighted => { if (highlighted) motion.highlighted(); },
    onControlEvent: (event, touch) => {
      const track = trackRef.value;
      if (!track) return;
      switch (event) {
        case 'touchDown':
          clickToCome = false;
          dragging = false;
          cancelled = false;
          segments = measureSegments(track);
          area = measureLiftArea(track, segments);
          tracker.begin(touch.x, touch.y);
          lensPress = tracker.beganOn?.getAttribute('aria-checked') === 'true';
          motion.begin(track, tracker.beganOn, touch.pointerType === 'touch');
          break;
        case 'touchUpInside':
        case 'touchUpOutside': {
          if (cancelled) {
            armClickGuard(track.ownerDocument);
            break;
          }
          if (hasNoLayout(segments)) {
            tracker.cancel();
            motion.cancel();
            break;
          }
          tracker.move(touch.x, touch.y);
          const lifted = tracker.highlighted;
          const isTap = event === 'touchUpInside' && !dragging && lifted !== null && lifted === tracker.beganOn;
          const value = motion.release(lifted);
          if (value != null && isTap && lifted) {
            tracker.cancel();
            clickToCome = true;
            const endWait = awaitBrowserClick(lifted, {
              onClicked: didCancel => {
                pendingClicks.delete(endWait);
                clickToCome = false;
                motion.clicked(track, value, didCancel);
              },
              onNoClick: () => {
                pendingClicks.delete(endWait);
                motion.clicked(track, value, clickForLift(lifted));
              },
            });
            pendingClicks.add(endWait);
          } else if (value != null) {
            clickToCome = true;
            tracker.end();
          } else {
            tracker.cancel();
          }
          break;
        }
        case 'touchCancel':
          clickToCome = false;
          tracker.cancel();
          motion.cancel();
          break;
      }
    },
  });

  useGestureRecognizer(target, () => new PanGestureRecognizer({
    name: 'segmented-control-drag',
    direction: 'horizontal',
    cancelsTouchesInView: false,
    selectionLock: lockSelection,
  }), recognizer => {
    if (cancelled) return;
    if (recognizer.state === 'began') dragging = true;
    if (recognizer.state === 'began' || recognizer.state === 'changed') {
      const {x, y} = recognizer.location();
      motion.drag(x);
      tracker.move(x, y);
    }
  }, {isEnabled: enabled});

  return {
    isPressing: () => tracker.isTracking || clickToCome,
    keyPressed: () => { clickToCome = false; },
  };
}
