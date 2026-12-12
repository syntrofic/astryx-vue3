// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises} from '@vue/test-utils';
import Tokenizer from '../Tokenizer/Tokenizer.vue';
import Typeahead from './Typeahead.vue';

describe.each([
  {name: 'Typeahead', component: Typeahead as Component, value: null},
  {name: 'Tokenizer', component: Tokenizer as Component, value: []},
])('$name listbox identity', ({component, value}) => {
  it('keeps unique controls across SSR, hydration and focus changes, including a caller-supplied ID', async () => {
    const items = [{id: 'one', label: 'One'}, {id: 'two', label: 'Two'}];
    const searchSource = {bootstrap: () => items, search: () => items};
    function createApp() {
      const app = createSSRApp({
        render: () => h('div', ['Primary', 'Secondary', 'Custom'].map((label, index) =>
          h(component, {
            label, searchSource, value, hasEntriesOnFocus: true,
            menu: index === 2 ? {role: 'listbox', id: 'custom-menu'} : undefined,
          }),
        )),
      });
      app.config.idPrefix = 'search';
      return app;
    }

    const root = document.createElement('div');
    root.innerHTML = await renderToString(createApp());
    const inputs = () => Array.from(root.querySelectorAll<HTMLInputElement>('[role="combobox"]'));
    const references = () => inputs().map(input => input.getAttribute('aria-controls'));
    const ids = references();
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    expect(ids[0]).toMatch(/^search-/);
    expect(ids[1]).toMatch(/^search-/);
    expect(ids[2]).toBe('custom-menu');
    expect(root.querySelector('[role="listbox"]')).toBeNull();

    document.body.append(root);
    const app = createApp();
    app.mount(root);
    try {
      expect(references()).toEqual(ids);
      for (const input of inputs()) {
        input.focus();
        await flushPromises();
        await nextTick();
        const id = input.getAttribute('aria-controls')!;
        expect(document.querySelectorAll('[id="' + id + '"]')).toHaveLength(1);
        const listbox = document.getElementById(id);
        expect(listbox?.getAttribute('role')).toBe('listbox');
        expect(listbox?.textContent).toContain('One');
        expect(references()).toEqual(ids);
        input.blur();
        await nextTick();
      }
    } finally {
      app.unmount();
      root.remove();
    }
  });
});
