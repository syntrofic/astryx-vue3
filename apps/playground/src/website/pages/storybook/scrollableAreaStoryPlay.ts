// Copyright (c) Meta Platforms, Inc. and affiliates.

function find<T extends HTMLElement>(canvas: HTMLElement, selector: string): T {
  const element = canvas.querySelector<T>(selector);
  if (element == null) throw new Error(`ScrollableArea fixture is missing ${selector}`);
  return element;
}

function expectState(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function nextFrame(view: Window, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  return new Promise(resolve => {
    const id = view.requestAnimationFrame(finish);
    signal.addEventListener('abort', finish, {once: true});
    function finish() {
      view.cancelAnimationFrame(id);
      signal.removeEventListener('abort', finish);
      resolve();
    }
  });
}

async function until(view: Window, signal: AbortSignal, predicate: () => boolean, message: string): Promise<boolean> {
  const deadline = view.performance.now() + 1500;
  while (!signal.aborted) {
    if (predicate()) return true;
    if (view.performance.now() >= deadline) throw new Error(message);
    await nextFrame(view, signal);
  }
  return false;
}

export async function conditionalKeyboardPlay(canvas: HTMLElement, signal: AbortSignal) {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view || signal.aborted) return;
  const button = find<HTMLButtonElement>(canvas, 'button');
  const viewport = find(canvas, '[data-evidence="conditional-tabindex"]');
  const readOverflow = () => view.getComputedStyle(viewport).overflowY;
  const readTabIndex = () => viewport.getAttribute('tabindex');

  if (!await until(view, signal, () => readOverflow() === 'clip' && readTabIndex() === null,
    'The fitting viewport should be clipped and skipped by Tab')) return;
  button.focus();
  button.click();
  if (!await until(view, signal, () => readOverflow() === 'auto' && readTabIndex() === '0',
    'The overflowing viewport should scroll and join the tab order')) return;

  viewport.focus();
  expectState(doc.activeElement === viewport, 'The scroll viewport must accept keyboard focus');
  expectState(viewport.getAttribute('data-scroll-block-start') === 'true', 'The viewport must start at the block edge');
  viewport.scrollTop = 40;
  if (!await until(view, signal, () => !viewport.hasAttribute('data-scroll-block-start'),
    'The scroll observation should leave the block-start edge')) return;

  button.click();
  if (!await until(view, signal, () => readOverflow() === 'clip' && readTabIndex() === '-1',
    'Removing overflow must keep current focus without leaving a tab stop')) return;
  expectState(doc.activeElement === viewport, 'Removing overflow must preserve focus on the viewport');
  viewport.blur();
  await until(view, signal, () => readTabIndex() === null, 'The fitting viewport must remove its tabindex after blur');
}

export async function fittingStickyPlay(canvas: HTMLElement, signal: AbortSignal) {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view || signal.aborted) return;
  await doc.fonts.ready;
  await nextFrame(view, signal);
  await nextFrame(view, signal);
  if (signal.aborted) return;

  const outer = find(canvas, '[data-sticky-outer="true"]');
  const fitting = find(canvas, '[data-sticky-fitting-area="true"]');
  const contained = find(canvas, '[data-sticky-contained-area="true"]');
  const sticky = find(canvas, '[data-sticky-passthrough="true"]');
  const fittingStyle = view.getComputedStyle(fitting);
  const containedStyle = view.getComputedStyle(contained);
  expectState(fittingStyle.overflowX === 'clip' && fittingStyle.overflowY === 'clip' && !fitting.hasAttribute('tabindex'),
    'The automatic fitting viewport should clip without becoming a tab stop');
  expectState(containedStyle.overflowX === 'hidden' && containedStyle.overflowY === 'auto' && !contained.hasAttribute('tabindex'),
    'The explicit fitting viewport should keep its scroll boundary without becoming a tab stop');

  outer.scrollTop = 200;
  outer.dispatchEvent(new view.Event('scroll'));
  await nextFrame(view, signal);
  await nextFrame(view, signal);
  if (signal.aborted) return;

  expectState(Math.abs(sticky.getBoundingClientRect().top - outer.getBoundingClientRect().top) <= 2,
    'The fitting inner viewport should let the outer viewport own the sticky position');
  outer.dataset.stickyPassthroughVerified = 'true';
}

export async function rtlProbePlay(canvas: HTMLElement, signal: AbortSignal) {
  const view = canvas.ownerDocument.defaultView;
  if (!view || signal.aborted) return;
  const button = find<HTMLButtonElement>(canvas, '[data-rtl-scroll-button="true"]');
  const viewport = find(canvas, '[data-rtl-scroll-probe="true"]');
  if (!await until(view, signal, () => viewport.getAttribute('data-scrollable-inline') === 'true' &&
    viewport.getAttribute('data-scroll-inline-start') === 'true', 'The probe should start at the logical inline edge')) return;
  button.focus();
  button.click();
  await until(view, signal, () => !viewport.hasAttribute('data-scroll-inline-start'),
    'The probe should leave the logical inline-start edge after scrolling');
}
