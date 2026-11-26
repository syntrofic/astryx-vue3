// Copyright (c) Meta Platforms, Inc. and affiliates.
// MultiSelector 测试：SSR 结构 / triggerDisplay / 多选行为 / 全选 / 清除 / 搜索。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import MultiSelector from './MultiSelector.vue';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(MultiSelector as Component, props),
  });
  return renderToString(app);
}

function mountSelector(props: Record<string, unknown> = {}) {
  return mount(MultiSelector as Component, {
    props: {
      label: 'Fruit',
      options: ['Apple', 'Banana', 'Cherry'],
      value: [],
      ...props,
    },
    attachTo: document.body,
  });
}

function listbox(): HTMLElement | null {
  return document.querySelector('[role="listbox"]');
}
function options(): HTMLElement[] {
  return Array.from(document.querySelectorAll('[role="option"]'));
}
function triggerOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.get('button.astryx-multi-selector__trigger');
}

describe('MultiSelector', () => {
  it('SSR renders field + control with reflected data attributes', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple', 'Banana'],
      value: ['Apple'],
    });
    expect(html).toContain('class="astryx-field"');
    expect(html).toContain('astryx-multi-selector');
    expect(html).toContain('data-variant="input"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('1 selected');
    expect(html).toContain('astryx-multi-selector-indicator-icon');
    expect(html).toContain('<template>');
    expect(html).not.toContain('role="listbox"');
  });

  it('reflects every size and variant', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const html = await render({label: 'x', options: ['a'], value: [], size});
      expect(html, size).toContain(`data-size="${size}"`);
    }
    for (const variant of ['input', 'secondary', 'ghost'] as const) {
      const html = await render({label: 'x', options: ['a'], value: [], variant});
      expect(html, variant).toContain(`data-variant="${variant}"`);
    }
  });

  it('triggerDisplay count / labels / badges produce summaries', async () => {
    const count = await render({
      label: 'x',
      options: ['A', 'B'],
      value: ['A', 'B'],
    });
    expect(count).toContain('2 selected');
    const labels = await render({
      label: 'x',
      options: ['A', 'B', 'C', 'D'],
      value: ['A', 'B', 'C', 'D'],
      triggerDisplay: 'labels',
    });
    expect(labels).toContain('A, B, C, +1');
    const badges = await render({
      label: 'x',
      options: ['A', 'B', 'C'],
      value: ['A', 'B', 'C'],
      triggerDisplay: 'badges',
      maxBadges: 2,
    });
    expect(badges).toContain('astryx-badge');
    expect(badges).toContain('+1');
  });

  it('placeholder shows when nothing is selected', async () => {
    const html = await render({label: 'Fruit', options: ['Apple'], value: []});
    expect(html).toContain('Select…');
    expect(html).toContain('astryx-multi-selector--placeholder');
  });

  it('readonly keeps combobox identity but drops the panel wiring', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      value: ['Apple'],
      isReadOnly: true,
    });
    expect(html).toContain('data-readonly="readonly"');
    expect(html).toContain('aria-readonly="true"');
    expect(html).not.toContain('aria-haspopup="listbox"');
    expect(html).not.toContain('aria-controls');
    expect(html).toContain('Read only');
  });

  it('disabled keeps the tab stop and aria-disabled', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      value: ['Apple'],
      isDisabled: true,
    });
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="0"');
  });

  it('renders one hidden input per selected value when htmlName is set', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['A', 'B'],
      value: ['A', 'B'],
      htmlName: 'fruits',
    });
    expect(html).toContain('type="hidden" name="fruits" value="A"');
    expect(html).toContain('type="hidden" name="fruits" value="B"');
  });

  it('status renders data-status, invalid and the attached message', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['A'],
      value: ['A'],
      status: {type: 'error', message: 'Pick more'},
    });
    expect(html).toContain('data-status="error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('Pick more');
  });

  it('opens the listbox and marks selected options', async () => {
    const wrapper = mountSelector({value: ['Banana']});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    expect(listbox()?.getAttribute('aria-multiselectable')).toBe('true');
    expect(options()).toHaveLength(3);
    expect(options()[1]?.getAttribute('aria-selected')).toBe('true');
    wrapper.unmount();
  });

  it('clicking an option toggles it without closing the panel', async () => {
    const wrapper = mountSelector({value: []});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    options()[2]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([['Cherry']]);
    expect(wrapper.emitted('change')?.[0]).toEqual([['Cherry']]);
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  it('toggles a selected option off', async () => {
    const wrapper = mountSelector({value: ['Apple']});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    options()[0]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[]]);
    wrapper.unmount();
  });

  it('keyboard: ArrowDown opens and Enter toggles the highlighted option', async () => {
    const wrapper = mountSelector({value: []});
    const trigger = triggerOf(wrapper);
    await trigger.trigger('keydown', {key: 'ArrowDown'});
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    await trigger.trigger('keydown', {key: 'Enter'});
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([['Apple']]);
    wrapper.unmount();
  });

  it('Escape closes the panel', async () => {
    const wrapper = mountSelector({value: []});
    const trigger = triggerOf(wrapper);
    await trigger.trigger('keydown', {key: 'ArrowDown'});
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    await trigger.trigger('keydown', {key: 'Escape'});
    await nextTick();
    expect(listbox()).toBeNull();
    wrapper.unmount();
  });

  it('hasSelectAll toggles every enabled option', async () => {
    const wrapper = mountSelector({hasSelectAll: true, value: []});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    const selectAll = document.querySelector('.astryx-multi-selector__select-all');
    expect(selectAll).not.toBeNull();
    selectAll?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([
      ['Apple', 'Banana', 'Cherry'],
    ]);
    wrapper.unmount();
  });

  it('hasClear clears every value', async () => {
    const wrapper = mountSelector({value: ['Apple', 'Banana'], hasClear: true});
    const clear = wrapper.get('button.astryx-multi-selector__clear');
    expect(clear.attributes('aria-label')).toBe('Clear all Fruit');
    await clear.trigger('click');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[]]);
    wrapper.unmount();
  });

  it('hasSearch renders a combobox search input and filters options', async () => {
    const wrapper = mountSelector({hasSearch: true, value: []});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    // 官方搜索行是共享 PanelSearchInput：输入框在 `astryx-multi-selector-search`
    // 包装内，role=combobox（官方没有把输入框打上组件私有类）。
    const input = document.querySelector<HTMLInputElement>(
      '.astryx-multi-selector-search input[role="combobox"]',
    );
    expect(input).not.toBeNull();
    expect(input?.getAttribute('role')).toBe('combobox');
    input!.value = 'ban';
    input!.dispatchEvent(new Event('input', {bubbles: true}));
    await nextTick();
    expect(options()).toHaveLength(1);
    expect(options()[0]?.textContent).toContain('Banana');
    wrapper.unmount();
  });

  it.each([
    {panel: 'listbox', group: 'group', item: 'option', withAction: false},
    {panel: 'grid', group: 'rowgroup', item: 'row', withAction: true},
  ])('uses valid groups and decorative dividers in a $panel', async ({panel, group, item, withAction}) => {
    const wrapper = mountSelector({
      options: [
        {type: 'section', title: 'Popular', options: [
          {value: 'apple', label: 'Apple', ...(withAction && {action: h('button', 'Details')})},
        ]},
        {type: 'divider'},
        {value: 'bananas', label: 'Bananas'},
      ],
    });
    try {
      await triggerOf(wrapper).trigger('click');
      await nextTick();
      const popup = document.querySelector(`[role="${panel}"].astryx-multi-selector__dropdown`);
      expect(popup?.querySelector(`[role="${group}"][aria-label="Popular"] > [role="${item}"]`)?.textContent).toContain('Apple');
      expect(popup?.querySelector('.astryx-multi-selector__divider')?.getAttribute('aria-hidden')).toBe('true');
    } finally {
      wrapper.unmount();
    }
  });

  it('v-model:value round-trips through update:value', async () => {
    const value = ref<string[]>([]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(MultiSelector as Component, {
            label: 'Fruit',
            options: ['Apple', 'Banana'],
            value: value.value,
            'onUpdate:value': (next: string[]) => {
              value.value = next;
            },
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await wrapper.get('button.astryx-multi-selector__trigger').trigger('click');
    await nextTick();
    await nextTick();
    options()[1]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(value.value).toEqual(['Banana']);
    wrapper.unmount();
  });

  it('exposes the imperative handle', async () => {
    const wrapper = mountSelector({value: []});
    const handle = wrapper.vm as unknown as {
      open: () => void;
      close: () => void;
      isOpen: () => boolean;
    };
    handle.open();
    await nextTick();
    await nextTick();
    expect(handle.isOpen()).toBe(true);
    expect(listbox()).not.toBeNull();
    handle.close();
    await nextTick();
    expect(handle.isOpen()).toBe(false);
    wrapper.unmount();
  });

  it('isDefaultOpen only opens after mount', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      value: [],
      isDefaultOpen: true,
    });
    expect(html).not.toContain('role="listbox"');
    const wrapper = mountSelector({value: [], isDefaultOpen: true});
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  it('changeAction receives the next value array', async () => {
    const changeAction = vi.fn();
    const wrapper = mountSelector({value: [], changeAction});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    options()[0]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(changeAction).toHaveBeenCalledWith(['Apple']);
    wrapper.unmount();
  });
});
