// Copyright (c) Meta Platforms, Inc. and affiliates.
// Temporary reproduction/instrumentation for the snapPaging gesture settle
// failures. NOT part of the regression suite — deleted before completion.

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {nextTick} from 'vue';
import {useSnapPaging} from './useSnapPaging';
import {attachSnapPaging} from './snapPagingValue';

function rect(left: number, width: number): DOMRect {
  return {
    left,
    right: left + width,
    top: 0,
    bottom: 10,
    width,
    height: 10,
    x: left,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

function makeRow(
  options: {count?: number; itemWidth?: number; viewport?: number} = {},
): {row: HTMLElement; children: HTMLElement[]; scrollTo: ReturnType<typeof vi.fn>} {
  const count = options.count ?? 4;
  const itemWidth = options.itemWidth ?? 100;
  const viewport = options.viewport ?? 100;
  const row = document.createElement('div');
  document.body.appendChild(row);
  const children: HTMLElement[] = [];
  for (let i = 0; i < count; i++) {
    const child = document.createElement('div');
    child.textContent = `item ${i}`;
    Object.defineProperty(child, 'offsetWidth', {
      configurable: true,
      value: itemWidth,
    });
    child.getBoundingClientRect = () => rect(i * itemWidth, itemWidth);
    row.appendChild(child);
    children.push(child);
  }
  row.getBoundingClientRect = () => rect(0, viewport);
  Object.defineProperty(row, 'scrollWidth', {
    configurable: true,
    value: count * itemWidth,
  });
  Object.defineProperty(row, 'clientWidth', {
    configurable: true,
    value: viewport,
  });
  Object.defineProperty(row, 'scrollLeft', {
    configurable: true,
    writable: true,
    value: 0,
  });
  const scrollTo = vi.fn((opts: ScrollToOptions) => {
    if (opts.left != null) {
      row.scrollLeft = opts.left;
    }
  });
  (row as unknown as {scrollTo: unknown}).scrollTo = scrollTo;
  return {row, children, scrollTo};
}

function trackpadWheel(init: {deltaX?: number; deltaY?: number}): WheelEvent {
  const deltaX = init.deltaX ?? 0;
  const deltaY = init.deltaY ?? 0;
  const event = new WheelEvent('wheel', {
    deltaX,
    deltaY,
    deltaMode: 0,
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(event, 'wheelDeltaX', {value: -3 * deltaX});
  Object.defineProperty(event, 'wheelDeltaY', {value: -3 * deltaY});
  return event;
}

function translateX(el: Element): number {
  const text = (el as HTMLElement).style.getPropertyValue('translate');
  return Number.parseFloat(text) || 0;
}

async function frames(count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    await vi.advanceTimersByTimeAsync(16);
    await nextTick();
  }
}

describe('repro', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('traces wheel flow', async () => {
    const {row, children} = makeRow();
    const paging = useSnapPaging();
    const detach = attachSnapPaging(paging, row);
    // eslint-disable-next-line no-console
    console.log('touch-action attr:', row.getAttribute('data-astryx-touch-action'));
    // eslint-disable-next-line no-console
    console.log('inline touch-action:', JSON.stringify(row.style.getPropertyValue('touch-action')));
    const wheel = trackpadWheel({deltaX: 12.5});
    row.dispatchEvent(wheel);
    // eslint-disable-next-line no-console
    console.log('after 1st wheel: prevented=', wheel.defaultPrevented,
      'snap-type=', row.style.getPropertyValue('scroll-snap-type'),
      'translate=', translateX(children[0] as Element),
      'child-style=', (children[0] as HTMLElement).getAttribute('style'));
    for (let i = 0; i < 4; i++) {
      await vi.advanceTimersByTimeAsync(16);
      const w = trackpadWheel({deltaX: 12.5});
      row.dispatchEvent(w);
      // eslint-disable-next-line no-console
      console.log(`after wheel ${i + 2}: prevented=`, w.defaultPrevented,
        'translate=', translateX(children[0] as Element));
    }
    expect(true).toBe(true);
    detach();
  });

  it('checks rAF behavior under fake timers', async () => {
    let fired = 0;
    requestAnimationFrame(() => fired++);
    // eslint-disable-next-line no-console
    console.log('rAF queued, fired before advance:', fired);
    await vi.advanceTimersByTimeAsync(16);
    // eslint-disable-next-line no-console
    console.log('rAF fired after 16ms advance:', fired);
    expect(true).toBe(true);
  });
});
