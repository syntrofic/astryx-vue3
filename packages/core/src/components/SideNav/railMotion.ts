// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ported from @astryxdesign/core@0.7.17 src/SideNav/railMotion.ts.

import {
  createAnimatedLayout,
  holdLayoutEdge,
  playLayoutEdge,
  type AnimatedLayout,
  type LayoutEdgeHold,
  type LayoutSwap,
} from '../../motion/animatedLayout';

/** A SideNav outside AppShell holds its own handle over its parent. */
export function createRailLayout(
  rail: () => HTMLElement | null,
): AnimatedLayout {
  return createAnimatedLayout(() => rail()?.parentElement ?? null);
}

/** What a rail shows: at rest, or partway through a motion. */
export interface RailShown {
  readonly width: number;
  /** The labels' opacity. */
  readonly labels: number;
  /** The collapsed rail's opacity (its icons). */
  readonly collapsed: number;
}

export interface RailSnapshot {
  /** The old rail, held for the module's edge reveal. */
  readonly hold: LayoutEdgeHold;
  /** The old rail as one transient copy, or null when it cannot be held. */
  readonly swap: LayoutSwap | null;
  /** What the rail shows when the change lands. */
  readonly shown: RailShown;
}

/** A playing rail motion. */
export interface RailMotion {
  /** Ends it at once (a new change, an unmount). */
  end(): void;
  /** What the rail shows now, or null once it has settled. */
  shown(): RailShown | null;
}

/**
 * Before the change commits: the old rail, where it was, and what it shows,
 * from a running motion or at rest.
 */
export function snapshotRail(
  rail: HTMLElement | null,
  handle: AnimatedLayout,
  running: RailShown | null,
  isCollapsed: boolean,
): RailSnapshot | null {
  // The rail's edge is the one beside the content, its inline end.
  const hold = holdLayoutEdge(handle, rail, {
    edge: 'inline-end',
    shown: running?.width ?? null,
  });
  if (hold == null) {
    return null;
  }
  return {
    hold,
    swap: hold.swap,
    shown: running ?? {
      width: hold.extent,
      labels: isCollapsed ? 0 : 1,
      collapsed: isCollapsed ? 1 : 0,
    },
  };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** The rail's own text: elements that hold a run of text directly. */
function textElements(rail: HTMLElement): Element[] {
  return Array.from(rail.querySelectorAll('*')).filter(element =>
    Array.from(element.childNodes).some(
      node => node.nodeType === 3 && node.textContent?.trim(),
    ),
  );
}

/**
 * After the change commits, before paint: play the rail's motion from the
 * snapshot, on the module's motion. With a `column` (in AppShell), the rail's
 * edge rides its glide.
 */
export function playRail(
  snapshot: RailSnapshot,
  current: HTMLElement | null,
  handle: AnimatedLayout,
  column: HTMLElement | null = null,
): RailMotion {
  const {shown: from} = snapshot;
  let isCollapse = false;
  // The labels and the collapsed icons over the motion's progress, from what
  // the rail showed.
  const labelsAt = (p: number) =>
    isCollapse
      ? from.labels * (1 - clamp(p / 0.4))
      : from.labels + (1 - from.labels) * clamp((p - 0.4) / 0.6);
  const collapsedAt = (p: number) =>
    isCollapse
      ? from.collapsed + (1 - from.collapsed) * clamp((p - 0.7) / 0.3)
      : from.collapsed * (1 - clamp(p / 0.6));
  const motion = playLayoutEdge(snapshot.hold, current, handle, {
    edge: 'inline-end',
    rideWith: column,
    parts: (isConceal, rail) => {
      isCollapse = isConceal;
      return isConceal
        ? {
            // The old rail's text fades early, the copy late, as the real
            // collapsed rail, raised above it, fades in.
            copyOpacity: p => 1 - clamp((p - 0.7) / 0.3),
            copyText: labelsAt,
            incoming: [
              {element: rail, frames: p => ({opacity: collapsedAt(p)})},
            ],
          }
        : {
            // The old, collapsed rail fades early; the real rail's text, late.
            copyOpacity: collapsedAt,
            incoming: textElements(rail).map(element => ({
              element,
              frames: (p: number) => ({opacity: labelsAt(p)}),
            })),
          };
    },
  });
  return {
    end: motion.end,
    shown: () => {
      const now = motion.shown();
      return now == null
        ? null
        : {
            width: now.extent,
            labels: labelsAt(now.progress),
            collapsed: collapsedAt(now.progress),
          };
    },
  };
}
