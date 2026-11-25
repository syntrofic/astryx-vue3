// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, nextTick, onMounted, onScopeDispose, onUpdated, shallowRef, toValue, watch, type ComputedRef, type MaybeRefOrGetter} from 'vue';
import {resolveAnchor} from '../components/Layer/resolveAnchor';
import {observeResize} from '../utils/sharedResizeObserver';
import {observeContent} from './sharedMutationObserver';
import {layoutSize, screenScale} from './hitArea';
import {computeOverflow, countRows} from './computeOverflow';
import {devWarn} from './devWarning';
import type {MergedRefValue} from './useMergedRefs';

export interface UseOverflowOptions {
  /**
   * Gap between items in pixels. Used in width calculations.
   * @default 0
   */
  gap?: number;

  /**
   * Minimum number of items to always show, even if they don't fit.
   * @default 0
   */
  minVisibleItems?: number;

  /**
   * Maximum number of items to ever show, even if they all fit. The ceiling
   * partner to `minVisibleItems`. `undefined` means no cap. When it is less
   * than `minVisibleItems`, the floor wins and a dev-only warning is emitted.
   * @default undefined
   */
  maxVisibleItems?: number;

  /**
   * Wrap items across up to this many rows before collapsing the rest into the
   * overflow indicator. `undefined` (or `1`) keeps the single-line behavior.
   * A number, not a boolean: unbounded wrapping is a plain flex-wrap layout,
   * not overflow collapse. Assumes uniform row height.
   * @default undefined
   */
  maxRows?: number;

  /**
   * Which end to collapse items from.
   * @default 'end'
   */
  collapseFrom?: 'start' | 'end';

  /**
   * Which element to observe for overflow calculations.
   * - `'observeSelf'`: uses the container's own width (default)
   * - `'observeParent'`: observes the container's parent element for
   *   resize and uses the parent's content width. This allows the
   *   visible container to remain content-sized while still detecting
   *   available space for grow-back. Siblings that don't fit alongside
   *   the items can wrap and be clipped by the parent's overflow.
   * @default 'observeSelf'
   */
  behavior?: 'observeParent' | 'observeSelf';
}


export interface UseOverflowReturn {
  containerRef: (element: MergedRefValue<HTMLElement>) => void;
  measureRef: (element: MergedRefValue<HTMLElement>) => void;
  visibleCount: ComputedRef<number>;
  hasOverflow: ComputedRef<boolean>;
  rows: ComputedRef<number>;
  rowHeight: ComputedRef<number>;
}

export interface OverflowInlineBounds {
  collapsed: number;
  rendered: number;
  /** The list's own inline padding and border. */
  chrome: number;
  /**
   * Whether the list's parent lays it out in a flex row, where its width
   * would otherwise follow its shown (folded) content.
   */
  inFlexRow: boolean;
}

const NO_INLINE_BOUNDS: OverflowInlineBounds = {
  collapsed: 0,
  rendered: 0,
  chrome: 0,
  inFlexRow: false,
};

/** Whether `parent` lays its children out in a flex row. */
function isFlexRow(parent: Element | null): boolean {
  if (parent == null) {
    return false;
  }
  const style = parent.ownerDocument.defaultView?.getComputedStyle(parent);
  if (!style) return false;
  return (
    (style.display === 'flex' || style.display === 'inline-flex') &&
    style.flexDirection.startsWith('row')
  );
}

/**
 * An element's sub-pixel border-box width in layout pixels; its rounded width
 * without layout. Under a scale, the width comes from the computed style: a
 * scaled rect is rounded on screen, and divided by the scale it can be a
 * layout unit short, which shrinks an item below its text. The computed
 * width keeps six significant digits, so half of its last digit is added
 * back: the sum of the widths is then never short of the items.
 */
function exactWidth(element: HTMLElement, scale: number): number {
  if (scale !== 1) {
    const layout = layoutSize(element)?.width ?? 0;
    if (layout > 0) {
      return layout + 0.5 * 10 ** (Math.floor(Math.log10(layout)) - 5);
    }
  }
  const width = element.getBoundingClientRect().width;
  return width > 0 ? width / scale : element.offsetWidth;
}

