// Copyright (c) Meta Platforms, Inc. and affiliates.
import {nextTick} from 'vue';

export function expectTableStory(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) throw new Error(message);
}

export function tableStoryWindow(element: Element) {
  const view = element.ownerDocument.defaultView;
  expectTableStory(view, 'Expected a preview window for the table story');
  return view;
}

export async function waitForTableStory(
  element: Element,
  signal: AbortSignal,
  ready: () => boolean,
  message: string,
) {
  const view = tableStoryWindow(element);
  const start = view.performance.now();
  while (!signal.aborted && !ready()) {
    expectTableStory(view.performance.now() - start < 1500, message);
    await new Promise<void>((resolve) =>
      view.requestAnimationFrame(() => resolve()),
    );
  }
}

function normalized(text: string | null | undefined) {
  return (text ?? '').replace(/\s+/g, ' ').trim();
}

function nameOf(element: HTMLElement) {
  const ids = element
    .getAttribute('aria-labelledby')
    ?.split(/\s+/)
    .filter(Boolean);
  if (ids?.length) {
    const document = element.ownerDocument;
    const label = normalized(
      ids.map((id) => document.getElementById(id)?.textContent).join(' '),
    );
    if (label) return label;
  }
  const label = element.getAttribute('aria-label');
  if (label) return normalized(label);
  if (element.tagName === 'INPUT') {
    const labels = (element as HTMLInputElement).labels;
    if (labels?.length)
      return normalized(
        Array.from(labels, (label) => label.textContent).join(' '),
      );
  }
  return normalized(element.textContent);
}

export function findNamedTablePart<T extends HTMLElement>(
  canvas: HTMLElement,
  selector: string,
  name: string,
): T | undefined {
  return Array.from(canvas.querySelectorAll<T>(selector)).find(
    (element) =>
      !element.closest('[hidden], [aria-hidden="true"], [inert]') &&
      nameOf(element) === name,
  );
}

export function requireNamedTablePart<T extends HTMLElement>(
  canvas: HTMLElement,
  selector: string,
  name: string,
): T {
  const found = findNamedTablePart<T>(canvas, selector, name);
  expectTableStory(found, `Expected table story control “${name}”`);
  return found;
}

export function expectTableText(canvas: HTMLElement, text: string) {
  const found = Array.from(canvas.querySelectorAll<HTMLElement>('*')).some(
    (element) =>
      normalized(element.textContent) === text &&
      !element.closest('[hidden], [aria-hidden="true"], [inert]'),
  );
  expectTableStory(found, `Expected table story text “${text}”`);
}

export async function clickTablePart(target: HTMLElement) {
  target.focus({preventScroll: true});
  target.click();
  await nextTick();
}

/** Untrusted DOM events do not run the browser's default Enter activation. */
export async function enterTableButton(target: HTMLButtonElement) {
  const view = tableStoryWindow(target);
  expectTableStory(
    target.ownerDocument.activeElement === target,
    'Enter target lost keyboard focus',
  );
  const accepted = target.dispatchEvent(
    new view.KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    }),
  );
  if (accepted && target.ownerDocument.activeElement === target) target.click();
  target.dispatchEvent(
    new view.KeyboardEvent('keyup', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    }),
  );
  await nextTick();
}
