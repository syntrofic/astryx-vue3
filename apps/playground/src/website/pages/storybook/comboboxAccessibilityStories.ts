// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import {Selector, type SelectorProps} from '@syntrofic/core/Selector';
import type {Fixture} from './storyCatalog';

const options = [
  {value: 'apple', label: 'Apple'},
  {value: 'banana', label: 'Banana'},
];

function waitFor<T>(
  view: Window,
  signal: AbortSignal,
  read: () => T | null,
  message: string,
): Promise<T | null> {
  return new Promise((resolve, reject) => {
    let frame = 0;
    const limit = view.performance.now() + 1500;
    function finish() {
      view.cancelAnimationFrame(frame);
      signal.removeEventListener('abort', cancel);
    }
    function cancel() {
      finish();
      resolve(null);
    }
    function check() {
      if (signal.aborted) return cancel();
      const result = read();
      if (result != null) {
        finish();
        resolve(result);
      } else if (view.performance.now() > limit) {
        finish();
        reject(new Error(message));
      } else {
        frame = view.requestAnimationFrame(check);
      }
    }
    signal.addEventListener('abort', cancel, {once: true});
    check();
  });
}

function accessibleName(element: HTMLElement): string {
  const doc = element.ownerDocument;
  const references = (element.getAttribute('aria-labelledby') ?? '').split(/\s+/);
  const labelledBy = references.map(id => doc.getElementById(id)?.textContent ?? '').join(' ').trim();
  const labels = 'labels' in element
    ? Array.from((element as HTMLButtonElement).labels ?? [], label => label.textContent ?? '').join(' ').trim()
    : '';
  const name = labelledBy || element.getAttribute('aria-label') || labels || element.textContent || '';
  return name.replace(/\s+/g, ' ').trim();
}

function isVisible(element: HTMLElement, view: Window): boolean {
  return !element.closest('[hidden], [aria-hidden="true"], [inert]')
    && element.getClientRects().length > 0
    && view.getComputedStyle(element).visibility === 'visible';
}

function findFruitTrigger(canvas: HTMLElement, search = false) {
  const role = search ? 'button:not([role]), button[role="button"]' : 'button[role="combobox"]';
  return [...canvas.querySelectorAll<HTMLButtonElement>(role)].find(button => {
    const label = accessibleName(button);
    return /^Fruit(?:\s|$)/u.test(label);
  });
}

function openSelector(canvas: HTMLElement, search = false) {
  const trigger = findFruitTrigger(canvas, search);
  if (!trigger) throw new Error('The Fruit Selector trigger is missing');
  trigger.focus();
  trigger.click();
}

function fixture(name: string, props: Partial<SelectorProps> = {}, play?: Fixture['play']): Fixture {
  return {
    name,
    layout: 'centered',
    play,
    view: defineComponent({
      setup: () => () => h('div', {style: {width: '280px'}}, [
        h(Selector, {label: 'Fruit', options, onChange: () => {}, ...props}),
      ]),
    }),
  };
}

const fixtures: readonly Fixture[] = [
  fixture('SelectorClosed'),
  fixture('SelectorOpen', {}, async (canvas, signal) => {
    const view = canvas.ownerDocument.defaultView;
    if (!view || signal.aborted) return;
    openSelector(canvas);
    await waitFor(view, signal, () => {
      const trigger = findFruitTrigger(canvas);
      return trigger?.getAttribute('aria-expanded') === 'true' ? trigger : null;
    }, 'The Fruit combobox did not expand');
  }),
  fixture('SelectorReadOnly', {isReadOnly: true, value: 'apple'}),
  fixture('SelectorBusy', {isLoading: true}),
  fixture('SelectorSheetOpen', {presentation: 'bottom-sheet'}, async (canvas, signal) => {
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    if (!view || signal.aborted) return;
    openSelector(canvas);
    await waitFor(view, signal, () => {
      const sheets = doc.body.querySelectorAll<HTMLElement>('dialog[open], [role="dialog"]:not(dialog)');
      return [...sheets].find(sheet => accessibleName(sheet) === 'Fruit' && isVisible(sheet, view)) ?? null;
    }, 'The Fruit BottomSheet dialog did not become visible');
  }),
  fixture('SelectorSearchActive', {hasSearch: true}, async (canvas, signal) => {
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    if (!view || signal.aborted) return;
    openSelector(canvas, true);
    const search = await waitFor(view, signal, () => {
      const fields = doc.body.querySelectorAll<HTMLInputElement>('input[role="combobox"]');
      return [...fields].find(field => accessibleName(field) === 'Search options'
        && field === doc.activeElement && isVisible(field, view)) ?? null;
    }, 'The Search options combobox did not receive focus');
    if (search == null || signal.aborted) return;
    const arrow = {key: 'ArrowDown', code: 'ArrowDown', bubbles: true, cancelable: true, composed: true};
    search.dispatchEvent(new view.KeyboardEvent('keydown', arrow));
    search.dispatchEvent(new view.KeyboardEvent('keyup', arrow));
    await waitFor(view, signal, () => search.hasAttribute('aria-activedescendant') ? search : null,
      'ArrowDown did not activate a result in the Search options combobox');
  }),
];

export default fixtures;