/**
 * The list counts any scale beyond the computed width's rounding (six
 * significant digits), however close to 1: the last frames of a layer
 * scaling in still shorten its measured items.
 */
const INLINE_SCALE_TOLERANCE = {pixels: 0, ratio: 6e-6};

type MeasureReason = 'commit' | 'resize';
type Measure = (reason: MeasureReason) => void;
const pendingMeasures = new Map<Measure, MeasureReason>();

function enqueueMeasure(measure: Measure, reason: MeasureReason) {
  if (pendingMeasures.size === 0) {
    queueMicrotask(() => {
      const batch = [...pendingMeasures];
      pendingMeasures.clear();
      for (const [run, reason] of batch) run(reason);
    });
  }
  if (pendingMeasures.get(measure) !== 'commit') pendingMeasures.set(measure, reason);
}

type MeasuredSize = {box: 'content'; width: number} | {box: 'border'; width: number; height: number};
const isNear = (left: number, right: number) => Math.abs(left - right) < 0.01;

function isSameMeasurement(record: MeasuredSize | undefined, entry: ResizeObserverEntry): boolean {
  if (record?.box === 'content') {
    return entry.contentRect != null && isNear(entry.contentRect.width, record.width);
  }
  const box = entry.borderBoxSize?.[0];
  if (!box || !record) return false;
  return isNear(box.inlineSize, record.width) && isNear(box.blockSize, record.height) ||
    isNear(box.inlineSize, record.height) && isNear(box.blockSize, record.width);
}

interface RenderedSet {
  items: readonly HTMLElement[];
  indicator: HTMLElement | undefined;
  indicatorFirst: boolean;
}

function rowsFilled(set: RenderedSet, gap: number, width: number, limit: number): number | undefined {
  const items = set.items.map(item => item.offsetWidth);
  const rowsWithout = Math.min(countRows(items, gap, width), limit);
  if (!set.indicator) return rowsWithout;
  const overflow = set.indicator.offsetWidth;
  const widths = set.indicatorFirst ? [overflow, ...items] : [...items, overflow];
  return Math.min(countRows(widths, gap, width), limit) === rowsWithout ? rowsWithout : undefined;
}

function canChangeHeight(current: RenderedSet, next: RenderedSet, gap: number, width: number, maxRows: number): boolean {
  const tallest = (set: RenderedSet) => Math.max(set.indicator?.offsetHeight ?? 0, ...set.items.map(item => item.offsetHeight));
  if (tallest(current) !== tallest(next)) return true;
  if (maxRows <= 1) return false;
  const priorRows = rowsFilled(current, gap, width, maxRows);
  return priorRows === undefined || priorRows !== rowsFilled(next, gap, width, maxRows);
}

function followsItems(host: HTMLElement, observed: HTMLElement): boolean {
  const hadStyle = host.hasAttribute('style');
  const {style} = host;
  const contain = style.getPropertyValue('contain');
  const priority = style.getPropertyPriority('contain');
  const {offsetWidth, offsetHeight} = observed;
  style.setProperty('contain', 'inline-size', 'important');
  try {
    return observed.offsetWidth !== offsetWidth || observed.offsetHeight !== offsetHeight;
  } finally {
    if (contain) style.setProperty('contain', contain, priority);
    else {
      style.removeProperty('contain');
      if (!hadStyle) {
        void host.getAttribute('style');
        host.removeAttribute('style');
      }
    }
    // A later observer in this delivery must see the uncontained layout.
    void observed.offsetWidth;
  }
}

