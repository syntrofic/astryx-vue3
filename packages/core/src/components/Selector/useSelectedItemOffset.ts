// Copyright (c) Meta Platforms, Inc. and affiliates.

import {shallowRef, toValue, watchPostEffect, type MaybeRefOrGetter, type Ref} from 'vue';
import {layoutViewportHeight} from '../../composables/layoutViewport';
import {observeResizeAfterLayout} from '../../utils/sharedResizeObserver';
import {readLayerEntranceSide, writeLayerEntranceSide} from '../Layer';
import {LAYER_KEYBOARD_INSET_PROPERTY} from '../Layer/useLayerKeyboardClearance';

// The selected row renders one optical pixel below the closed trigger label at
// the same mathematical center, so compensate before viewport clamping.
const SELECTED_ITEM_OPTICAL_OFFSET = 1;

/**
 * Return an element's document-relative layout top without CSS transforms.
 * getBoundingClientRect includes the popover's entry scale, which would make
 * the measured error grow with each option's distance from the menu top.
 */
function getLayoutTop(element: HTMLElement): number {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return top;
}

// =============================================================================
// useSelectedItemOffset - Position dropdown to center selected item over trigger
// =============================================================================

export interface UseSelectedItemOffsetOptions {
  isOpen: MaybeRefOrGetter<boolean>;
  selectedItemIndex: MaybeRefOrGetter<number>;
  listboxId: MaybeRefOrGetter<string>;
  listboxRef: Readonly<Ref<HTMLDivElement | null>>;
  anchorRef: Readonly<Ref<HTMLElement | null>>;
}

export interface UseSelectedItemOffsetResult {
  offset: Readonly<Ref<number>>;
  isPositioned: Readonly<Ref<boolean>>;
}

interface SelectedItemPlacement {
  /** The block-start shift, px, from the anchor's bottom to the clamped top. */
  offset: number;
  /** The anchor's bottom edge, viewport px. */
  anchorBottom: number;
  /** The listbox's layout height, px. */
  listboxHeight: number;
  /** The anchor's top edge, viewport px. */
  anchorTop: number;
  /** The listbox's clamped top, viewport px. */
  clampedTop: number;
  /** The layer's margin at the viewport's block end, which the clamp keeps. */
  gutter: number;
  /** Whether the browser placed the layer above its anchor (a flip). */
  isAboveAnchor: boolean;
}

/**
 * Measures where the open list goes so that its selected item sits over the
 * anchor, clamped to the viewport. Returns null when there is nothing to
 * measure.
 */
function measureSelectedItem(
  listbox: HTMLElement | null,
  anchor: HTMLElement | null,
  listboxId: string,
  selectedItemIndex: number,
  {countsLayerGutter = false}: {countsLayerGutter?: boolean} = {},
): SelectedItemPlacement | null {
  if (listbox == null || anchor == null) {
    return null;
  }

  // Find the target item: selected item or first item
  const targetIndex = selectedItemIndex >= 0 ? selectedItemIndex : 0;
  const targetItemId = `${listboxId}-item-${targetIndex}`;
  // Use getElementById - works with special characters without escaping
  const targetItem = listbox.ownerDocument.getElementById(targetItemId);

  if (!targetItem) {
    return null;
  }

  const anchorRect = anchor.getBoundingClientRect();

  // offset* metrics intentionally exclude the popover's entry transform.
  const listboxHeight = listbox.offsetHeight;
  if (listboxHeight <= 0) {
    return null;
  }

  // Item center relative to listbox top. This remains stable even as the
  // popover animates between scale values. scrollTop keeps the calculation
  // correct when a previously scrolled listbox is reopened.
  const itemCenterInListbox =
    getLayoutTop(targetItem) -
    getLayoutTop(listbox) -
    listbox.scrollTop +
    targetItem.offsetHeight / 2;
  const anchorCenter = anchorRect.top + anchorRect.height / 2;

  // Desired top aligns the selected item's center with the anchor center.
  const desiredTop =
    anchorCenter - itemCenterInListbox - SELECTED_ITEM_OPTICAL_OFFSET;
  // The layer keeps a gutter from the viewport's block end. A list that
  // reaches into it overflows the layer's room, and the browser then takes a
  // position fallback, which can flip the list off screen. The gutter is the
  // layer's far-edge margin, the one that the overlay margin does not set. A
  // flip swaps the two block margins, so a flipped layer keeps the gutter in
  // its block-start margin. A software keyboard's own inset replaces the
  // gutter.
  const layer = countsLayerGutter
    ? listbox.closest<HTMLElement>('[popover]')
    : null;
  let blockEndGutter = 0;
  let isAboveAnchor = false;
  if (layer != null) {
    const layerStyle = getComputedStyle(layer);
    // The layer opens below its anchor and aligns its block-start edge
    // toward it. A block flip mirrors that self alignment, so the computed
    // value names the block end once a fallback flipped the layer. An engine
    // without anchor positioning keeps the block-start value.
    isAboveAnchor = layerStyle.alignSelf.endsWith('self-end');
    blockEndGutter = Math.max(
      0,
      parseFloat(
        isAboveAnchor ? layerStyle.marginBlockStart : layerStyle.marginBlockEnd,
      ) || 0,
    );
  }
  const viewportHeight = listbox.ownerDocument.defaultView?.innerHeight ?? 0;
  const maxTop = Math.max(0, viewportHeight - listboxHeight - blockEndGutter);
  const clampedTop = Math.min(Math.max(desiredTop, 0), maxTop);

  // useLayer positions the popover below the outer anchor. Apply a negative
  // block-start margin to the layer container so the listbox top moves from
  // anchorRect.bottom to clampedTop.
  const clampedOffset = Math.max(0, anchorRect.bottom - clampedTop);

  return {
    offset: clampedOffset,
    anchorBottom: anchorRect.bottom,
    listboxHeight,
    anchorTop: anchorRect.top,
    clampedTop,
    gutter: blockEndGutter,
    isAboveAnchor,
  };
}

