// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17
// `src/gestures/ScreenEdgePanGestureRecognizer.ts`（263 行，逐行等价；常量改从
// 同目录 constants.ts 读取）。

/**
 * @file ScreenEdgePanGestureRecognizer.ts
 * @input Touches from a GestureArena; the viewport size and writing direction
 *   from its environment
 * @output Exports ScreenEdgePanGestureRecognizer
 *   (UIScreenEdgePanGestureRecognizer), its options and edge type
 * @position Continuous recognizer of composables/gestures, a pan that only
 *   starts from a band at the edge of the viewport
 *
 * A touch that lands outside every requested band fails at once, so a
 * recognizer that requires this one to fail is not held up by a touch in the
 * middle of the screen. Inside a band, the pan begins on movement away from
 * that edge. `leading` and `trailing` resolve against the view's writing
 * direction: under RTL the leading edge is the right one.
 */

import {UIKIT_PAN, UIKIT_SCREEN_EDGE_PAN} from './constants';
import {ALL_NATIVE_TOUCH, type NativeTouchBehavior} from './GestureRecognizer';
import {
  PanGestureRecognizer,
  type PanGestureRecognizerOptions,
} from './PanGestureRecognizer';
import type {GestureEventContext, GestureTouch} from './types';

/**
 * How far past `edgeRegion` a view still counts as the edge zone, px: layout
 * snaps sizes to 1/64 px, so a strip authored at the region measures a hair
 * wider.
 */
const EDGE_ZONE_TOLERANCE = 0.5;

/**
 * An edge by writing direction: under RTL the leading edge is the right one.
 * Top and bottom edges land with their first user.
 */
export type ScreenEdge = 'leading' | 'trailing';

/** A physical horizontal edge of the viewport. */
type PhysicalEdge = 'left' | 'right';

/**
 * What the pan measures of its view, once until a layout change.
 */
interface EdgeLayout {
  readonly isRtl: boolean;
  readonly watched: ReadonlyArray<PhysicalEdge>;
  readonly zone: ReadonlySet<PhysicalEdge>;
}

/**
 * A screen-edge pan is a finger's: it takes no `allowedPointerTypes` and no
 * `allowedScrollTypes`, so neither a mouse, a trackpad nor a pen drives it.
 */
export interface ScreenEdgePanGestureRecognizerOptions extends Omit<
  PanGestureRecognizerOptions,
  'direction' | 'allowedPointerTypes' | 'allowedScrollTypes' | 'hysteresis'
> {
  /** The edges a touch may start from. @default ['leading'] */
  edges?: ReadonlyArray<ScreenEdge>;
  /** Width of the band at each edge, px. */
  edgeRegion?: number;
  /** The travel that begins the pan in its edge zone, px. @default UIKit's 15 */
  hysteresis?: number;
}

export class ScreenEdgePanGestureRecognizer extends PanGestureRecognizer {
  override get kind(): PanGestureRecognizer['kind'] {
    return 'screenEdgePan';
  }

  edges: ReadonlyArray<ScreenEdge>;
  edgeRegion: number;
  /** The physical edge the current gesture started from. */
  activeEdge: PhysicalEdge | null = null;
  /** @internal Called when the edge-zone answer changes, so the element's
   * `touch-action` follows it (FR19, DEC-22). */
  onTouchBehaviorChange: (() => void) | null = null;
  /** The hysteresis where the pan takes its axis (UIKit's 15 px). */
  private readonly edgeHysteresis: number;
  /** What the pan measured of its view (see EdgeLayout), until a layout change. */
  private layout: EdgeLayout | null = null;

  constructor(options: ScreenEdgePanGestureRecognizerOptions = {}) {
    super({
      maximumNumberOfTouches: 1,
      hysteresis: UIKIT_SCREEN_EDGE_PAN.hysteresis.value,
      ...options,
      // A finger's only (FR43). Under a mouse, a trackpad or a pen, the
      // screen-edge pan stays off, whatever a caller passes.
      allowedPointerTypes: ['touch'],
      allowedScrollTypes: [],
    });
    this.edges = options.edges ?? ['leading'];
    this.edgeRegion =
      options.edgeRegion ?? UIKIT_SCREEN_EDGE_PAN.edgeRegion.value;
    this.edgeHysteresis = this.hysteresis;
  }