/** The bounds of a single-row set, from sub-pixel widths. */
function inlineBoundsOf(
  widths: ReadonlyArray<number>,
  indicatorWidth: number,
  gap: number,
  minVisibleItems: number,
  collapseFrom: 'start' | 'end',
  maxVisibleItems: number | undefined,
  chrome: number,
  inFlexRow: boolean,
): OverflowInlineBounds {
  const span = (set: ReadonlyArray<number>) =>
    set.reduce((sum, width) => sum + width, 0) +
    gap * Math.max(0, set.length - 1);
  const kept = Math.min(minVisibleItems, widths.length);
  const keptWidths =
    collapseFrom === 'end'
      ? widths.slice(0, kept)
      : widths.slice(widths.length - kept);
  const folds = kept < widths.length;
  const collapsed = folds
    ? span(keptWidths) + (keptWidths.length > 0 ? gap : 0) + indicatorWidth
    : span(widths);
  // The most the list shows: the items the cap allows (the floor wins over a
  // smaller cap), and the indicator when the cap leaves items out.
  const allowed = Math.max(
    kept,
    Math.min(maxVisibleItems ?? widths.length, widths.length),
  );
  const allowedWidths =
    collapseFrom === 'end'
      ? widths.slice(0, allowed)
      : widths.slice(widths.length - allowed);
  const capped = allowed < widths.length && indicatorWidth > 0;
  const rendered =
    span(allowedWidths) +
    (capped ? (allowedWidths.length > 0 ? gap : 0) + indicatorWidth : 0);
  // Round the folded width up so the trigger never clips. Keep the unfolded
  // width exact: the list's width at it must not widen a list with room.
  return {
    collapsed: Math.ceil(collapsed),
    rendered,
    chrome,
    inFlexRow,
  };
}

interface OverflowMeasurementOptions {
  readonly tracksInlineBounds?: MaybeRefOrGetter<boolean>;
  readonly tracksRows?: MaybeRefOrGetter<boolean>;
  readonly gapToken?: MaybeRefOrGetter<string>;
  readonly onMeasure?: (visibleCount: number) => void;
}

interface UseOverflowInternalReturn extends UseOverflowReturn {
  readonly inlineBounds: ComputedRef<OverflowInlineBounds>;
  readonly hasMeasured: ComputedRef<boolean>;
  remeasure: () => void;
}

/** Measure an unconstrained copy of the items and publish the number that fits. */
export function useOverflow(
  itemCount: MaybeRefOrGetter<number>,
  options: MaybeRefOrGetter<UseOverflowOptions> = {},
): UseOverflowReturn {
  const {inlineBounds: _bounds, hasMeasured: _measured, remeasure: _remeasure, ...result} =
    useOverflowInternal(itemCount, options);
  return result;
}

