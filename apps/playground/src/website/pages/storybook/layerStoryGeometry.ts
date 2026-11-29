// Copyright (c) Meta Platforms, Inc. and affiliates.
// First-frame geometry checks from the pinned Layer stories.
import {nextTick} from 'vue';

export const GUTTER = 16;
export const TOLERANCE = 1.5;
export function storyWindow(canvas: HTMLElement) {
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('The Layer story has no canvas window');
  return view;
}

export async function settle(canvas: HTMLElement) {
  const view = storyWindow(canvas);
  await new Promise<void>(resolve => view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())));
}
export const committed = nextTick;

type Rects = {
  trigger: DOMRect;
  layer: DOMRect;
  layerHost: HTMLElement;
  vw: number;
  vh: number;
};

function getViewportTrigger(canvas: HTMLElement) {
  const trigger = canvas.querySelector<HTMLElement>('[data-testid="trigger"]');
  if (!trigger) throw new Error('The Layer story is missing its trigger');
  return trigger;
}

export function layerLayoutRect(layer: HTMLElement, view: Window, element: HTMLElement = layer) {
  const rect = element.getBoundingClientRect();
  const style = view.getComputedStyle(layer);
  if (!style.animationName.startsWith('astryx-layer-enter-') || style.transform === 'none') return rect;
  // The entrance keyframes translate and scale about the transform origin.
  // Remove that paint effect to compare CSS anchor layout on the first frame.
  const matrix = new DOMMatrixReadOnly(style.transform);
  const [x = 0, y = 0] = style.transformOrigin.split(' ').map(Number.parseFloat);
  const host = layer.getBoundingClientRect();
  return new DOMRect(
    host.left - x * (1 - matrix.a) - matrix.e + (rect.left - host.left) / matrix.a,
    host.top - y * (1 - matrix.d) - matrix.f + (rect.top - host.top) / matrix.d,
    rect.width / matrix.a,
    rect.height / matrix.d,
  );
}

export function rects(canvas: HTMLElement): Rects {
  const trigger = getViewportTrigger(canvas);
  const view = canvas.ownerDocument.defaultView;
  const layerHost = openLayerOf(trigger);
  if (!view || !layerHost) throw new Error('The trigger has no open anchored layer');
  return {
    trigger: trigger.getBoundingClientRect(),
    layer: layerLayoutRect(layerHost, view),
    layerHost,
    vw: view.innerWidth,
    vh: view.innerHeight,
  };
}

/** The largest inline size a layer may take at this viewport (FR2). */
export const inlineCap = (r: Rects) => r.vw - 2 * GUTTER;

function sameRect(a: DOMRect, b: DOMRect) {
  return (
    Math.abs(a.left - b.left) <= TOLERANCE &&
    Math.abs(a.top - b.top) <= TOLERANCE &&
    Math.abs(a.width - b.width) <= TOLERANCE &&
    Math.abs(a.height - b.height) <= TOLERANCE
  );
}

/** The open layer that anchors to this trigger, or null. */
function openLayerOf(trigger: HTMLElement): HTMLElement | null {
  const expectedLayer = trigger.dataset.storyLayerId;
  if (!expectedLayer) return null;
  const doc = trigger.ownerDocument;
  const host = doc.getElementById(expectedLayer);
  const anchorNames = trigger.style.getPropertyValue('anchor-name').split(',').map(name => name.trim()).filter(Boolean);
  if (!host?.matches('[popover]:popover-open')) return null;
  const layerAnchor = host.style.getPropertyValue('position-anchor').trim();
  return anchorNames.includes(layerAnchor) ? host : null;
}

/**
 * Fail unless the trigger's own layer is open by the end of the click's task.
 * The click's update can commit in the microtask after `click()` returns. That
 * is still before the next paint, so a read after this check is the first
 * frame's geometry.
 */
async function assertLayerOpened(trigger: HTMLElement): Promise<void> {
  await committed();
  if (openLayerOf(trigger) == null) {
    fail("the layer did not open by the end of the click's task");
  }
}

/**
 * Click the trigger, check that its layer opened in the click's task, read the
 * first frame's geometry (the rect read forces layout), then settle and read
 * again. A difference is a paint-then-shift (FR8).
 */
export async function open(canvasElement: HTMLElement): Promise<Rects> {
  const trigger = getViewportTrigger(canvasElement);
  await trigger.ownerDocument.fonts?.ready;
  trigger.click();
  await assertLayerOpened(trigger);
  const first = rects(canvasElement);
  await settle(canvasElement);
  const settled = rects(canvasElement);
  assertNoShift(first, settled, 'after opening');
  return settled;
}

export function assertNoShift(first: Rects, settled: Rects, when: string) {
  if (!sameRect(first.layer, settled.layer)) {
    fail(
      `Paint-then-shift ${when}: first frame ${fmt(first.layer)}, settled ${fmt(settled.layer)}`,
    );
  }
}

export const fmt = (r: DOMRect) =>
  `${Math.round(r.left)}..${Math.round(r.right)} × ${Math.round(r.top)}..${Math.round(r.bottom)} (${Math.round(r.width)}w)`;

