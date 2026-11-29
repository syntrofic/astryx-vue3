// Copyright (c) Meta Platforms, Inc. and affiliates.
// Selector 测试：SSR 结构 / 变体反射 / aria 连线 / 键盘与 typeahead / 受控语义。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Selector from './Selector.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Selector as Component, props, slots),
  });
  return renderToString(app);
}

// 浮层经 Layer Teleport 到 body：断言一旦提前失败，测试尾部的 unmount 不会执行，
// 仍挂着的打开面板会污染后续用例（一串假失败）。统一在 afterEach 兜底卸载并清场
// （wrapper.unmount() 幂等，测试内的显式卸载不受影响）。
const mountedWrappers: Array<{unmount: () => void}> = [];

afterEach(() => {
  while (mountedWrappers.length > 0) {
    mountedWrappers.pop()?.unmount();
  }
  document.body.innerHTML = '';
});

async function mountSelector(props: Record<string, unknown> = {}) {
  const wrapper = mount(Selector as Component, {
    props,
    attachTo: document.body,
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function listbox(): HTMLElement | null {
  return document.querySelector('[role="listbox"]');
}

function options(): HTMLElement[] {
  return Array.from(document.querySelectorAll('[role="option"]'));
}

function triggerOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.get('button[role="combobox"]');
}

describe('Selector', () => {
  it('SSR renders the field + control with reflected data attributes', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple', 'Banana'],
      value: 'Apple',
    });
    expect(html).toContain('class="astryx-field"');
    expect(html).toContain('astryx-field-label');
    expect(html).toContain('class="astryx-selector');
    expect(html).toContain('data-variant="input"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('data-astryx-pressable');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('data-astryx-focus-owner');
    expect(html).toContain('Apple');
    // 关闭态只有惰性 <template> 哨兵。（官方 usePopover 同语义）
    expect(html).toContain('<template>');
    expect(html).not.toContain('role="listbox"');
  });

  it('reflects every size and variant', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const html = await render({label: 'x', options: ['a'], size});
      expect(html, size).toContain(`data-size="${size}"`);
    }
    for (const variant of ['input', 'secondary', 'ghost'] as const) {
      const html = await render({label: 'x', options: ['a'], variant});
      expect(html, variant).toContain(`data-variant="${variant}"`);
    }
  });

  it('placeholder is shown when nothing is selected', async () => {
    const html = await render({label: 'Fruit', options: ['Apple']});
    expect(html).toContain('Select…');
    expect(html).toContain('astryx-selector--placeholder');
  });

  it('read-only drops the surface, aria-haspopup and controls', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      value: 'Apple',
      isReadOnly: true,
    });
    expect(html).toContain('data-readonly="readonly"');
    expect(html).toContain('aria-readonly="true"');
    expect(html).not.toContain('aria-haspopup');
    expect(html).not.toContain('aria-controls');
    expect(html).not.toContain('<template></template>');
    expect(html).toContain('Read only');
  });

  it('disabled keeps the tab stop and says aria-disabled', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      isDisabled: true,
    });
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="0"');
    expect(html).not.toContain('aria-disabled="true" tabindex="0" aria-haspopup="none"');
  });

  it('status reflects data-status and renders the attached message', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      status: {type: 'error', message: 'Required'},
    });
    expect(html).toContain('data-status="error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('astryx-field-status');
    expect(html).toContain('Required');
  });

  it('search mode moves the combobox role off the trigger', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      hasSearch: true,
      value: 'Apple',
    });
    expect(html).not.toContain('role="combobox"');
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('aria-controls=');
  });

  it('opens the listbox on trigger click and lists every option', async () => {
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple', 'Banana', 'Cherry'],
    });
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    expect(options()).toHaveLength(3);
    expect(options()[0]?.textContent).toContain('Apple');
    expect(options()[0]?.getAttribute('aria-selected')).toBe('false');
    wrapper.unmount();
  });

  it('keyboard: ArrowDown opens and highlights, Enter commits the value', async () => {
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple', 'Banana', 'Cherry'],
    });
    const trigger = triggerOf(wrapper);
    await trigger.trigger('keydown', {key: 'ArrowDown'});
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    // 打开瞬间落在第一项
    expect(document.querySelector('[aria-activedescendant]')).not.toBeNull();
    await trigger.trigger('keydown', {key: 'ArrowDown'});
    await trigger.trigger('keydown', {key: 'Enter'});
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['Banana']);
    expect(wrapper.emitted('change')?.[0]).toEqual(['Banana']);
    // 选择后关闭
    expect(listbox()).toBeNull();
    wrapper.unmount();
  });

  it('keyboard: Escape closes the open listbox', async () => {
    const wrapper = await mountSelector({label: 'Fruit', options: ['Apple']});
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

  it('typeahead on the closed trigger commits the matching option', async () => {
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple', 'Banana', 'Blueberry', 'Cherry'],
    });
    await triggerOf(wrapper).trigger('keydown', {key: 'b'});
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['Banana']);
    wrapper.unmount();
  });

  it('clicking an option emits the value and closes', async () => {
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple', 'Banana'],
    });
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    options()[1]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['Banana']);
    wrapper.unmount();
  });

  it('v-model:value round-trips through update:value', async () => {
    const value = ref<string | null>('Apple');
    const Host = defineComponent({
      setup() {
        return () =>
          h(Selector as Component, {
            label: 'Fruit',
            options: ['Apple', 'Banana'],
            value: value.value,
            'onUpdate:value': (next: string | null) => {
              value.value = next;
            },
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    mountedWrappers.push(wrapper);
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    await nextTick();
    options()[1]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(value.value).toBe('Banana');
    wrapper.unmount();
  });

  it('hasClear renders a clear button that emits null', async () => {
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple'],
      value: 'Apple',
      hasClear: true,
    });
    const clear = wrapper.get('button.astryx-selector__clear');
    expect(clear.attributes('aria-label')).toBe('Clear Fruit');
    await clear.trigger('click');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([null]);
    wrapper.unmount();
  });

  it('hasSearch renders a search input in the panel and filters options', async () => {
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple', 'Banana', 'Cherry'],
      hasSearch: true,
    });
    await wrapper.get('button.astryx-selector__trigger').trigger('click');
    await nextTick();
    await nextTick();
    // 官方搜索行是共享 PanelSearchInput：稳定类 `astryx-selector-search` 落在
    // 外层行（上游 className 只到 outer row），combobox 语义在 `<input>` 上
    // （comboboxes-4）——输入框本身没有组件私有类（同 MultiSelector 测试口径）。
    const input = document.querySelector<HTMLInputElement>(
      '.astryx-selector-search input[role="combobox"]',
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

  it('disabled selector never opens', async () => {
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple'],
      isDisabled: true,
    });
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    expect(listbox()).toBeNull();
    wrapper.unmount();
  });

  it('initial open only happens after mount (SSR stays closed)', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      isDefaultOpen: true,
    });
    expect(html).not.toContain('role="listbox"');
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple'],
      isDefaultOpen: true,
    });
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  it('exposes focus/open/close', async () => {
    const wrapper = await mountSelector({label: 'Fruit', options: ['Apple']});
    const exposed = wrapper.vm as unknown as {
      open: () => void;
      close: () => void;
      focus: () => void;
    };
    exposed.open();
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    exposed.close();
    await nextTick();
    expect(listbox()).toBeNull();
    exposed.focus();
    wrapper.unmount();
  });

  it('renders sections as groups with hidden headings', async () => {
    const wrapper = await mountSelector({
      label: 'Group',
      options: [
        {type: 'section', title: 'A', options: ['A1', 'A2']},
        {type: 'divider'},
        {type: 'section', title: 'B', options: ['B1']},
      ],
    });
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    const groups = document.querySelectorAll('[role="group"]');
    expect(groups).toHaveLength(2);
    expect(groups[0]?.getAttribute('aria-label')).toBe('A');
    expect(options()).toHaveLength(3);
    wrapper.unmount();
  });

  it('renders the empty state when no options are given', async () => {
    const wrapper = await mountSelector({label: 'Empty', options: []});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    expect(document.querySelector('.astryx-selector__empty')?.textContent).toContain(
      'No options',
    );
    expect(options()).toHaveLength(0);
    wrapper.unmount();
  });

  it('does not open when read-only', async () => {
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple'],
      isReadOnly: true,
    });
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    expect(listbox()).toBeNull();
    wrapper.unmount();
  });

  it('changeAction is called with the selected value', async () => {
    const changeAction = vi.fn();
    const wrapper = await mountSelector({
      label: 'Fruit',
      options: ['Apple', 'Banana'],
      changeAction,
    });
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    options()[1]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(changeAction).toHaveBeenCalledWith('Banana');
    wrapper.unmount();
  });
});