export function useOverflowInternal(
  itemCount: MaybeRefOrGetter<number>,
  options: MaybeRefOrGetter<UseOverflowOptions>,
  measurementOptions: OverflowMeasurementOptions = {},
): UseOverflowInternalReturn {
  const container = shallowRef<HTMLElement | null>(null);
  const measurement = shallowRef<HTMLElement | null>(null);
  const visibleCount = shallowRef(toValue(itemCount));
  const rows = shallowRef(1);
  const rowHeight = shallowRef(0);
  const inlineBounds = shallowRef(NO_INLINE_BOUNDS);
  const hasMeasured = shallowRef(false);
  const tracksRows = computed(() => toValue(measurementOptions.tracksRows) ?? true);
  const tracksBounds = computed(() => toValue(measurementOptions.tracksInlineBounds) === true);
  let disposed = false;
  const measuredSizes = new WeakMap<Element, MeasuredSize>();
  let cancelDeferred: (() => void) | undefined;
  let measurementVersion = 0;

  function recordBorderBox(element: HTMLElement | null) {
    if (!element) return;
    const {width, height} = layoutSize(element) ?? element.getBoundingClientRect();
    measuredSizes.set(element, {box: 'border', width, height});
  }

  function measure(reason: MeasureReason) {
    const version = ++measurementVersion;
    cancelDeferred?.();
    cancelDeferred = undefined;
    const host = container.value;
    const copy = measurement.value;
    if (!host || !copy || disposed) return;
    const {
      behavior = 'observeSelf',
      gap: defaultGap = 0,
      minVisibleItems = 0,
      maxVisibleItems,
      maxRows,
      collapseFrom = 'end',
    } = toValue(options);
    const count = toValue(itemCount);
    const view = host.ownerDocument.defaultView;
    if (view == null) return;
    const gap = measurementOptions.gapToken == null
      ? defaultGap
      : parseFloat(view.getComputedStyle(copy).columnGap) || 0;
    const children = Array.from(copy.children) as HTMLElement[];
    const items = children.slice(0, count);
    const indicator = children.length > count ? children[children.length - 1] : undefined;
    const parent = behavior === 'observeParent' ? host.parentElement : null;
    const parentStyle = parent?.ownerDocument.defaultView?.getComputedStyle(parent);
    let availableWidth = parent
      ? parent.clientWidth - (parseFloat(parentStyle?.paddingLeft ?? '') || 0) -
        (parseFloat(parentStyle?.paddingRight ?? '') || 0)
      : host.offsetWidth;
    if (parent) measuredSizes.set(parent, {box: 'content', width: availableWidth});
    else recordBorderBox(host);
    if (parent == null && tracksBounds.value) recordBorderBox(host.parentElement);
    recordBorderBox(copy);
    for (const child of children) recordBorderBox(child);
    let widths = items.map(item => item.offsetWidth);
    let indicatorWidth = indicator?.offsetWidth ?? 0;
    let bounds = NO_INLINE_BOUNDS;
    if (tracksBounds.value && items.length > 0) {
      const style = view.getComputedStyle(host);
      const chrome = [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth]
        .reduce((total, value) => total + (parseFloat(value) || 0), 0);
      const scale = screenScale(host, host.getBoundingClientRect(), INLINE_SCALE_TOLERANCE).x;
      const exact = (element: HTMLElement) => exactWidth(element, scale);
      const exactWidths = items.map(exact);
      const exactIndicator = indicator != null ? exact(indicator) : 0;
      if (behavior === 'observeSelf') {
        widths = exactWidths;
        indicatorWidth = exactIndicator;
        availableWidth = exact(host) - chrome + 0.05;
      }
      bounds = inlineBoundsOf(exactWidths, exactIndicator, gap, minVisibleItems, collapseFrom,
        maxVisibleItems, chrome, behavior === 'observeSelf' && isFlexRow(host.parentElement));
    }
    const fitted = computeOverflow({
      widths,
      gap,
      availableWidth,
      indicatorWidth,
      minVisibleItems,
      maxVisibleItems,
      maxRows,
      collapseFrom,
    });
    const height = items.length === 0 ? rowHeight.value :
      items.reduce((highest, item) => Math.max(highest, item.offsetHeight || 0), 0);
    const previous = inlineBounds.value;
    const changeBounds = bounds.collapsed !== previous.collapsed || bounds.rendered !== previous.rendered ||
      bounds.chrome !== previous.chrome || bounds.inFlexRow !== previous.inFlexRow;
    function apply() {
      if (changeBounds) inlineBounds.value = bounds;
      visibleCount.value = fitted.visibleCount;
      if (tracksRows.value) {
        rows.value = fitted.rows;
        rowHeight.value = height;
      }
      hasMeasured.value = true;
      if (measurementOptions.onMeasure) {
        void nextTick(() => {
          if (!disposed && version === measurementVersion && container.value === host && measurement.value === copy) {
            measurementOptions.onMeasure?.(fitted.visibleCount);
          }
        });
      }
    }
    if (reason === 'resize' && hasMeasured.value) {
      const previousCount = visibleCount.value;
      const nextCount = fitted.visibleCount;
      const changesParentFill = behavior === 'observeParent' && (previousCount < count) !== (nextCount < count);
      const changesHeightLimit = (maxRows ?? 1) > 1 && height !== rowHeight.value;
      const renderedSet = (size: number): RenderedSet => ({
        items: collapseFrom === 'end' ? items.slice(0, size) : items.slice(Math.max(0, items.length - size)),
        indicator: size < count ? indicator : undefined,
        indicatorFirst: collapseFrom === 'start',
      });
      // ResizeObserver cannot publish a change to an observed box in the same
      // delivery. Width-only fitting in a stable row can still paint this frame.
      if (changesParentFill || changesHeightLimit || (previousCount !== nextCount &&
        (followsItems(host, parent ?? host) ||
          canChangeHeight(renderedSet(previousCount), renderedSet(nextCount), gap, availableWidth, maxRows ?? 1)))) {
        const publish = () => {
          cancelDeferred = undefined;
          if (!disposed && container.value === host && measurement.value === copy) apply();
        };
        if (typeof view.requestAnimationFrame === 'function') {
          const frame = view.requestAnimationFrame(publish);
          cancelDeferred = () => view.cancelAnimationFrame(frame);
        } else {
          const timeout = view.setTimeout(publish, 0);
          cancelDeferred = () => view.clearTimeout(timeout);
        }
        return;
      }
    }
    apply();
  }

  function scheduleMeasure() {
    if (!disposed) enqueueMeasure(measure, 'commit');
  }

  function observeForOverflow(element: Element) {
    let registering = true;
    const stop = observeResize(element, entry => {
      if (registering) scheduleMeasure();
      else if (!disposed && !isSameMeasurement(measuredSizes.get(element), entry)) enqueueMeasure(measure, 'resize');
    });
    registering = false;
    return stop;
  }

  watch(
    [container, measurement, () => toValue(options).behavior, tracksBounds],
    ([host, copy, behavior, tracksBounds], _previous, onCleanup) => {
      if (!host || !copy) return;
      const target = behavior === 'observeParent' ? host.parentElement ?? host : host;
      const stopHost = observeForOverflow(target);
      const stopCopy = observeForOverflow(copy);
      const stopParent = tracksBounds && host.parentElement != null && host.parentElement !== target
        ? observeForOverflow(host.parentElement)
        : undefined;
      const childObservers = new Map<Element, () => void>();
      const observeChildren = () => {
        const children = new Set(Array.from(copy.children));
        for (const [child, stop] of childObservers) {
          if (!children.has(child)) {
            stop();
            childObservers.delete(child);
          }
        }
        for (const child of children) {
          if (!childObservers.has(child)) childObservers.set(child, observeForOverflow(child));
        }
        scheduleMeasure();
      };
      observeChildren();
      const stopChanges = observeContent(copy, observeChildren);
      onCleanup(() => {
        stopHost();
        stopCopy();
        stopChanges();
        stopParent?.();
        for (const stop of childObservers.values()) stop();
      });
    },
    {flush: 'post'},
  );

  watch(
    [
      () => toValue(itemCount),
      () => toValue(options).gap,
      () => toValue(options).minVisibleItems,
      () => toValue(options).maxVisibleItems,
      () => toValue(options).maxRows,
      () => toValue(options).collapseFrom,
      () => toValue(measurementOptions.gapToken),
      tracksRows,
    ],
    () => {
      const {minVisibleItems = 0, maxVisibleItems} = toValue(options);
      if (maxVisibleItems != null && maxVisibleItems < minVisibleItems) {
        devWarn('useOverflow', 'maxVisibleItems is less than minVisibleItems. The minimum takes precedence.');
      }
      scheduleMeasure();
    },
    {immediate: true, flush: 'post'},
  );

  onMounted(scheduleMeasure);
  onUpdated(scheduleMeasure);
  onScopeDispose(() => {
    disposed = true;
    pendingMeasures.delete(measure);
    cancelDeferred?.();
  });

  return {
    containerRef: element => { container.value = resolveAnchor(element); },
    measureRef: element => { measurement.value = resolveAnchor(element); },
    visibleCount: computed(() => visibleCount.value),
    hasOverflow: computed(() => visibleCount.value < toValue(itemCount)),
    rows: computed(() => tracksRows.value ? rows.value : 1),
    rowHeight: computed(() => tracksRows.value ? rowHeight.value : 0),
    inlineBounds: computed(() => tracksBounds.value ? inlineBounds.value : NO_INLINE_BOUNDS),
    hasMeasured: computed(() => hasMeasured.value),
    remeasure: scheduleMeasure,
  };
}
