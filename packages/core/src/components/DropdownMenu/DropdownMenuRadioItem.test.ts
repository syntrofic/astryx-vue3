// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenuRadioGroup / RadioItem 测试：SSR 结构 / role / aria-checked / 单选。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import DropdownMenuRadioGroup from './DropdownMenuRadioGroup.vue';
import DropdownMenuRadioItem from './DropdownMenuRadioItem.vue';
import DropdownMenu from './DropdownMenu.vue';

async function flush(): Promise<void> {
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 20));
  await nextTick();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('DropdownMenuRadioGroup (SSR)', () => {
  it('renders a named role=group', async () => {
    const app = createSSRApp({
      render: () =>
        h(DropdownMenuRadioGroup as Component, {value: 'newest', label: 'Sort by'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Sort by"');
  });

  it('provides the selected value to its radio items', async () => {
    const app = createSSRApp({
      render: () =>
        h(
          DropdownMenuRadioGroup as Component,
          {value: 'newest', label: 'Sort by'},
          {
            default: () => [
              h(DropdownMenuRadioItem, {value: 'newest', label: 'Newest'}),
              h(DropdownMenuRadioItem, {value: 'oldest', label: 'Oldest'}),
            ],
          },
        ),
    });
    const html = await renderToString(app);
    expect(html).toContain('role="menuitemradio"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('class="astryx-radio-indicator astryx-dropdown-menu-radio');
  });

  it('throws outside a radio group (official behaviour)', () => {
    expect(() =>
      mount(DropdownMenuRadioItem, {props: {value: 'a', label: 'A'}}),
    ).toThrowError(/DropdownMenuRadioGroup/);
  });
});

describe('DropdownMenuRadioItem (interaction)', () => {
  it('selects a value and closes the menu by default', async () => {
    const onChange = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Sort'}},
      slots: {
        default: () =>
          h(
            DropdownMenuRadioGroup,
            {value: 'newest', label: 'Sort by', onChange},
            {
              default: () => [
                h(DropdownMenuRadioItem, {value: 'newest', label: 'Newest'}),
                h(DropdownMenuRadioItem, {value: 'oldest', label: 'Oldest'}),
              ],
            },
          ),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const radios = [...document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    radios[1]?.click();
    await flush();
    expect(onChange).toHaveBeenCalledWith('oldest');
    expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });
});