function measure(options: UseSelectedItemOffsetOptions, countsLayerGutter = false) {
  return measureSelectedItem(
    options.listboxRef.value,
    options.anchorRef.value,
    toValue(options.listboxId),
    toValue(options.selectedItemIndex),
    {countsLayerGutter},
  );
}

export function useSelectedItemOffset(options: UseSelectedItemOffsetOptions): UseSelectedItemOffsetResult {
  const offset = shallowRef(0);
  const isPositioned = shallowRef(false);
  watchPostEffect(() => {
    const open = toValue(options.isOpen);
    offset.value = open ? measure(options)?.offset ?? 0 : 0;
    isPositioned.value = open;
  });
  return {offset, isPositioned};
}

export function useSelectedItemOverlayMargin(options: UseSelectedItemOffsetOptions) {
  const marginBlockStart = shallowRef<string>();
  const isPositioned = shallowRef(false);
  function remeasure(): void {
    const listbox = options.listboxRef.value;
    const anchor = options.anchorRef.value;
    const open = toValue(options.isOpen);
    const ready = open && listbox != null && anchor != null && listbox.offsetHeight > 0;
    const placement = ready ? measure(options, true) : null;
    const view = listbox?.ownerDocument.defaultView;
    isPositioned.value = ready;
    if (!placement || !view) {
      marginBlockStart.value = undefined;
      return;
    }
    const {offset, anchorTop, anchorBottom, listboxHeight, gutter} = placement;
    const viewport = layoutViewportHeight(view);
    const room = viewport - listboxHeight - anchorBottom;
    const below = `min(${-offset}px, max(${-anchorBottom}px, calc(${room}px - var(${LAYER_KEYBOARD_INSET_PROPERTY}, ${room}px))))`;
    const flipped = anchorTop - placement.clampedTop - listboxHeight;
    const above = `min(${anchorTop - listboxHeight - gutter}px, max(${flipped}px, calc(${anchorTop - viewport}px + var(${LAYER_KEYBOARD_INSET_PROPERTY}, 0px))))`;
    marginBlockStart.value = marginBlockStart.value !== undefined && placement.isAboveAnchor ? above : below;
  }
  watchPostEffect(remeasure);
  watchPostEffect(onCleanup => {
    const listbox = options.listboxRef.value;
    if (!toValue(options.isOpen) || !listbox) return;
    const stopListbox = observeResizeAfterLayout(listbox, remeasure);
    const anchor = options.anchorRef.value;
    const stopAnchor = anchor ? observeResizeAfterLayout(anchor, remeasure) : undefined;
    onCleanup(() => {
      stopListbox?.();
      stopAnchor?.();
    });
  });
  watchPostEffect(() => {
    const listbox = options.listboxRef.value;
    const layer = listbox?.closest<HTMLElement>('[popover]');
    const anchor = options.anchorRef.value;
    if (isPositioned.value && layer && anchor) {
      writeLayerEntranceSide(layer, readLayerEntranceSide(layer, anchor));
    }
  });
  return {marginBlockStart, isPositioned, remeasure};
}
