// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SnapPaging/snapPagingValue.ts（逐条移植）

/**
 * @file snapPagingValue.ts
 * @input 一行可横向滚动的 snap items
 * @output `SnapPaging` 值品牌、Carousel 对它的调用（`isSnapPaging` /
 *   `attachSnapPaging` / `moveSnapPaging` / `moveHeldSnapPaging`）、停止点测量
 *   （`snapPages` / `snapStops` / `itemsSpan` / `rowScale`）与 held-row 类型
 * @position Carousel 与分页值之间唯一的连接层。本文件不 import 分页/手势实现，
 *   所以没有 `hasSnap={useSnapPaging()}` 的 Carousel 不会加载手势子系统
 *   （Vue 版为同目录的模块边界；打包器按实际 import 摇树）。
 *
 * 品牌和附件注册由同页的 Vue Core 副本共享。
 */

import {markRaw} from 'vue';
import {isRtlElement} from './carouselDom';
import {sharedWeakMap, sharedWeakSet} from '../../utils/sharedRealm';

/** Options of `useSnapPaging`. */
export interface SnapPagingOptions {
  /**
   * What one flick moves. `'view'`: one view, landing on the item start edge
   * nearest one viewport on. `'item'`: one item.
   * @default 'view'
   */
  readonly pages?: 'view' | 'item';
}

/**
 * Configured snap paging. Make it with `useSnapPaging`, and pass it to
 * Carousel's `hasSnap`.
 */
export interface SnapPaging {
  /**
   * A brand that is never present, so the paging types of the package and a
   * swizzled copy match.
   */
  readonly '@astryxdesign/core/snap-paging/v1'?: never;
}

/** The paging attached to one row. */
export interface SnapPagingAttachment {
  readonly detach: () => void;
  readonly move: (target: (at: number, end: number) => number) => void;
  readonly moveHeld: (target: (at: number, end: number) => number) => boolean;
}

/**
 * Where a row the paging holds is shown: its offset toward the end, and the
 * travel it was taken over with.
 */
export interface HeldRow {
  readonly offset: number;
  readonly travel: number;
}

/** Hears a held row on each frame of the hold, and null at the hand-back. */
export type HeldRowListener = (held: HeldRow | null) => void;

type Attach = (
  element: HTMLElement,
  onHeld?: HeldRowListener,
) => SnapPagingAttachment;

interface SnapPagingValue {
  readonly attach: Attach;
}

const values = sharedWeakSet<object>('carousel/snap-paging/values', 1);
const attachments = sharedWeakMap<HTMLElement, SnapPagingAttachment>('carousel/snap-paging/attachments', 1);

/** A `SnapPaging` value that attaches with `attach`. */
export function makeSnapPaging(attach: Attach): SnapPaging {
  // Keep WeakSet identity when a consumer stores the paging value in a ref.
  const value: SnapPagingValue = markRaw({attach});
  values.add(value);
  return value as unknown as SnapPaging;
}

/** Whether `value` came from `useSnapPaging`. */
export function isSnapPaging(value: unknown): value is SnapPaging {
  return typeof value === 'object' && value !== null && values.has(value);
}

/**
 * Attaches snap paging to `element`; the returned function detaches it.
 * `onHeld` hears where the row is shown while the paging holds it.
 */
export function attachSnapPaging(
  value: SnapPaging,
  element: HTMLElement,
  onHeld?: HeldRowListener,
): () => void {
  const previous = attachments.get(element);
  if (previous) {
    attachments.delete(element);
    previous.detach();
  }
  const attachment = (value as unknown as SnapPagingValue).attach(element, onHeld);
  attachments.set(element, attachment);
  return () => {
    if (attachments.get(element) !== attachment) return;
    attachments.delete(element);
    attachment.detach();
  };
}

/**
 * Moves the row through the paging to `target(shown, end)`, an offset toward
 * the end, and takes the row over first when it is at rest. `end` is its
 * travel. False when no paging is attached.
 */
export function moveSnapPaging(
  element: HTMLElement,
  target: (shown: number, end: number) => number,
): boolean {
  const attachment = attachments.get(element);
  if (attachment == null) {
    return false;
  }
  attachment.move(target);
  return true;
}

/**
 * Moves a row the paging holds to `target(shown, end)`, an offset toward the
 * end. `end` is its travel when taken over. False when it is not held.
 */
export function moveHeldSnapPaging(
  element: HTMLElement,
  target: (shown: number, end: number) => number,
): boolean {
  return attachments.get(element)?.moveHeld(target) ?? false;
}

/** The stop nearest `at`, or `at` itself when the row has no stops. */
export function nearestStop(stops: ReadonlyArray<number>, at: number): number {
  return stops.reduce(
    (best, stop) => (Math.abs(stop - at) < Math.abs(best - at) ? stop : best),
    stops[0] ?? at,
  );
}

/**
 * The scale a scaled ancestor gives the row's rects: the rect's width over the
 * row's layout width. Scroll offsets do not have it.
 */