  /**
   * The pan takes the horizontal axis only in its edge zone, a view within the
   * band of an edge it watches; elsewhere it leaves the browser every touch
   * behavior, so the author's scrolling is untouched (FR18).
   */
  override get nativeTouchBehavior(): NativeTouchBehavior {
    const {watched, zone} = this.measured();
    if (!watched.some(edge => zone.has(edge))) {
      return ALL_NATIVE_TOUCH;
    }
    return {
      panX: false,
      panY: true,
      pinchZoom: true,
      doubleTapZoom: false,
    };
  }

  /**
   * @internal Whether the edge zone depends on the viewport's width.
   */
  get watchesViewport(): boolean {
    return this.measured().watched.includes('right');
  }

  /**
   * @internal The view's box may have changed (a resize): its edges' sides and
   * the edge zone are measured again, and a changed answer calls
   * onTouchBehaviorChange.
   */
  layoutChanged(): void {
    const before = this.layout;
    this.layout = null;
    const after = this.measured();
    if (
      before == null ||
      before.watched.join() !== after.watched.join() ||
      before.zone.size !== after.zone.size ||
      [...after.zone].some(edge => !before.zone.has(edge))
    ) {
      this.onTouchBehaviorChange?.();
    }
  }

  protected override touchesBegan(
    touches: ReadonlyArray<GestureTouch>,
    event: GestureEventContext,
  ): void {
    if (this.numberOfTouches === touches.length) {
      // The touch-action the browser applies to this touch was derived from
      // the layout in force as it landed: whether that claimed the axis.
      const inForce = this.measured();
      const claimedAxis = inForce.watched.some(side => inForce.zone.has(side));
      // A direction switched in place (no resize) moves the leading edge:
      // measure again, and announce it so touch-action follows (DR13).
      if (inForce.isRtl !== this.environment.isRtl(this.view)) {
        this.layoutChanged();
      }
      const edge = this.edgeAt(touches[0]!);
      if (edge == null) {
        this.setState('failed');
        return;
      }
      this.activeEdge = edge;
      // On an element within the band, which takes the axis across the edge,
      // a touch decides at UIKit's 15 px; on any other, which leaves the
      // browser that axis, at FR19's 10 px (spec:AST-094 FR18, DEC-22).
      const offZone = !claimedAxis || !this.measured().zone.has(edge);
      this.hysteresis = offZone
        ? Math.min(this.edgeHysteresis, UIKIT_PAN.hysteresis.value)
        : this.edgeHysteresis;
      this.direction = edge === 'left' ? 'right' : 'left';
    }
    super.touchesBegan(touches, event);
  }

  /**
   * The physical sides the pan's edges resolve to under the view's writing
   * direction, and the sides whose band the view lies within, measured
   * together once until a layout change.
   */
  private measured(): EdgeLayout {
    if (this.layout != null) {
      return this.layout;
    }
    const isRtl = this.environment.isRtl(this.view);
    const watched = this.edges.map(edge =>
      (edge === 'leading') !== isRtl ? 'left' : 'right',
    );
    const zone = new Set<PhysicalEdge>();
    const rect = this.environment.viewRect?.(this.view);
    if (rect != null && rect.width > 0) {
      const {width} = this.environment.viewportSize();
      const right = rect.left + rect.width;
      const band = this.edgeRegion + EDGE_ZONE_TOLERANCE;
      if (rect.left >= -EDGE_ZONE_TOLERANCE && right <= band) {
        zone.add('left');
      }
      if (rect.left >= width - band && right <= width + EDGE_ZONE_TOLERANCE) {
        zone.add('right');
      }
    }
    this.layout = {isRtl, watched, zone};
    return this.layout;
  }

  protected override reset(): void {
    super.reset();
    this.activeEdge = null;
  }

  private edgeAt(touch: GestureTouch): PhysicalEdge | null {
    const {width} = this.environment.viewportSize();
    for (const physical of this.measured().watched) {
      const inBand =
        physical === 'left'
          ? touch.startX <= this.edgeRegion
          : touch.startX >= width - this.edgeRegion;
      if (inBand) {
        return physical;
      }
    }
    return null;
  }
}
