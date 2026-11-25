// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties, Ref, VNodeChild} from 'vue';

export interface ChatVirtualizerItem<T> {item: T; index: number}
export type ChatVirtualizerHandleRef = Ref<ChatVirtualizerHandle | null> | ((handle: ChatVirtualizerHandle | null) => void);

/** Imperative surface — both methods are declarations, not scroll actions. */
export interface ChatVirtualizerHandle {
  /** Declare "be N px above the bottom edge" (0 = follow-at-end). */
  scrollToDistanceFromBottomPx: (px?: number) => void;
  /**
   * Hold one row at a fixed viewport offset (0 = its top edge at the
   * viewport top — the "pin the new prompt to the top" pattern). Same
   * declaration semantics; the reference frame becomes a row identity
   * instead of the bottom edge, so rows resizing above it are absorbed.
   * The position clamps to the scrollable range, and the key must exist in
   * the CURRENT data: a missing key falls back to follow-at-end on the next
   * pass, so declare after the data commit, not ahead of it.
   */
  anchorToKey: (key: string, viewportOffset?: number) => void;
}

export interface ChatVirtualizerProps<T> {
  /** Row data. Changes are detected by REFERENCE — replace, don't mutate. */
  data: readonly T[];
  /**
   * Stable string identity per row (coerced with String() internally).
   * Never derive keys from indices: the size cache and the running size
   * averages are keyed by identity.
   */
  getRowKey: (item: T, index: number) => string;
  /** Renderer for a row. A default or item slot may be supplied instead. */
  renderItem?: (info: ChatVirtualizerItem<T>) => VNodeChild;
  /**
   * Static estimate (px) for unmeasured rows, or a function — a function is
   * authoritative and never overridden by the running averages.
   *
   * Bias it LOW. The two directions are not symmetric: an estimate that is too
   * small makes content grow as it measures, which extends the scroll range
   * below you and leaves your position valid; one that is too large makes it
   * shrink, and the browser then clamps scrollTop into a range that just got
   * smaller — a position loss nothing can undo. The default errs small on
   * purpose, and raising it past typical row height is the one setting that
   * can make a drag look broken.
   *
   * Pass a stable function: a new one each render reprices every row.
   */
  estimatedItemSize?: number | ((item: T, index: number) => number);
  /** Imperative declarations (see ChatVirtualizerHandle). */
  handleRef?: ChatVirtualizerHandleRef;
  /**
   * Optional item classifier: measured sizes feed a running average PER
   * TYPE, so a corpus mixing tool-call stubs with long markdown converges
   * to honest per-shape prices instead of one blended number.
   *
   * Pass a stable function: a new one each render reprices every row.
   */
  getItemType?: (item: T, index: number) => string;
  /**
   * ATTACH MODE. By default the list renders its own scroll container. Pass
   * the caller's scroll element instead — a scroller that runs no follow of
   * its own, such as a page shell's content area — and it renders one
   * content block (spacers + windowed rows) into the container the caller
   * already owns: the layout component keeps the scroller, the virtualizer
   * is one participant in it. Not ChatLayout's: ChatLayout runs its own
   * follow on that element with no way to turn it off, so attaching there
   * puts two writers on one position. It cannot host attach mode until it
   * exposes a seam to disable that follow.
   *
   * Pass the ELEMENT, not a ref: a parent's ref attaches after its
   * children's layout effects, so a ref would still read null on the commit
   * that matters, while state holding the element re-renders with it
   * available. Pass null (not undefined) while the
   * element is pending: absent = own-container mode, null = attach mode
   * waiting — falling back to the own container for even one commit mounts
   * EVERY row (unbounded clientHeight) and tears it back down (measured:
   * 10s boot at 2000 messages).
   *
   * CONTRACT: row spacing must live INSIDE the rows (padding), never as
   * flex `gap` or margins on the container — offsetHeight cannot see
   * either, so the geometry would drift by one gap per row. Nest inside
   * ChatMessageList with gap=0.
   */
  scrollElement?: HTMLElement | null;
  /**
   * How close to the bottom (px) a user scroll must land to re-engage
   * follow-at-end. This is the RE-ENGAGE condition only — disengaging is
   * upward movement past it. Default 24 matches the value shipped by a
   * production chat transcript; TanStack Virtual's chat mode uses 1px and
   * Legend List 10% of the viewport, so the useful range is wide. Too tight
   * and a user who stops "visually at the bottom" (trackpad inertia,
   * fractional row heights, page zoom) silently stops following while
   * output grows below them.
   */
  endThreshold?: number;
  overscanTop?: number;
  overscanBottom?: number;
  /**
   * Own-container mode only: the accessible name of the scroll container,
   * which keyboard users can focus and scroll. Defaults to the translated
   * "Messages".
   */
  label?: string;
  /** Own-container mode only. */
  style?: CSSProperties;
  /** Own-container mode only. */
  className?: string;
}