describe('Selector: the opening highlight follows a synchronous show', () => {
  async function settle() {
    await nextTick();
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    await nextTick();
  }

  it('a click opens on the first enabled option', async () => {
    const wrapper = await mountSelector({label: 'Fruit', options: ['Apple', 'Banana']});
    const trigger = triggerOf(wrapper).element as HTMLElement;
    await triggerOf(wrapper).trigger('click');
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const active = trigger.getAttribute('aria-activedescendant');
    expect(active).not.toBeNull();
    expect(document.getElementById(active!)?.textContent).toContain('Apple');
  });

  it('an open asked for during a press release shows after it, with no highlight', async () => {
    const {currentGesture} = await import('../Layer/gestureCounter');
    currentGesture();
    const wrapper = await mountSelector({label: 'Fruit', options: ['Apple', 'Banana']});
    const trigger = triggerOf(wrapper).element as HTMLElement;
    // A click the page dispatches while the release is dispatched (detail 0)
    // keeps the release in flight, so the light-dismiss popover defers its show.
    trigger.addEventListener('pointerup', () => trigger.click(), {once: true});
    trigger.dispatchEvent(new MouseEvent('pointerdown', {bubbles: true, cancelable: true}));
    trigger.dispatchEvent(new MouseEvent('pointerup', {bubbles: true, cancelable: true}));
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(listbox()).not.toBeNull();
    expect(trigger.getAttribute('aria-activedescendant')).toBeNull();
    expect(document.querySelector('[role="option"][data-highlighted]')).toBeNull();
  });
});

describe('Selector: the trigger composes the shared interaction overlay', () => {
  it('secondary/ghost paint it, disabled keeps only the press strength, input has none', async () => {
    const classOf = async (props: Record<string, unknown>) =>
      /class="([^"]*\bastryx-field-input__box\b[^"]*)"/.exec(
        await render({label: 'Fruit', options: ['Apple'], ...props}),
      )?.[1] ?? '';
    expect(await classOf({variant: 'secondary'})).toContain('astryx-interaction-overlay--background-image');
    expect(await classOf({variant: 'ghost'})).toContain('astryx-interaction-overlay--background-image');
    const disabled = await classOf({variant: 'ghost', isDisabled: true});
    expect(disabled).toContain('astryx-interaction-overlay--pressed-alpha');
    expect(disabled).not.toContain('astryx-interaction-overlay--background-image');
    expect(await classOf({variant: 'input'})).not.toContain('astryx-interaction-overlay--');
  });
});
