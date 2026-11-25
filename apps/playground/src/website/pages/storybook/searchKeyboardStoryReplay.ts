// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

export function replaySearchKeyboard(role: 'combobox' | 'searchbox', label?: string): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const doc = canvas.ownerDocument;
    const input = await waitForStoryElement(canvas, signal, () => {
      const root = label === undefined ? canvas : doc;
      const fields = Array.from(root.querySelectorAll<HTMLInputElement>(`input[role="${role}"]`))
        .filter(field => (label === undefined || field.getAttribute('aria-label') === label) &&
          field.getClientRects().length > 0);
      if (fields.length > 1) throw new Error('Expected one visible search input');
      return fields[0];
    });
    input.focus();
    input.click();
    await waitForStoryElement(canvas, signal, () => doc.activeElement === input ? input : undefined);
    if (input.getAttribute('enterkeyhint') !== 'search' || input.getAttribute('autocorrect') !== 'off') {
      throw new Error('Expected the Search key hint and autocorrection disabled');
    }
  };
}
