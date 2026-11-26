// Copyright (c) Meta Platforms, Inc. and affiliates.

import {nextTick} from 'vue';
import {layerLayoutRect} from './layerStoryGeometry';

type IncrementalMode = 'append' | 'above' | 'scrolled' | 'below' | 'resting';

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/** Mirror a typed query as character edits so each request can be superseded. */
export async function typeStoryQuery(input: HTMLInputElement, query: string, signal: AbortSignal) {
  const view = input.ownerDocument.defaultView;
  check(view, 'The typeahead replay requires a browser window.');
  input.focus();
  for (const character of query) {
    signal.throwIfAborted();
    const keyboard = {key: character, bubbles: true, cancelable: true, composed: true};
    const edit = {data: character, inputType: 'insertText', bubbles: true, composed: true};
    const keyAccepted = input.dispatchEvent(new view.KeyboardEvent('keydown', keyboard)) &&
      input.dispatchEvent(new view.KeyboardEvent('keypress', keyboard));
    if (keyAccepted && !input.readOnly && !input.disabled &&
        input.dispatchEvent(new view.InputEvent('beforeinput', {...edit, cancelable: true}))) {
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      input.setRangeText(character, start, end, 'end');
      input.dispatchEvent(new view.InputEvent('input', edit));
    }
    input.dispatchEvent(new view.KeyboardEvent('keyup', keyboard));
    await nextTick();
  }
}

export function openTypeaheadListbox(input: HTMLInputElement): HTMLElement | null {
  if (input.getAttribute('aria-expanded') !== 'true') return null;
  const id = input.getAttribute('aria-controls');
  const controlled = id ? input.ownerDocument.getElementById(id) : null;
  const listbox = controlled?.matches('[role="listbox"]') ? controlled :
    controlled?.querySelector<HTMLElement>('[role="listbox"]');
  return listbox?.getClientRects().length && !listbox.closest('[aria-hidden="true"], [inert]') ? listbox : null;
}

export function incrementalPlay(mode: IncrementalMode) {
  return async (canvas: HTMLElement, signal: AbortSignal) => {
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    const input = canvas.querySelector<HTMLInputElement>('[role="combobox"]');
    check(view && input, 'The Assign to combobox is missing.');
    const until = async (predicate: () => boolean, message: string) => {
      const expires = view.performance.now() + 3000;
      while (!predicate()) {
        signal.throwIfAborted();
        check(view.performance.now() < expires, message);
        await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
      }
      signal.throwIfAborted();
    };
    const listbox = () => openTypeaheadListbox(input);
    const options = () => [...(listbox()?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
      .filter(option => option.getClientRects().length > 0 && !option.closest('[aria-hidden="true"], [inert]'));
    const layoutRect = (option: HTMLElement) => {
      const layer = option.closest<HTMLElement>('.astryx-layer__root');
      return layer ? layerLayoutRect(layer, view, option) : option.getBoundingClientRect();
    };
    const pressKey = (key: string) => {
      const event = {key, code: key, bubbles: true, cancelable: true, composed: true};
      input.dispatchEvent(new view.KeyboardEvent('keydown', event));
      (doc.activeElement ?? input).dispatchEvent(new view.KeyboardEvent('keyup', event));
    };
    const labels = () => options().map(option => option.textContent?.trim());
    const selectKeyboardRow = async () => {
      pressKey('Enter');
      await until(() => {
        // A still-open suggestion row is not the selected field value.
        const token = canvas.querySelector('.astryx-typeahead__token-button');
        return token?.textContent?.trim() === 'Benita Ruiz' &&
          input.getAttribute('aria-expanded') === 'false';
      }, 'Enter did not commit the keyboard-highlighted person to the field.');
    };

    const isAlex = mode === 'scrolled' || mode === 'below';
    await typeStoryQuery(input, isAlex ? 'alex' : 'ben', signal);
    await until(() => options().length === (mode === 'scrolled' ? 12 : 2), 'The local results did not appear.');
    const [first] = options();
    check(first, 'The first local option is missing.');
    const firstTop = layoutRect(first).top;

    let active: string | null = null;
    let scroller: HTMLElement | null = null;
    let scrolledTo = 0;
    let lastShownTop = 0;
    if (mode === 'append' || mode === 'resting') {
      check(input.getAttribute('aria-busy') === 'true', 'The typeahead was not busy after showing the local results.');
      check(labels().join('|') === 'Ben Ortiz|Benita Ruiz', 'The local results differ from the directory fixture.');
      pressKey('ArrowDown');
      await until(() => input.getAttribute('aria-activedescendant') === options()[1]?.id, 'Arrow Down did not move the highlight.');
      active = input.getAttribute('aria-activedescendant');
      check(active, 'The combobox has no active option.');
    } else if (mode === 'above') {
      check(layoutRect(first).bottom <= input.getBoundingClientRect().top, 'The initial results did not open above the field.');
    } else if (mode === 'below') {
      check(firstTop >= input.getBoundingClientRect().bottom, 'The initial results did not open below the field.');
    } else {
      const popup = listbox();
      check(popup, 'The scrolling listbox is missing.');
      scroller = popup.scrollHeight > popup.clientHeight ? popup : popup.parentElement;
      check(scroller, 'The scrolling element is missing.');
      scroller.scrollTop = scroller.scrollHeight;
      scrolledTo = scroller.scrollTop;
      check(scrolledTo > 0, 'The partial list could not scroll.');
      const lastShown = options().find(option => option.textContent?.trim() === 'Alex L. Local');
      check(lastShown, 'The last local option did not render.');
      lastShownTop = layoutRect(lastShown).top;
    }

    const expectedCount = mode === 'scrolled' ? 20 : mode === 'below' ? 10 : 4;
    await until(() => !input.hasAttribute('aria-busy') && options().length === expectedCount, 'The server results did not append.');
    if (mode === 'resting') {
      const appended = options().find(option => option.textContent?.trim() === 'Ben Shah');
      check(appended, 'The appended Ben Shah option is missing.');
      appended.dispatchEvent(new view.MouseEvent('mouseover', {bubbles: true}));
      appended.dispatchEvent(new view.MouseEvent('mouseenter'));
    }
    if (mode === 'append' || mode === 'resting') {
      check(labels().join('|') === 'Ben Ortiz|Benita Ruiz|Ben Shah|Bennett Cole', 'The server results reordered the local options.');
      check(input.getAttribute('aria-activedescendant') === active, 'An appended option took the keyboard highlight.');
      await selectKeyboardRow();
    } else if (mode === 'scrolled') {
      check(scroller && Math.abs(scroller.scrollTop - scrolledTo) < 1, 'Appending results changed the scroll offset.');
      const lastShown = options().find(option => option.textContent?.trim() === 'Alex L. Local');
      check(lastShown && Math.abs(layoutRect(lastShown).top - lastShownTop) < 1, 'Appending results moved the last local row.');
    } else {
      const [firstAfterAppend] = options();
      check(firstAfterAppend && Math.abs(layoutRect(firstAfterAppend).top - firstTop) < 1,
        'Appending results moved the first local row.');
      if (mode === 'below') {
        const popup = listbox()?.getBoundingClientRect();
        check(popup && popup.top >= input.getBoundingClientRect().bottom - 1 && popup.bottom <= view.innerHeight,
          'The expanded popup did not stay below the field within the viewport.');
      }
    }
  };
}
