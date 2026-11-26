// Copyright (c) Meta Platforms, Inc. and affiliates.
export const FULL_BLEED_FIXTURE_PADDING = 16;
export const CLAMP_FIXTURE_PADDING = 8;

const closeEnough = 0.5;
const px = (value: string) => Number.parseFloat(value);
const rect = (element: Element) => element.getBoundingClientRect();
const style = (element: HTMLElement) => element.ownerDocument.defaultView!.getComputedStyle(element);

function inlineAxis(element: HTMLElement) {
  return style(element).direction === 'rtl'
    ? {start: (box: DOMRect) => -box.right, end: (box: DOMRect) => -box.left}
    : {start: (box: DOMRect) => box.left, end: (box: DOMRect) => box.right};
}

function same(label: string, actual: number, expected: number) {
  if (!Number.isFinite(actual) || !Number.isFinite(expected) || Math.abs(actual - expected) > closeEnough) {
    throw new Error(`${label}: expected ${expected.toFixed(2)}px, received ${actual.toFixed(2)}px`);
  }
}

function find(root: ParentNode, selector: string) {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Full-bleed geometry fixture is missing ${selector}`);
  return element;
}

/** Resolve custom properties through layout so lengths such as rem are measured in px. */
function resolveLength(element: HTMLElement, property: string) {
  if (!style(element).getPropertyValue(property).trim()) {
    throw new Error(`LayoutHeader did not publish ${property}`);
  }
  const probe = element.ownerDocument.createElement('div');
  probe.style.position = 'absolute';
  probe.style.width = `var(${property})`;
  element.append(probe);
  try {
    return px(style(probe).width);
  } finally {
    probe.remove();
  }
}

function readyFrame(view: Window, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    const id = view.requestAnimationFrame(done);
    signal.addEventListener('abort', done, {once: true});
    function done() {
      view.cancelAnimationFrame(id);
      signal.removeEventListener('abort', done);
      resolve();
    }
    if (signal.aborted) done();
  });
}

const stripSelector = '.astryx-tab-strip';
const firstStopSelector = '[data-tab-value="home"]';
const labelSelector = '.astryx-tab__label-text';
const lastStopSelector = '[data-tab-menu]';

function headerParts(wrapper: HTMLElement) {
  const header = find(wrapper, '.astryx-layout-header');
  const inner = find(header, ':scope > :first-child');
  const nav = find(wrapper, '.astryx-tab-list');
  const strip = find(nav, stripSelector);
  const firstStop = find(strip, firstStopSelector);
  const indicator = find(firstStop, '.astryx-tab-indicator[data-selected="selected"]');
  const innerStyle = style(inner);
  const stripStyle = style(strip);
  return {
    headerRect: rect(header),
    dividerWidth: px(style(header).borderBlockEndWidth),
    innerRect: rect(inner),
    padStart: px(innerStyle.paddingInlineStart),
    padEnd: px(innerStyle.paddingInlineEnd),
    padBlockEnd: px(innerStyle.paddingBlockEnd),
    varStart: resolveLength(inner, '--container-padding-inline-start'),
    varEnd: resolveLength(inner, '--container-padding-inline-end'),
    varBlockEnd: resolveLength(inner, '--container-padding-block-end'),
    nav,
    navRect: rect(nav),
    strip,
    stripRect: rect(strip),
    stripPadStart: px(stripStyle.paddingInlineStart),
    stripPadEnd: px(stripStyle.paddingInlineEnd),
    firstStop,
    firstStopRect: rect(firstStop),
    firstStopPad: px(style(firstStop).paddingInlineStart),
    indicatorRect: rect(indicator),
  };
}

function assertHeaderSeam(name: string, parts: ReturnType<typeof headerParts>) {
  const {start} = inlineAxis(parts.strip);
  same(`${name}: published inline-start inset`, parts.varStart, parts.padStart);
  same(`${name}: published inline-end inset`, parts.varEnd, parts.padEnd);
  same(`${name}: block-end padding docked`, parts.padBlockEnd, 0);
  same(`${name}: published block-end inset`, parts.varBlockEnd, parts.padBlockEnd);
  same(`${name}: tab row on the header content edge`, parts.navRect.bottom, parts.innerRect.bottom);

  const dividerTop = parts.headerRect.bottom - parts.dividerWidth;
  const overhang = parts.indicatorRect.height - parts.dividerWidth;
  same(`${name}: underline docks on the divider`, parts.indicatorRect.bottom, parts.headerRect.bottom);
  same(`${name}: underline top relative to the divider rail`, parts.indicatorRect.top - dividerTop, -overhang);
  same(`${name}: strip box start on the header edge`, start(parts.stripRect), start(parts.headerRect));
  same(`${name}: strip pad-back start`, parts.stripPadStart, Math.max(parts.padStart - parts.firstStopPad, 0));
  same(`${name}: first stop content on the start inset`,
    start(parts.firstStopRect) + parts.firstStopPad, start(parts.headerRect) + parts.padStart);
}

export async function playFullBleedGeometry(canvas: HTMLElement, signal: AbortSignal) {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view || signal.aborted) return;
  await doc.fonts.ready;
  await readyFrame(view, signal);
  await readyFrame(view, signal);
  if (signal.aborted) return;

  const fixture = (name: string) => find(canvas, `[data-full-bleed-fixture="${name}"]`);
  const hug = fixture('hug');
  const hugStrip = find(hug, stripSelector);
  const hugStop = find(hugStrip, firstStopSelector);
  const hugLabel = find(hugStop, labelSelector);
  const fill = fixture('fill');
  const fillStrip = find(fill, stripSelector);
  const fillMenu = find(fillStrip, lastStopSelector);

  const {start, end} = inlineAxis(hugStrip);
  const hugStart = start(rect(hug));
  const inset = hugStart + FULL_BLEED_FIXTURE_PADDING;
  const insetEnd = end(rect(fill)) - FULL_BLEED_FIXTURE_PADDING;
  const stopPadding = px(style(hugStop).paddingInlineStart);
  const menuPaddingEnd = px(style(fillMenu).paddingInlineEnd);
  same('strip box start', start(rect(hugStrip)), hugStart);
  same('first label start', start(rect(hugLabel)), inset);
  same('stop padding coupling', px(style(hugStrip).paddingInlineStart), FULL_BLEED_FIXTURE_PADDING - stopPadding);
  same('first stop content start', start(rect(hugStop)) + stopPadding, inset);
  same('TabMenu padding coupling', px(style(fillStrip).paddingInlineEnd), FULL_BLEED_FIXTURE_PADDING - menuPaddingEnd);
  same('last stop content end', end(rect(fillMenu)) - menuPaddingEnd, insetEnd);

  const clamp = fixture('clamp');
  const clampStrip = find(clamp, stripSelector);
  const clampStop = find(clampStrip, firstStopSelector);
  const clampLabel = find(clampStop, labelSelector);
  const clampInset = px(style(clampStop).paddingInlineStart);
  const clampStart = start(rect(clamp));
  same('clamp strip box start', start(rect(clampStrip)), clampStart);
  same('clamp strip pad-back', px(style(clampStrip).paddingInlineStart), 0);
  same('clamp preserves stop inset', start(rect(clampLabel)), clampStart + clampInset);
  if (clampInset <= CLAMP_FIXTURE_PADDING) {
    throw new Error(`clamp fixture: stop inset ${clampInset}px must exceed wrapper inset ${CLAMP_FIXTURE_PADDING}px`);
  }

  const noop = find(fixture('noop'), stripSelector);
  const control = find(fixture('noop-control'), stripSelector);
  same('no-op strip start', start(rect(noop)), start(rect(control)));
  same('no-op strip end', end(rect(noop)), end(rect(control)));
  same('no-op strip padding', px(style(noop).paddingInlineStart), px(style(control).paddingInlineStart));

  const dock = headerParts(fixture('header-dock'));
  assertHeaderSeam('header-dock', dock);
  const dockSlot = dock.nav.parentElement;
  if (!dockSlot) throw new Error('header-dock: tab stack slot did not render');
  same('header-dock: first label on the start inset',
    start(rect(find(dock.firstStop, labelSelector))), start(dock.headerRect) + dock.padStart);
  same('header-dock: strip end bleeds past its stack slot', end(dock.navRect), end(rect(dockSlot)) + dock.padEnd);

  const headerFill = headerParts(fixture('header-fill'));
  assertHeaderSeam('header-fill', headerFill);
  if (Math.abs(headerFill.padStart - dock.padStart) < closeEnough) {
    throw new Error(`header-fill and header-dock measured the same padding step (${dock.padStart.toFixed(2)}px)`);
  }
  const headerFillMenu = find(headerFill.strip, lastStopSelector);
  const headerMenuPadding = px(style(headerFillMenu).paddingInlineEnd);
  same('header-fill: strip box end on the header edge', end(headerFill.stripRect), end(headerFill.headerRect));
  same('header-fill: strip pad-back end', headerFill.stripPadEnd, Math.max(headerFill.padEnd - headerMenuPadding, 0));
  same('header-fill: last stop content on the end inset',
    end(rect(headerFillMenu)) - headerMenuPadding, end(headerFill.headerRect) - headerFill.padEnd);
}