export function rowScale(element: HTMLElement, box: DOMRect): number {
  return element.offsetWidth > 0 && box.width > 0
    ? box.width / element.offsetWidth
    : 1;
}

/** A row's pages: one stop each, and the items whose stops native snap skips. */
export interface SnapPages {
  readonly stops: number[];
  readonly skipped: Element[];
}

/**
 * The row's stops, one per page (`snapPages`). Read from the items' rects,
 * with the position `shown` added back.
 */
export function snapStops(
  element: HTMLElement,
  shown: number,
  end: number,
): number[] {
  return snapPages(element, shown, end).stops;
}

/**
 * The row's stops, one per page. Stops closer than half a pixel are one stop.
 * The end's page is the page that the end rounds to. So a stop within half
 * its preceding step of the end is that page, which rests where the row
 * ends. Native snap skips the items of that stop (`skipped`).
 */
export function snapPages(
  element: HTMLElement,
  shown: number,
  end: number,
  isHeld = false,
): SnapPages {
  const stops: number[] = [];
  const owners: Element[][] = [];
  for (const {item, stop} of itemStops(element, shown, end, isHeld)) {
    if (stops.length === 0 || stop > (stops[stops.length - 1] as number) + 0.5) {
      stops.push(stop);
      owners.push([item]);
    } else {
      (owners[owners.length - 1] as Element[]).push(item);
    }
  }
  const n = stops.length;
  if (
    n >= 3 &&
    (stops[n - 1] as number) >= end - 0.5 &&
    (stops[n - 1] as number) - (stops[n - 2] as number) <
      ((stops[n - 2] as number) - (stops[n - 3] as number)) / 2
  ) {
    stops.splice(n - 2, 1);
    return {stops, skipped: owners[n - 2] as Element[]};
  }
  return {stops: n > 0 ? stops : [0], skipped: []};
}

/**
 * The translate an item's styles show now, in the row's pixels. The animator
 * writes the inline `translate`; a browser resolves it into the computed
 * style too, so both read the same value.
 */
function translateOf(item: Element): number {
  const inline = (item as HTMLElement).style?.getPropertyValue('translate') ?? '';
  const view = item.ownerDocument?.defaultView;
  const computed =
    view != null && typeof view.getComputedStyle === 'function'
      ? view.getComputedStyle(item).translate
      : '';
  const text = computed !== '' && computed !== 'none' ? computed : inline;
  return Number.parseFloat(text) || 0;
}

/**
 * An item's rect, and the paging translate it carried in that rect. A
 * browser can resolve each read of a running animation at its own time. A
 * translate read after the rect can then show the item one move later.
 * Equal translates on both sides of the rect show the translate the rect
 * carried.
 */
function heldRead(
  item: Element,
  isHeld: boolean,
): {rect: DOMRect; held: number} {
  if (!isHeld) {
    return {rect: item.getBoundingClientRect(), held: 0};
  }
  let before = translateOf(item);
  let rect = item.getBoundingClientRect();
  let after = translateOf(item);
  for (let read = 1; read < 4 && Math.abs(after - before) > 0.01; read++) {
    before = translateOf(item);
    rect = item.getBoundingClientRect();
    after = translateOf(item);
  }
  return {rect, held: after};
}

/**
 * How far the row's items reach, start to end. A held row's items carry the
 * paging's translate, so each rect takes its own item's translate off. The
 * span is then the layout's, whenever each rect was read.
 */
export function itemsSpan(element: HTMLElement, isHeld = false): number {
  const items = Array.from(element.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );
  if (items.length === 0) {
    return 0;
  }
  const scale = rowScale(element, element.getBoundingClientRect());
  let start = Infinity;
  let end = -Infinity;
  for (const item of items) {
    const {rect, held} = heldRead(item, isHeld);
    start = Math.min(start, rect.left / scale - held);
    end = Math.max(end, rect.right / scale - held);
  }
  return end - start;
}

function itemStops(
  element: HTMLElement,
  shown: number,
  end: number,
  isHeld: boolean,
): {item: Element; stop: number}[] {
  const rtl = isRtlElement(element);
  const box = element.getBoundingClientRect();
  const scale = rowScale(element, box);
  const border = rtl
    ? element.offsetWidth - element.clientWidth - element.clientLeft
    : element.clientLeft;
  const view = element.ownerDocument?.defaultView;
  const style =
    view != null && typeof view.getComputedStyle === 'function'
      ? view.getComputedStyle(element)
      : null;
  const padding =
    Number.parseFloat(
      style == null
        ? ''
        : rtl
          ? style.scrollPaddingRight
          : style.scrollPaddingLeft,
    ) || 0;
  return Array.from(element.children, item => {
    const {rect, held} = heldRead(item, isHeld);
    const fromEdge =
      (rtl ? box.right - rect.right : rect.left - box.left) / scale +
      (rtl ? held : -held);
    return {
      item,
      stop: Math.min(Math.max(fromEdge - border + shown - padding, 0), end),
    };
  });
}
