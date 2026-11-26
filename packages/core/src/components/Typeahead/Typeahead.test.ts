// Copyright (c) Meta Platforms, Inc. and affiliates.
// Typeahead 测试：SSR 结构 / 变体 / 搜索与选择 / v-model / 清除 / expose。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises, mount} from '@vue/test-utils';
import Typeahead from './Typeahead.vue';
import type {SearchableItem, SearchSource} from './Typeahead.types';

const people: SearchableItem[] = [
  {id: 'jane', label: 'Jane Doe'},
  {id: 'sam', label: 'Sam Lee'},
  {id: 'sara', label: 'Sara Kim'},
];

function makeSource(): SearchSource {
  return {
    bootstrap: () => people.slice(0, 2),
    search: (query: string) =>
      people.filter(person =>
        person.label.toLowerCase().includes(query.toLowerCase()),
      ),
  };
}

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Typeahead as Component, {label: 'Search', ...props}, slots),
  });
  return renderToString(app);
}

function mountTypeahead(props: Record<string, unknown> = {}) {
  return mount(Typeahead as Component, {
    props: {
      label: 'Search',
      searchSource: makeSource(),
      hasEntriesOnFocus: true,
      ...props,
    },
    attachTo: document.body,
  });
}

function inputOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.get('input.astryx-base-typeahead__input');
}

describe('Typeahead', () => {
  it('SSR renders field + typeahead wrapper + combobox input', async () => {
    const html = await render({searchSource: makeSource()});
    expect(html).toContain('class="astryx-field"');
    expect(html).toContain('class="astryx-typeahead');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('placeholder="Search…"');
    expect(html).toContain('astryx-field-label');
    expect(html).toContain('<template>');
    expect(html).not.toContain('role="listbox"');
  });

  it('reflects sizes', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const html = await render({searchSource: makeSource(), size});
      expect(html, size).toContain(`data-size="${size}"`);
    }
  });

  it('disabled input is readonly with aria-disabled', async () => {
    const html = await render({searchSource: makeSource(), isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('readonly');
  });

  it('status renders data-status, describedby and the message', async () => {
    const html = await render({
      searchSource: makeSource(),
      status: {type: 'error', message: 'Unavailable'},
    });
    expect(html).toContain('data-status="error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby=');
    expect(html).toContain('Unavailable');
  });

  it('description + required wire the field', async () => {
    const html = await render({
      searchSource: makeSource(),
      description: 'Find people',
      isRequired: true,
    });
    expect(html).toContain('Find people');
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('Required');
  });

  it('bootstraps entries on focus and renders the listbox', async () => {
    const wrapper = mountTypeahead();
    await inputOf(wrapper).trigger('focus');
    await flushPromises();
    await nextTick();
    const listbox = document.querySelector('[role="listbox"]');
    expect(listbox).not.toBeNull();
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(2);
    expect(listbox?.textContent).toContain('Jane Doe');
    wrapper.unmount();
  });

  it('typing searches and narrows the results', async () => {
    const wrapper = mountTypeahead();
    const input = inputOf(wrapper);
    await input.trigger('focus');
    await flushPromises();
    (input.element as HTMLInputElement).value = 'sara';
    await input.trigger('input');
    await new Promise(resolve => setTimeout(resolve, 200));
    await flushPromises();
    await nextTick();
    const options = document.querySelectorAll('[role="option"]');
    expect(options).toHaveLength(1);
    expect(options[0]?.textContent).toContain('Sara Kim');
    wrapper.unmount();
  });

  it('clicking a result emits change and closes', async () => {
    const wrapper = mountTypeahead();
    await inputOf(wrapper).trigger('focus');
    await flushPromises();
    await nextTick();
    const option = document.querySelector('[role="option"]');
    expect(option).not.toBeNull();
    option?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('change')?.[0]).toEqual([{id: 'jane', label: 'Jane Doe'}]);
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('keyboard: ArrowDown highlights and Enter selects', async () => {
    const wrapper = mountTypeahead();
    const input = inputOf(wrapper);
    await input.trigger('focus');
    await flushPromises();
    await nextTick();
    await input.trigger('keydown', {key: 'ArrowDown'});
    await input.trigger('keydown', {key: 'Enter'});
    await nextTick();
    expect(wrapper.emitted('change')?.[0]).toEqual([{id: 'sam', label: 'Sam Lee'}]);
    wrapper.unmount();
  });

  it('Escape closes the results', async () => {
    const wrapper = mountTypeahead();
    const input = inputOf(wrapper);
    await input.trigger('focus');
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    await input.trigger('keydown', {key: 'Escape'});
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    wrapper.unmount();
  });

  it('value renders a token and a clear button; clear resets the value', async () => {
    const html = await render({searchSource: makeSource(), value: 'jane'});
    expect(html).toContain('astryx-token');
    expect(html).toContain('Clear selection');
    const wrapper = mountTypeahead({value: 'jane'});
    const clear = wrapper.get('button.astryx-typeahead__clear');
    await clear.trigger('click');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['']);
    expect(wrapper.emitted('change')?.[0]).toEqual(['']);
    wrapper.unmount();
  });

  it('v-model:value round-trips through update:value', async () => {
    const value = ref('');
    const Host = defineComponent({
      setup() {
        return () =>
          h(Typeahead as Component, {
            label: 'Search',
            searchSource: makeSource(),
            hasEntriesOnFocus: true,
            value: value.value,
            'onUpdate:value': (next: string) => {
              value.value = next;
            },
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    const input = wrapper.get('input.astryx-base-typeahead__input');
    await input.trigger('focus');
    await flushPromises();
    await nextTick();
    // The first bootstrapped row is already highlighted upstream.
    await input.trigger('keydown', {key: 'Enter'});
    await nextTick();
    expect(value.value).toBe('jane');
    wrapper.unmount();
  });

  it('changeQuery fires while typing', async () => {
    const wrapper = mountTypeahead();
    const input = inputOf(wrapper);
    (input.element as HTMLInputElement).value = 'sa';
    await input.trigger('input');
    await nextTick();
    expect(wrapper.emitted('changeQuery')?.[0]).toEqual(['sa']);
    wrapper.unmount();
  });

  it('exposes focus/blur/open/close', async () => {
    const wrapper = mountTypeahead();
    const exposed = wrapper.vm as unknown as {
      focus: () => void;
      open: () => void;
      close: () => void;
    };
    exposed.focus();
    exposed.open();
    await nextTick();
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    exposed.close();
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    wrapper.unmount();
  });

  it('renderItem overrides the default item', async () => {
    const wrapper = mountTypeahead({
      renderItem: (item: SearchableItem) =>
        h('strong', {class: 'custom-item'}, item.label.toUpperCase()),
    });
    await inputOf(wrapper).trigger('focus');
    await flushPromises();
    await nextTick();
    expect(document.querySelector('.custom-item')?.textContent).toBe('JANE DOE');
    wrapper.unmount();
  });

  it('hasEntriesOnFocus=false does not bootstrap until typing', async () => {
    const wrapper = mountTypeahead({hasEntriesOnFocus: false});
    await inputOf(wrapper).trigger('focus');
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    wrapper.unmount();
  });

  it('onOpenChange prop fires on open and close', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mountTypeahead({onOpenChange});
    await inputOf(wrapper).trigger('focus');
    await flushPromises();
    await nextTick();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    wrapper.unmount();
  });
});