/** What the browser resolved for the open layer; appended to every failure. */
function diagnose(): string {
  const layer = document.querySelector<HTMLElement>(
    '[popover]:popover-open[id]',
  );
  if (!layer) {
    return 'no open layer';
  }
  const cs = getComputedStyle(layer);
  const read = (prop: string) => cs.getPropertyValue(prop).trim();
  return [
    `fallbacks=${read('position-try-fallbacks')}`,
    `justify-self=${read('justify-self')} align-self=${read('align-self')}`,
    `inset t/r/b/l=${read('top')}/${read('right')}/${read('bottom')}/${read('left')}`,
    `margin t/r/b/l=${read('margin-top')}/${read('margin-right')}/${read('margin-bottom')}/${read('margin-left')}`,
    `max w/h=${read('max-width')}/${read('max-height')}`,
    `inline style=${layer.getAttribute('style') ?? ''}`,
  ].join('\n  ');
}

export function fail(message: string): never {
  throw new Error(`${message}\n  ${diagnose()}`);
}

export function assertOnScreen(r: Rects, label: string, gutter = GUTTER) {
  const {layer, vw, vh} = r;
  if (
    layer.left < gutter - TOLERANCE ||
    layer.right > vw - gutter + TOLERANCE ||
    layer.top < gutter - TOLERANCE ||
    layer.bottom > vh - gutter + TOLERANCE
  ) {
    fail(
      `${label}: layer ${fmt(layer)} leaves the ${gutter}px gutter in a ${vw}×${vh} viewport`,
    );
  }
}

/** An explicit width renders at its size, or at the cap when it is larger. */
export function assertWidth(r: Rects, asked: number, label: string) {
  const expected = Math.min(asked, inlineCap(r));
  if (Math.abs(r.layer.width - expected) > TOLERANCE) {
    throw new Error(
      `${label}: asked ${asked}px, cap ${inlineCap(r)}px, rendered ${Math.round(r.layer.width)}px`,
    );
  }
}

export function assertAbove(r: Rects, label: string) {
  if (r.layer.bottom > r.trigger.top + TOLERANCE) {
    fail(
      `${label}: expected the layer above its trigger (trigger top ${Math.round(r.trigger.top)}), layer ${fmt(r.layer)}`,
    );
  }
}

export async function scrollAndSettle(canvas: HTMLElement, x: number, signal: AbortSignal) {
  signal.throwIfAborted();
  const view = storyWindow(canvas);
  view.scrollTo({left: x, top: 0, behavior: 'instant'});
  await settle(canvas);
  signal.throwIfAborted();
  await new Promise<void>(resolve => {
    const finish = () => {
      view.clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const timer = view.setTimeout(finish, 600);
    signal.addEventListener('abort', finish, {once: true});
  });
  signal.throwIfAborted();
  await settle(canvas);
  signal.throwIfAborted();
}

export function assertAboveBar(r: Rects, bar: number, label: string) {
  if (r.layer.bottom > r.vh - bar - GUTTER + TOLERANCE) {
    fail(
      `${label}: layer ends at ${r.layer.bottom}px (trigger ${fmt(r.trigger)}), under the ${bar}px bar (viewport ${r.vh}px)`,
    );
  }
}


type Readout = {
  box: string;
  within: string;
  resolved: string;
};

export function readGeometry(trigger: HTMLElement, layer: HTMLElement): Readout {
  const t = trigger.getBoundingClientRect();
  const l = layer.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const side =
    l.bottom <= t.top + 1
      ? 'above'
      : l.top >= t.bottom - 1
        ? 'below'
        : l.right <= t.left + 1
          ? 'start'
          : l.left >= t.right - 1
            ? 'end'
            : 'overlapping';
  const isBlock = side === 'above' || side === 'below';
  const align = isBlock
    ? Math.abs(l.left - t.left) <= 1
      ? 'start'
      : Math.abs(l.right - t.right) <= 1
        ? 'end'
        : Math.abs(l.left + l.width / 2 - (t.left + t.width / 2)) <= 1
          ? 'center'
          : 'slid'
    : Math.abs(l.top - t.top) <= 1
      ? 'start'
      : Math.abs(l.bottom - t.bottom) <= 1
        ? 'end'
        : Math.abs(l.top + l.height / 2 - (t.top + t.height / 2)) <= 1
          ? 'center'
          : 'slid';
  const inside =
    l.left >= GUTTER - 1 &&
    l.right <= vw - GUTTER + 1 &&
    l.top >= GUTTER - 1 &&
    l.bottom <= vh - GUTTER + 1;
  return {
    box: `layer ${Math.round(l.width)}×${Math.round(l.height)} at ${Math.round(l.left)},${Math.round(l.top)} · viewport ${vw}×${vh} · cap ${vw - 2 * GUTTER}`,
    within: inside
      ? 'inside the 16px gutters'
      : `OUTSIDE the gutters: left ${Math.round(l.left)} right ${Math.round(vw - l.right)} top ${Math.round(l.top)} bottom ${Math.round(vh - l.bottom)}`,
    resolved: `resolved ${side} / ${align} · anchor ${Math.round(t.left)},${Math.round(t.top)}`,
  };
}

